import { Chess, type Square, type PieceSymbol } from 'chess.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import Board, { pieceUrl } from '../components/Board';
import { Avatar, MoveList } from '../components/Widgets';
import { BOTS, botById, randomLine, type Bot, type BotEvent } from '../data/bots';
import { Engine, winPercent } from '../lib/engine';
import { chooseBotMove, uciToMove } from '../lib/botplay';
import { useT } from '../lib/i18n';
import { lookupOpening, openingForFens } from '../lib/openings';
import { go } from '../lib/router';
import { useSettings } from '../lib/settings';
import { play, playMoveSound } from '../lib/sound';
import { games, newId, progress, type Result } from '../lib/storage';

interface TimeControl {
  id: string;
  label: string;
  base: number; // Sekunden
  inc: number;
}
const TIME_CONTROLS: TimeControl[] = [
  { id: 'none', label: '∞', base: 0, inc: 0 },
  { id: '3+2', label: '3 | 2', base: 180, inc: 2 },
  { id: '5+0', label: '5 min', base: 300, inc: 0 },
  { id: '10+0', label: '10 min', base: 600, inc: 0 },
  { id: '15+10', label: '15 | 10', base: 900, inc: 10 },
  { id: '30+0', label: '30 min', base: 1800, inc: 0 },
];

