import { Chess, type Square, type PieceSymbol } from 'chess.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import Board, { pieceUrl, type Arrow } from '../components/Board';
import { Avatar, EvalBar, Medal, MiniBoard, MoveList } from '../components/Widgets';
import { BOTS, botById, randomLine, type Bot, type BotEvent } from '../data/bots';
import { Engine, winPercent, type EngineLine } from '../lib/engine';
import { chooseBotMove, uciToMove } from '../lib/botplay';
import { useT } from '../lib/i18n';
import { lookupOpening, openingForFens } from '../lib/openings';
import { go, handoff } from '../lib/router';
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
  help?: Help;
}

/** none = nur du und das Brett, some = Tipp und Rücknahme, full = zusätzlich Bewertung und Patzer-Warnung */
type Help = 'none' | 'some' | 'full';

/** 3 = ohne Hilfe gewonnen, 2 = mit wenig Hilfe, 1 = mit viel Hilfe */
export type Medals = Record<string, 1 | 2 | 3>;

interface SavedCurrent {
  setup: Setup;
  color: 'w' | 'b';
  moves: string[];
  helps: number;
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
  const [game, setGame] = useState<{ setup: Setup; color: 'w' | 'b'; n: number; moves?: string[]; helps?: number } | null>(null);
  // Vom Eröffnungstrainer oder Analysebrett: ab dieser Stellung weiterspielen
  const [from, setFrom] = useState(() => handoff.take<{ moves: string[]; color: 'w' | 'b' }>('play'));
  const [saved, setSaved] = useState(() => progress.get<SavedCurrent | null>('playCurrent', null));

  const start = (s: Setup) => {
    progress.set('playSetup', s);
    const color = from ? from.color : s.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : s.color;
    setGame((g) => ({ setup: s, color, n: (g?.n ?? 0) + 1, moves: from?.moves }));
  };

  if (!game)
    return (
      <SetupScreen setup={setup} setSetup={setSetup} onStart={() => start(setup)} from={from} onClearFrom={() => setFrom(null)}
        saved={saved} onResume={() => saved && setGame((g) => ({ ...saved, n: (g?.n ?? 0) + 1 }))} />
    );
  return (
    <Game
      key={game.n}
      bot={botById(game.setup.botId) ?? BOTS[0]}
      color={game.color}
      tc={TIME_CONTROLS.find((t) => t.id === game.setup.tc) ?? TIME_CONTROLS[0]}
      help={game.setup.help ?? 'some'}
      startMoves={game.moves}
      startHelps={game.helps ?? 0}
      onSave={(moves, helps) => progress.set('playCurrent', moves && game.setup.tc === 'none' ? { setup: game.setup, color: game.color, moves, helps } : null)}
      onRematch={() => setGame((g) => g && { setup: g.setup, color: from ? g.color : g.color === 'w' ? 'b' : 'w', n: g.n + 1, moves: from?.moves })}
      onNew={() => {
        setSaved(progress.get<SavedCurrent | null>('playCurrent', null));
        setGame(null);
      }}
    />
  );
}

