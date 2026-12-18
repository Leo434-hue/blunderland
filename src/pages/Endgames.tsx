import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import Board from '../components/Board';
import { MoveList } from '../components/Widgets';
import { ENDGAMES, type Endgame } from '../data/endgames';
import { Engine } from '../lib/engine';
import { useT } from '../lib/i18n';
import { go } from '../lib/router';
import { useSettings } from '../lib/settings';
import { play, playMoveSound } from '../lib/sound';
import { progress } from '../lib/storage';

export default function Endgames({ id }: { id?: string }) {
  const eg = ENDGAMES.find((e) => e.id === id);
  return eg ? <Trainer eg={eg} /> : <List />;
}

function goalText(eg: Endgame, tr: (de: string, en: string) => string) {
  if (eg.goal === 'mate') return tr(`Matt in ≤ ${eg.maxMoves} Zügen`, `Mate in ≤ ${eg.maxMoves} moves`);
  if (eg.goal === 'promote') return tr('Bauer umwandeln & gewinnen', 'Promote & win');
  return tr(`Remis halten (${eg.maxMoves} Züge)`, `Hold the draw (${eg.maxMoves} moves)`);
}

function List() {
  const { tr, txt } = useT();
  const solved = progress.get<Record<string, boolean>>('endgames', {});
  return (
    <div className="stack" style={{ gap: 18 }}>
      <h1>🏁 {tr('Endspiel-Training', 'Endgame training')}</h1>
      <p className="muted" style={{ margin: 0 }}>
        {tr('Übe die wichtigsten Grundendspiele gegen Stockfish in voller Stärke. Der Computer verteidigt sich so gut es geht!', 'Practise the most important basic endgames against full-strength Stockfish. The computer defends as well as it can!')}
      </p>
      <div className="grid cols-3">
        {ENDGAMES.map((e) => (
          <button key={e.id} className="card tile stack" style={{ gap: 6 }} onClick={() => go('endgames/' + e.id)}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="big-ico" style={{ margin: 0 }}>{e.icon}</div>
              {solved[e.id] && <span className="pill">✅ {tr('geschafft', 'done')}</span>}
            </div>
            <h3 style={{ margin: 0 }}>{txt(e.name)}</h3>
            <div className="muted small">{txt(e.desc)}</div>
            <span className="pill" style={{ alignSelf: 'flex-start' }}>🎯 {goalText(e, tr)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type Status = { kind: 'playing' } | { kind: 'won'; text: string } | { kind: 'lost'; text: string };

function Trainer({ eg }: { eg: Endgame }) {
  const { tr, txt } = useT();
  const { settings } = useSettings();
  const side = new Chess(eg.fen).turn();
  const [run, setRun] = useState(0);
  const chess = useRef(new Chess(eg.fen));
  const [fen, setFen] = useState(eg.fen);
  const [moves, setMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<[string, string] | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'playing' });
  const [thinking, setThinking] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const engine = useRef<Engine | null>(null);
  const userPromoted = useRef(false);

  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  useEffect(() => {
    engine.current?.stop();
    chess.current = new Chess(eg.fen);
    setFen(eg.fen);
    setMoves([]);
    setLastMove(null);
    setStatus({ kind: 'playing' });
    setThinking(false);
    userPromoted.current = false;
  }, [run, eg.fen]);

  const userMoves = () => Math.ceil(chess.current.history().filter((_, i) => i % 2 === 0).length);

  const win = (text: string) => {
    setStatus({ kind: 'won', text });
    play('end');
    const s = progress.get<Record<string, boolean>>('endgames', {});
    s[eg.id] = true;
    progress.set('endgames', s);
    if (settings.animations) confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
  };
  const lose = (text: string) => {
    setStatus({ kind: 'lost', text });
    play('wrong');
  };

  /** prüft nach jedem Zug, ob das Ziel erreicht oder verfehlt ist; true = vorbei */
  const evaluate = (): boolean => {
    const c = chess.current;
    const n = userMoves();
    if (c.isCheckmate()) {
      if (c.turn() !== side) {
        win(tr('Schachmatt! Super gemacht.', 'Checkmate! Well done.'));
      } else lose(tr('Du wurdest mattgesetzt.', 'You got checkmated.'));
      return true;
    }
    if (c.isDraw() || c.isStalemate()) {
      if (eg.goal === 'draw') win(tr('Remis gehalten! Genau so verteidigt man.', 'Draw held! That’s how to defend.'));
      else lose(c.isStalemate() ? tr('Patt! Das ist nur ein Remis – pass beim nächsten Mal auf.', 'Stalemate! That’s only a draw – watch out next time.') : tr('Remis – das Ziel war ein Sieg.', 'Draw – the goal was to win.'));
      return true;
    }
    if (eg.goal === 'mate' && eg.maxMoves && n >= eg.maxMoves && c.turn() !== side) {
      lose(tr(`Die ${eg.maxMoves} Züge sind um. Versuch es schneller!`, `The ${eg.maxMoves} moves are up. Try to be faster!`));
      return true;
    }
    if (eg.goal === 'draw' && eg.maxMoves && n >= eg.maxMoves && c.turn() !== side) {
      win(tr(`${eg.maxMoves} Züge überstanden – Remis gehalten!`, `Survived ${eg.maxMoves} moves – draw held!`));
      return true;
    }
    return false;
  };

  const engineReply = async () => {
    const c = chess.current;
    const fenNow = c.fen();
    setThinking(true);
    const [r] = await Promise.all([engine.current!.analyse(fenNow, { depth: 18, movetime: 1200 }), new Promise((res) => setTimeout(res, 400))]);
    if (chess.current.fen() !== fenNow) return;
    setThinking(false);
    // Bewertung aus Sicht des Spielers
    const line = r.lines[0];
    if (line) {
      const userCp = side === 'w' ? line.cp : -line.cp;
      if (eg.goal === 'promote' && userPromoted.current && userCp > 500) {
        win(tr('Umgewandelt und klar gewonnen! 👑', 'Promoted and clearly winning! 👑'));
        return;
      }
      if (eg.goal === 'draw' && userCp < -600) {
        lose(tr('Die Stellung ist jetzt verloren. Probier’s nochmal!', 'The position is lost now. Try again!'));
        return;
      }
      if (eg.goal === 'promote' && userCp < 150 && c.history().length > 2) {
        lose(tr('Der Gewinn ist weg – die Stellung ist jetzt nur noch remis.', 'The win is gone – the position is only a draw now.'));
        return;
      }
    }
    if (!r.bestmove) return;
    const m = c.move({ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), promotion: r.bestmove[4] });
    playMoveSound(m.san);
    setFen(c.fen());
    setMoves(c.history());
    setLastMove([m.from, m.to]);
    evaluate();
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (status.kind !== 'playing' || thinking || chess.current.turn() !== side) return false;
    let m;
    try {
      m = chess.current.move({ from, to, promotion });
    } catch {
      return false;
    }
    if (m.promotion) userPromoted.current = true;
    playMoveSound(m.san);
    setFen(chess.current.fen());
    setMoves(chess.current.history());
    setLastMove([m.from, m.to]);
    if (!evaluate()) void engineReply();
    return true;
  };

  return (
    <div className="play-layout">
      <div className="board-wrap">
        <Board fen={fen} orientation={side} movable={status.kind === 'playing' && !thinking ? side : 'none'} onMove={onMove} lastMove={lastMove} />
      </div>
      <div className="side">
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{eg.icon} {txt(eg.name)}</h2>
          <div className="muted">{txt(eg.desc)}</div>
          <span className="pill" style={{ alignSelf: 'flex-start' }}>🎯 {goalText(eg, tr)}</span>
          <div className="feedback info">
            {side === 'w' ? '⚪ ' + tr('Du spielst Weiß', 'You play White') : '⚫ ' + tr('Du spielst Schwarz', 'You play Black')}
            {eg.maxMoves && <span className="muted"> · {tr('Zug', 'Move')} {userMoves()}/{eg.maxMoves}</span>}
            {thinking && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2, marginLeft: 'auto' }} />}
          </div>
          {status.kind === 'won' && <div className="feedback ok">🎉 {status.text}</div>}
          {status.kind === 'lost' && <div className="feedback bad">✗ {status.text}</div>}
          {showTip ? <div className="feedback info">💡 {txt(eg.tip)}</div> : <button className="btn small" onClick={() => setShowTip(true)}>💡 {tr('Tipp anzeigen', 'Show tip')}</button>}
          <MoveList moves={moves} current={moves.length} onSelect={() => {}} />
          <div className="row">
            <button className="btn small primary" onClick={() => setRun((r) => r + 1)}>↺ {tr('Nochmal', 'Try again')}</button>
            <button className="btn small" onClick={() => go('endgames')}>← {tr('Alle Endspiele', 'All endgames')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