interface Setup {
  botId: string;
  color: 'w' | 'b' | 'random';
  tc: string;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function fmtClock(ms: number) {
  const s = Math.max(0, ms) / 1000;
  if (s < 10) return `0:0${s.toFixed(1)}`;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export default function Play() {
  const [setup, setSetup] = useState<Setup>(() => progress.get('playSetup', { botId: 'luca', color: 'random', tc: 'none' }));
  const [game, setGame] = useState<{ setup: Setup; color: 'w' | 'b'; n: number } | null>(null);

  const start = (s: Setup) => {
    progress.set('playSetup', s);
    const color = s.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : s.color;
    setGame((g) => ({ setup: s, color, n: (g?.n ?? 0) + 1 }));
  };

  if (!game) return <SetupScreen setup={setup} setSetup={setSetup} onStart={() => start(setup)} />;
  return (
    <Game
      key={game.n}
      bot={botById(game.setup.botId) ?? BOTS[0]}
      color={game.color}
      tc={TIME_CONTROLS.find((t) => t.id === game.setup.tc) ?? TIME_CONTROLS[0]}
      onRematch={() => setGame((g) => g && { ...g, color: g.color === 'w' ? 'b' : 'w', n: g.n + 1 })}
      onNew={() => setGame(null)}
    />
  );
}

function SetupScreen({ setup, setSetup, onStart }: { setup: Setup; setSetup: (s: Setup) => void; onStart: () => void }) {
  const { tr, txt } = useT();
  const bot = botById(setup.botId) ?? BOTS[0];
  const friends = BOTS.filter((b) => b.friend);
  const others = BOTS.filter((b) => !b.friend);
  const card = (b: Bot) => (
    <button key={b.id} className={'bot-card' + (b.id === setup.botId ? ' on' : '')} onClick={() => setSetup({ ...setup, botId: b.id })}>
      <Avatar emoji={b.emoji} color={b.color} />
      <div>
        <div style={{ fontWeight: 700 }}>{b.name}</div>
        <div className="muted small">{b.elo} Elo</div>
      </div>
    </button>
  );
  return (
    <div className="play-layout" style={{ gridTemplateColumns: 'minmax(0,1fr) 340px' }}>
      <div className="stack">
        <h1>{tr('Gegen den Computer', 'Play the computer')}</h1>
        <h3>{tr('Deine Freunde', 'Your friends')}</h3>
        <div className="bot-list">{friends.map(card)}</div>
        <h3 style={{ marginTop: 10 }}>{tr('Bewohner von Blunderland', 'Residents of Blunderland')}</h3>
        <div className="bot-list">{others.map(card)}</div>
      </div>
      <div className="side">
        <div className="card stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar emoji={bot.emoji} color={bot.color} size="lg" />
          <h2 style={{ margin: 0 }}>{bot.name}</h2>
          <span className="pill">{bot.elo} Elo</span>
          <p className="muted" style={{ margin: 0 }}>{txt(bot.bio)}</p>
        </div>
        <div className="card stack">
          <h3>{tr('Deine Farbe', 'Your color')}</h3>
          <div className="seg">
            {(['w', 'random', 'b'] as const).map((c) => (
              <button key={c} className={setup.color === c ? 'on' : ''} onClick={() => setSetup({ ...setup, color: c })}>
                {c === 'w' ? tr('Weiß', 'White') : c === 'b' ? tr('Schwarz', 'Black') : tr('Zufall', 'Random')}
              </button>
            ))}
          </div>
          <h3 style={{ marginTop: 6 }}>{tr('Bedenkzeit', 'Time control')}</h3>
          <div className="seg">
            {TIME_CONTROLS.map((t) => (
              <button key={t.id} className={setup.tc === t.id ? 'on' : ''} onClick={() => setSetup({ ...setup, tc: t.id })}>
                {t.id === 'none' ? tr('Ohne Uhr', 'No clock') : t.label}
              </button>
            ))}
          </div>
          <button className="btn primary big" style={{ marginTop: 8 }} onClick={onStart}>
            {tr('Spiel starten', 'Start game')}
          </button>
        </div>
      </div>
    </div>
  );
}

interface EndState {
  result: Result;
  reason: string;
  gameId: string;
}

function Game({ bot, color, tc, onRematch, onNew }: { bot: Bot; color: 'w' | 'b'; tc: TimeControl; onRematch: () => void; onNew: () => void }) {
  const { tr, txt } = useT();
  const { settings } = useSettings();
  const chess = useRef(new Chess());
  const [fen, setFen] = useState(chess.current.fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [fens, setFens] = useState<string[]>([chess.current.fen()]);
  const [lastMove, setLastMove] = useState<[string, string] | null>(null);
  const [orientation, setOrientation] = useState<'w' | 'b'>(color);
  const [speech, setSpeech] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [end, setEnd] = useState<EndState | null>(null);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const engine = useRef<Engine | null>(null);
  const lastEval = useRef<number | null>(null);
  const lastSpeechPly = useRef(-10);
  const endRef = useRef<EndState | null>(null);

  // Uhren
  const clocked = tc.base > 0;
  const [clock, setClock] = useState({ w: tc.base * 1000, b: tc.base * 1000 });
  const turnStart = useRef<number>(Date.now());
  const [, force] = useState(0);

  useEffect(() => {
    engine.current = new Engine();
    say('greet', true);
    return () => engine.current?.terminate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const say = (ev: BotEvent, always = false) => {
    const ply = chess.current.history().length;
    if (!always && ply - lastSpeechPly.current < 3 && ev !== 'botWins' && ev !== 'botLoses' && ev !== 'draw') return;
    const l = randomLine(bot, ev);
    if (l) {
      setSpeech(txt(l));
      lastSpeechPly.current = ply;
    }
  };

  const finish = useCallback(
    (result: Result, reason: string) => {
      if (endRef.current) return;
      const c = chess.current;
      const id = newId();
      const hist = c.history();
      const allFens = [new Chess().fen()];
      const tmp = new Chess();
      for (const m of hist) {
        tmp.move(m);
        allFens.push(tmp.fen());
      }
      const op = openingForFens(allFens);
      games.save({
        id,
        date: new Date().toISOString(),
        white: color === 'w' ? tr('Du', 'You') : bot.name,
        black: color === 'b' ? tr('Du', 'You') : bot.name,
        botId: bot.id,
        playerColor: color,
        result,
        termination: reason,
        moves: hist,
        opening: op ? `${op.eco} ${op.name}` : undefined,
        timeControl: tc.id,
      });
      const e = { result, reason, gameId: id };
      endRef.current = e;
      setEnd(e);
      engine.current?.stop();
      setThinking(false);
      play('end');
      const playerWon = (result === '1-0' && color === 'w') || (result === '0-1' && color === 'b');
      const botWon = (result === '1-0' && color === 'b') || (result === '0-1' && color === 'w');
      if (playerWon) {
        say('botLoses', true);
        if (settings.animations) confetti({ particleCount: 160, spread: 80, origin: { y: 0.6 } });
        const beaten = progress.get<string[]>('beatenBots', []);
        if (!beaten.includes(bot.id)) progress.set('beatenBots', [...beaten, bot.id]);
      } else if (botWon) say('botWins', true);
      else say('draw', true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bot, color, tc, settings.animations],
  );

  const checkGameOver = () => {
    const c = chess.current;
    if (c.isCheckmate()) {
      finish(c.turn() === 'w' ? '0-1' : '1-0', tr('Schachmatt', 'Checkmate'));
      return true;
    }
    if (c.isStalemate()) return finish('1/2-1/2', tr('Patt', 'Stalemate')), true;
    if (c.isInsufficientMaterial()) return finish('1/2-1/2', tr('Zu wenig Material', 'Insufficient material')), true;
    if (c.isThreefoldRepetition()) return finish('1/2-1/2', tr('Dreifache Wiederholung', 'Threefold repetition')), true;
    if (c.isDraw()) return finish('1/2-1/2', tr('50-Züge-Regel', '50-move rule')), true;
    return false;
  };

  const applyMove = (m: { from: string; to: string; promotion?: string }) => {
    const c = chess.current;
    const mover = c.turn();
    let res;
    try {
      res = c.move(m);
    } catch {
      return null;
    }
    if (clocked) {
      const now = Date.now();
      // Die Uhren laufen erst ab dem ersten Zug von Schwarz
      if (c.history().length > 2) setClock((cl) => ({ ...cl, [mover]: cl[mover] - (now - turnStart.current) + tc.inc * 1000 }));
      turnStart.current = now;
    }
    playMoveSound(res.san);
    setFen(c.fen());
    setMoves(c.history());
    setFens((f) => [...f, c.fen()]);
    setLastMove([res.from, res.to]);
    setViewPly(null);
    return res;
  };

  const botTurn = useCallback(async () => {
    const c = chess.current;
    if (endRef.current || c.turn() === color || c.isGameOver()) return;
    setThinking(true);
    const fenNow = c.fen();
    const remaining = clocked ? clock[c.turn()] : Infinity;
    const [tmin, tmax] = bot.think;
    let wait = tmin + Math.random() * (tmax - tmin);
    if (c.history().length < 2) wait = Math.min(wait, 1200);
    if (clocked) wait = Math.min(wait, remaining / 25);
    const [choice] = await Promise.all([chooseBotMove(engine.current!, fenNow, bot), delay(wait)]);
    if (endRef.current || chess.current.fen() !== fenNow) return;
    setThinking(false);
    if (!choice) return;

    // Hat der Spieler gerade gepatzt? (Bewertung aus Sicht des Bots vorher/nachher)
    const botWhite = color === 'b';
    if (choice.evalBefore !== null && lastEval.current !== null) {
      const before = winPercent(lastEval.current);
      const now = winPercent(choice.evalBefore);
      const botGain = botWhite ? now - before : before - now;
      if (botGain > 22) say('playerBlunder');
    }
    const res = applyMove(uciToMove(choice.uci));
    if (!res) return;
    lastEval.current = choice.evalAfter;
    if (!checkGameOver()) {
      if (choice.kind === 'blunder' && Math.random() < 0.6) say('botBlunder');
      else if (res.san.includes('+') && Math.random() < 0.5) say('check');
      else if ((choice.kind === 'sharp' || res.captured) && Math.random() < 0.35) say('botGood');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bot, color, clocked, clock]);

  // Bot zieht, wenn er dran ist
  useEffect(() => {
    if (!end && chess.current.turn() !== color) void botTurn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  // Uhr-Ticker
  useEffect(() => {
    if (!clocked || end) return;
    const t = setInterval(() => {
      force((x) => x + 1);
      const c = chess.current;
      if (c.history().length < 2) return; // Uhr startet nach dem ersten Zug von Schwarz
      const side = c.turn();
      const left = clock[side] - (Date.now() - turnStart.current);
      if (left <= 0) {
        setClock((cl) => ({ ...cl, [side]: 0 }));
        finish(side === 'w' ? '0-1' : '1-0', tr('Zeit abgelaufen', 'Time out'));
      }
    }, 100);
    return () => clearInterval(t);
  }, [clocked, end, clock, finish, tr]);

  const onUserMove = (from: string, to: string, promotion?: string) => {
    if (end || chess.current.turn() !== color || viewPly !== null) return false;
    const res = applyMove({ from, to, promotion });
    if (!res) return false;
    checkGameOver();
    return true;
  };

  const resign = () => {
    setConfirmResign(false);
    finish(color === 'w' ? '0-1' : '1-0', tr('Aufgabe', 'Resignation'));
  };

  const displayClock = (side: 'w' | 'b') => {
    const c = chess.current;
    const running = !end && c.turn() === side && c.history().length >= 2;
    return running ? clock[side] - (Date.now() - turnStart.current) : clock[side];
  };

  // geschlagene Figuren
  const captured = useMemo(() => {
    const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const count = { w: { ...start }, b: { ...start } };
    for (const row of new Chess(fen).board()) for (const p of row) if (p && p.type !== 'k') count[p.color][p.type]--;
    const val: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    // count = fehlende Figuren je Farbe; Material = (Startanzahl - fehlend) * Wert
    const mat = (c: 'w' | 'b') => Object.entries(count[c]).reduce((s, [t, n]) => s + (start[t] - n) * val[t], 0);
    return { count, diff: mat('w') - mat('b') };
  }, [fen]);

  const opening = useMemo(() => openingForFens(fens) ?? lookupOpening(fen), [fens, fen]);

  const shownFen = viewPly !== null ? fens[viewPly] : fen;

  const playerBar = (side: 'w' | 'b') => {
    const isBot = side !== color;
    // Figuren, die diese Seite geschlagen hat = fehlende Figuren der Gegenseite
    const opp = side === 'w' ? 'b' : 'w';
    const caps: PieceSymbol[] = [];
    for (const t of ['q', 'r', 'b', 'n', 'p'] as const) for (let i = 0; i < Math.max(0, captured.count[opp][t]); i++) caps.push(t);
    const adv = side === 'w' ? captured.diff : -captured.diff;
    const ms = displayClock(side);
    return (
      <div className="player-bar">
        {isBot ? <Avatar emoji={bot.emoji} color={bot.color} /> : <Avatar emoji="🙂" color="#c4b5fd" />}
        <div className="flex">
          <div className="name">
            {isBot ? bot.name : tr('Du', 'You')} {isBot && <span className="muted small">({bot.elo})</span>}{' '}
            {isBot && thinking && <span className="spinner" style={{ width: 12, height: 12, borderWidth: 2, verticalAlign: 'middle' }} />}
          </div>
          <div className="captured">
            {caps.map((t, i) => (
              <img key={i} src={pieceUrl(settings.pieces, opp, t)} alt="" />
            ))}
            {adv > 0 && <span style={{ marginLeft: 8 }}>+{adv}</span>}
          </div>
        </div>
        {clocked && (
          <div className={'clock' + (chess.current.turn() === side && !end ? ' active' : '') + (ms < 20000 ? ' low' : '')}>{fmtClock(ms)}</div>
        )}
      </div>
    );
  };

  const playerWon = end && ((end.result === '1-0' && color === 'w') || (end.result === '0-1' && color === 'b'));
  const isDraw = end?.result === '1/2-1/2';

  return (
    <div className="play-layout">
      <div>
        {playerBar(orientation === 'w' ? 'b' : 'w')}
        <div className="board-wrap">
          <Board
            fen={shownFen}
            orientation={orientation}
            movable={end || viewPly !== null ? 'none' : color}
            onMove={onUserMove}
            lastMove={viewPly === null ? lastMove : null}
          />
        </div>
        {playerBar(orientation)}
      </div>
      <div className="side">
        <div className="card stack">
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <Avatar emoji={bot.emoji} color={bot.color} />
            <div>
              <div style={{ fontWeight: 700 }}>{bot.name}</div>
              <div className="muted small">{bot.friend ? tr('Freund', 'Friend') : 'Bot'} · {bot.elo} Elo</div>
            </div>
          </div>
          {speech && <div className="speech" key={speech}>{speech}</div>}
        </div>

        {end && (
          <div className="result-banner">
            <h2>{playerWon ? tr('Du hast gewonnen! 🎉', 'You won! 🎉') : isDraw ? tr('Unentschieden', 'Draw') : tr(`${bot.name} gewinnt`, `${bot.name} wins`)}</h2>
            <div>{end.reason} · {end.result}</div>
            <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
              <button className="btn" style={{ background: '#fff', color: '#4b2fd0', border: 0 }} onClick={() => go('review/' + end.gameId)}>
                ⭐ {tr('Partie-Review', 'Game review')}
              </button>
              <button className="btn" onClick={onRematch}>{tr('Revanche', 'Rematch')}</button>
              <button className="btn" onClick={onNew}>{tr('Neuer Gegner', 'New opponent')}</button>
            </div>
          </div>
        )}

        <div className="card stack">
          <div className="small muted" style={{ minHeight: '1.2em' }}>
            {opening ? `📖 ${opening.eco} · ${opening.name}` : tr('Eröffnung: –', 'Opening: –')}
          </div>
          <MoveList moves={moves} current={viewPly ?? moves.length} onSelect={(p) => setViewPly(p === moves.length ? null : p)} />
          {viewPly !== null && (
            <button className="btn small" onClick={() => setViewPly(null)}>{tr('Zurück zur aktuellen Stellung', 'Back to current position')}</button>
          )}
          <div className="row">
            <button className="btn small" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>🔄 {tr('Drehen', 'Flip')}</button>
            {!end &&
              (confirmResign ? (
                <>
                  <span className="small">{tr('Wirklich aufgeben?', 'Really resign?')}</span>
                  <button className="btn small" style={{ background: 'var(--bad)', color: '#fff' }} onClick={resign}>{tr('Ja', 'Yes')}</button>
                  <button className="btn small" onClick={() => setConfirmResign(false)}>{tr('Nein', 'No')}</button>
                </>
              ) : (
                <button className="btn small" onClick={() => setConfirmResign(true)} disabled={moves.length < 1}>🏳️ {tr('Aufgeben', 'Resign')}</button>
              ))}
            {!end && <button className="btn small" onClick={onNew}>{tr('Abbrechen', 'Abort')}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

export { TIME_CONTROLS };
export type { Square };