function SetupScreen({ setup, setSetup, onStart, from, onClearFrom, saved, onResume }: {
  setup: Setup;
  setSetup: (s: Setup) => void;
  onStart: () => void;
  from: { moves: string[]; color: 'w' | 'b' } | null;
  onClearFrom: () => void;
  saved: SavedCurrent | null;
  onResume: () => void;
}) {
  const { tr, txt } = useT();
  const medals = progress.get<Medals>('medals', {});
  const help = setup.help ?? 'some';
  const fromFen = useMemo(() => {
    if (!from) return null;
    const c = new Chess();
    for (const m of from.moves) c.move(m);
    return c.fen();
  }, [from]);
  const savedBot = saved && botById(saved.setup.botId);
  const bot = botById(setup.botId) ?? BOTS[0];
  const friends = BOTS.filter((b) => b.friend);
  const others = BOTS.filter((b) => !b.friend);
  const card = (b: Bot) => (
    <button key={b.id} className={'bot-card' + (b.id === setup.botId ? ' on' : '')} onClick={() => setSetup({ ...setup, botId: b.id })}>
      <Avatar name={b.name} color={b.color} />
      <div>
        <div style={{ fontWeight: 700 }}>{b.name}</div>
        <div className="muted small">{b.elo} Elo</div>
      </div>
      {medals[b.id] && <Medal level={medals[b.id]} />}
    </button>
  );
  return (
    <div className="setup-layout">
      <div className="stack">
        <h1>{tr('Gegen den Computer', 'Play the computer')}</h1>
        {fromFen && from && (
          <div className="card row" style={{ flexWrap: 'nowrap' }}>
            <MiniBoard fen={fromFen} orientation={from.color} size={96} />
            <div className="stack" style={{ gap: 6 }}>
              <b>{tr('Start ab deiner Eröffnung', 'Starting from your opening')}</b>
              <span className="muted small">{tr(`Du spielst ${from.color === 'w' ? 'Weiß' : 'Schwarz'}. Such dir einen Gegner aus.`, `You play ${from.color === 'w' ? 'White' : 'Black'}. Pick an opponent.`)}</span>
              <button className="btn small" style={{ alignSelf: 'flex-start' }} onClick={onClearFrom}>{tr('Lieber von vorn', 'Start from move 1 instead')}</button>
            </div>
          </div>
        )}
        {saved && savedBot && !from && (
          <div className="card row" style={{ justifyContent: 'space-between' }}>
            <span>{tr(`Angefangene Partie gegen ${savedBot.name}, Zug ${Math.floor(saved.moves.length / 2) + 1}`, `Unfinished game against ${savedBot.name}, move ${Math.floor(saved.moves.length / 2) + 1}`)}</span>
            <button className="btn small primary" onClick={onResume}>{tr('Fortsetzen', 'Resume')}</button>
          </div>
        )}
        <h3>{tr('Deine Freunde', 'Your friends')}</h3>
        <div className="bot-list">{friends.map(card)}</div>
        <h3 style={{ marginTop: 10 }}>{tr('Bewohner von Blunderland', 'Residents of Blunderland')}</h3>
        <div className="bot-list">{others.map(card)}</div>
      </div>
      <div className="side">
        <div className="card stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar name={bot.name} color={bot.color} size="lg" />
          <h2 style={{ margin: 0 }}>{bot.name}</h2>
          <span className="pill">{bot.elo} Elo</span>
          <p className="muted" style={{ margin: 0 }}>{txt(bot.bio)}</p>
        </div>
        <div className="card stack">
          {!from && <h3>{tr('Deine Farbe', 'Your color')}</h3>}
          <div className="seg" hidden={!!from}>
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
          <h3 style={{ marginTop: 6 }}>{tr('Hilfe', 'Help')}</h3>
          <div className="seg">
            {(['none', 'some', 'full'] as Help[]).map((h) => (
              <button key={h} className={help === h ? 'on' : ''} onClick={() => setSetup({ ...setup, help: h })}>
                {h === 'none' ? tr('Keine', 'None') : h === 'some' ? tr('Etwas', 'Some') : tr('Training', 'Training')}
              </button>
            ))}
          </div>
          <div className="muted small">
            {help === 'none' ? tr('Nur du und das Brett. Ein Sieg bringt Gold.', 'Just you and the board. A win earns gold.')
              : help === 'some' ? tr('Tipps und Rücknahme erlaubt. Ohne sie gewinnst du Gold, mit bis zu drei Silber.', 'Hints and takebacks allowed. Gold without them, silver with up to three.')
              : tr('Bewertungsbalken und Warnung bei Patzern. Ein Sieg bringt Bronze.', 'Evaluation bar and blunder warnings. A win earns bronze.')}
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
  medal?: 1 | 2 | 3;
}

/** Spielt die Startzüge nach (Eröffnungstrainer oder fortgesetzte Partie) */
function replay(moves: string[]) {
  const c = new Chess();
  const fens = [c.fen()];
  let last: [string, string] | null = null;
  for (const m of moves) {
    const r = c.move(m);
    fens.push(c.fen());
    last = [r.from, r.to];
  }
  return { c, fens, last };
}

function Game({ bot, color, tc, help, startMoves = [], startHelps, onSave, onRematch, onNew }: {
  bot: Bot;
  color: 'w' | 'b';
  tc: TimeControl;
  help: Help;
  startMoves?: string[];
  startHelps: number;
  onSave: (moves: string[] | null, helps: number) => void;
  onRematch: () => void;
  onNew: () => void;
}) {
  const { tr, txt } = useT();
  const { settings } = useSettings();
  const [init] = useState(() => replay(startMoves));
  const chess = useRef(init.c);
  const [fen, setFen] = useState(init.c.fen());
  const [moves, setMoves] = useState<string[]>(startMoves);
  const [fens, setFens] = useState<string[]>(init.fens);
  const [lastMove, setLastMove] = useState<[string, string] | null>(init.last);
  const [helps, setHelps] = useState(startHelps);
  const helpsRef = useRef(startHelps);
  const [hint, setHint] = useState<{ uci: string; stage: 1 | 2 } | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const [evalLine, setEvalLine] = useState<EngineLine | null>(null);
  const helper = useRef<Engine | null>(null); // zweite Engine für Tipps und Bewertung
  const evalBefore = useRef<{ fen: string; wp: number } | null>(null);
  const [orientation, setOrientation] = useState<'w' | 'b'>(color);
  const [speech, setSpeech] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [end, setEnd] = useState<EndState | null>(null);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const engine = useRef<Engine | null>(null);
  const lastEval = useRef<number | null>(null);
  const lastSpeechPly = useRef(-10);
  const fensRef = useRef(fens);
  fensRef.current = fens;
  const endRef = useRef<EndState | null>(null);

  // Uhren
  const clocked = tc.base > 0;
  const [clock, setClock] = useState({ w: tc.base * 1000, b: tc.base * 1000 });
  const turnStart = useRef<number>(Date.now());
  const [, force] = useState(0);

  useEffect(() => {
    engine.current = new Engine();
    say('greet', true);
    if (help !== 'none') helper.current = new Engine();
    return () => {
      engine.current?.terminate();
      helper.current?.terminate();
      helper.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Angefangene Partie merken
  useEffect(() => {
    if (!end) onSave(moves.length > startMoves.length || startHelps ? moves : null, helps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, helps]);

  // Training: jede Stellung bewerten und bei einem Patzer warnen
  useEffect(() => {
    setHint(null);
    if (help !== 'full' || end || !helper.current) return;
    const c = new Chess(fen);
    if (c.isGameOver()) return;
    // Nach dem eigenen Zug alte Rechnungen abbrechen; nach dem Bot-Zug darf die Patzer-Prüfung noch fertig laufen
    if (c.turn() !== color) helper.current.stop();
    void helper.current.analyse(fen, { depth: 14, movetime: 900 }).then((r) => {
      const l = r.lines[0];
      if (!l || chess.current.history().length === 0 || !fensRef.current.includes(fen)) return;
      if (chess.current.fen() === fen) setEvalLine(l);
      const wp = color === 'w' ? winPercent(l.cp) : 100 - winPercent(l.cp);
      if (c.turn() === color) evalBefore.current = { fen, wp };
      else {
        const i = fensRef.current.lastIndexOf(fen);
        const b = evalBefore.current;
        if (b && fensRef.current[i - 1] === b.fen && b.wp - wp > 18 && r.bestmove) {
          const reply = new Chess(fen).move({ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), promotion: r.bestmove[4] });
          const mine = chess.current.history()[i - 1];
          setWarn(tr(`${mine} war ein Fehler: Stark ist jetzt ${reply.san}. Du kannst den Zug zurücknehmen.`, `${mine} was a mistake: ${reply.san} is strong now. You can take the move back.`));
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, end]);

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
      const playerWon = (result === '1-0' && color === 'w') || (result === '0-1' && color === 'b');
      let medal: EndState['medal'];
      if (playerWon) {
        const n = helpsRef.current;
        medal = help === 'full' || n > 3 ? 1 : n > 0 ? 2 : 3;
        const all = progress.get<Medals>('medals', {});
        if ((all[bot.id] ?? 0) < medal) progress.set('medals', { ...all, [bot.id]: medal });
      }
      const e = { result, reason, gameId: id, medal };
      endRef.current = e;
      onSave(null, 0);
      setEnd(e);
      engine.current?.stop();
      setThinking(false);
      play('end');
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
    [bot, color, tc, help, settings.animations],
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
    setWarn(null);
    checkGameOver();
    return true;
  };

  const countHelp = () => {
    helpsRef.current++;
    setHelps(helpsRef.current);
  };

  const canTakeBack = help !== 'none' && !end && moves.length - startMoves.length >= (chess.current.turn() === color ? 2 : 1);
  const takeBack = () => {
    if (!canTakeBack) return;
    const c = chess.current;
    engine.current?.stop();
    setThinking(false);
    const n = c.turn() === color ? 2 : 1;
    for (let i = 0; i < n; i++) c.undo();
    const h = c.history({ verbose: true });
    const l = h[h.length - 1];
    countHelp();
    setWarn(null);
    setHint(null);
    lastEval.current = null;
    turnStart.current = Date.now();
    setFen(c.fen());
    setMoves(h.map((m) => m.san));
    setFens((f) => f.slice(0, h.length + 1));
    setLastMove(l ? [l.from, l.to] : null);
    setViewPly(null);
  };

  /** Erster Klick: welche Figur? Zweiter Klick: der Zug. */
  const askHint = async () => {
    if (end || chess.current.turn() !== color || !helper.current) return;
    if (hint) {
      setHint({ ...hint, stage: 2 });
      return;
    }
    const f = chess.current.fen();
    setHintBusy(true);
    const r = await helper.current.analyse(f, { depth: 16, movetime: 1500 });
    setHintBusy(false);
    if (r.bestmove && chess.current.fen() === f) {
      countHelp();
      setHint({ uci: r.bestmove, stage: 1 });
    }
  };

  // Tasten: Pfeile blättern, X dreht das Brett
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey) return;
      const n = moves.length;
      if (e.key === 'ArrowLeft') setViewPly((p) => Math.max(0, (p ?? n) - 1));
      if (e.key === 'ArrowRight') setViewPly((p) => (p === null || p + 1 >= n ? null : p + 1));
      if (e.key === 'x') setOrientation((o) => (o === 'w' ? 'b' : 'w'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moves.length]);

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
  const shownLast = useMemo(() => (viewPly === null ? lastMove : replay(moves.slice(0, viewPly)).last), [viewPly, lastMove, moves]);
  const hintArrows: Arrow[] = hint?.stage === 2 && viewPly === null ? [{ from: hint.uci.slice(0, 2), to: hint.uci.slice(2, 4), color: '#3d8be0e6' }] : [];
  const hintSquares: Record<string, string> = hint && viewPly === null ? { [hint.uci.slice(0, 2)]: 'rgba(61,139,224,.5)' } : {};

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
        {isBot ? <Avatar name={bot.name} color={bot.color} /> : <Avatar name={tr("Du", "You")} color="#d9cbb3" />}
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
        <div className="board-col">
          {help === 'full' && <EvalBar cp={evalLine?.cp ?? null} mate={evalLine?.mate} orientation={orientation} />}
          <div className="board-wrap">
            <Board
              fen={shownFen}
              orientation={orientation}
              movable={end || viewPly !== null ? 'none' : color}
              onMove={onUserMove}
              lastMove={shownLast}
              arrows={hintArrows}
              highlights={hintSquares}
              premoves
            />
          </div>
        </div>
        {playerBar(orientation)}
      </div>
      <div className="side">
        <div className="card stack">
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <Avatar name={bot.name} color={bot.color} />
            <div>
              <div style={{ fontWeight: 700 }}>{bot.name}</div>
              <div className="muted small">{bot.friend ? tr('Freund', 'Friend') : 'Bot'} · {bot.elo} Elo</div>
            </div>
          </div>
          {speech && <div className="speech" key={speech}>{speech}</div>}
        </div>

        {end && (
          <div className="result-banner">
            <h2>{playerWon ? tr('Du hast gewonnen!', 'You won!') : isDraw ? tr('Unentschieden', 'Draw') : tr(`${bot.name} gewinnt`, `${bot.name} wins`)}</h2>
            <div>{end.reason} · {end.result}</div>
            {end.medal && (
              <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
                <Medal level={end.medal} />
                <span>{end.medal === 3 ? tr('Gold: ohne Hilfe gewonnen', 'Gold: won without help') : end.medal === 2 ? tr('Silber: mit wenig Hilfe', 'Silver: with a little help') : tr('Bronze: mit viel Hilfe', 'Bronze: with a lot of help')}</span>
              </div>
            )}
            <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
              <button className="btn primary" onClick={() => go('review/' + end.gameId)}>
                {tr('Partie-Review', 'Game review')}
              </button>
              <button className="btn" onClick={onRematch}>{tr('Revanche', 'Rematch')}</button>
              <button className="btn" onClick={onNew}>{tr('Neuer Gegner', 'New opponent')}</button>
            </div>
          </div>
        )}

        {warn && !end && (
          <div className="feedback bad" style={{ justifyContent: 'space-between' }}>
            <span>{warn}</span>
            <button className="btn small" onClick={takeBack} disabled={!canTakeBack}>{tr('Zurücknehmen', 'Take back')}</button>
          </div>
        )}

        {help !== 'none' && !end && (
          <div className="card row">
            <button className="btn small" onClick={() => void askHint()} disabled={hintBusy || thinking || chess.current.turn() !== color || viewPly !== null || hint?.stage === 2}>
              {hintBusy ? tr('Rechnet …', 'Thinking …') : hint ? tr('Zug zeigen', 'Show move') : tr('Tipp', 'Hint')}
            </button>
            <button className="btn small" onClick={takeBack} disabled={!canTakeBack}>{tr('Zug zurücknehmen', 'Take back')}</button>
            <span className="muted small">{tr(`Hilfen: ${helps}`, `Help used: ${helps}`)}</span>
          </div>
        )}

        <div className="card stack">
          <div className="small muted" style={{ minHeight: '1.2em' }}>
            {opening ? `${opening.eco} · ${opening.name}` : tr('Eröffnung: –', 'Opening: –')}
          </div>
          <MoveList moves={moves} current={viewPly ?? moves.length} onSelect={(p) => setViewPly(p === moves.length ? null : p)} />
          {viewPly !== null && (
            <button className="btn small" onClick={() => setViewPly(null)}>{tr('Zurück zur aktuellen Stellung', 'Back to current position')}</button>
          )}
          <div className="row">
            <button className="btn small" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>{tr('Drehen', 'Flip')}</button>
            {!end &&
              (confirmResign ? (
                <>
                  <span className="small">{tr('Wirklich aufgeben?', 'Really resign?')}</span>
                  <button className="btn small" style={{ background: 'var(--bad)', color: '#fff' }} onClick={resign}>{tr('Ja', 'Yes')}</button>
                  <button className="btn small" onClick={() => setConfirmResign(false)}>{tr('Nein', 'No')}</button>
                </>
              ) : (
                <button className="btn small" onClick={() => setConfirmResign(true)} disabled={moves.length < 1}>{tr('Aufgeben', 'Resign')}</button>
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
