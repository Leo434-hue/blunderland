import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import Board, { type Arrow } from '../components/Board';
import { Engine, winPercent } from '../lib/engine';
import { useT } from '../lib/i18n';
import type { GameReview } from '../lib/review';
import { play, playMoveSound } from '../lib/sound';
import type { SavedGame } from '../lib/storage';

export function mistakePlies(game: SavedGame, review: GameReview) {
  return review.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.color === game.playerColor && (m.cls === 'mistake' || m.cls === 'blunder') && m.bestUci).map(({ i }) => i);
}

/** Eigene Fehler noch einmal spielen: finde in derselben Stellung einen besseren Zug */
export default function Retry({ game, review, fens, onExit }: {
  game: SavedGame;
  review: GameReview;
  fens: { fen: string; last: [string, string] | null }[];
  onExit: () => void;
}) {
  const { tr } = useT();
  const plies = useMemo(() => mistakePlies(game, review), [game, review]);
  const [k, setK] = useState(0);
  const [fen, setFen] = useState(fens[plies[0]].fen);
  const [state, setState] = useState<'ask' | 'busy' | 'ok' | 'bad' | 'shown'>('ask');
  const [text, setText] = useState('');
  const [solved, setSolved] = useState(0);
  const clean = useRef(true);
  const engine = useRef<Engine | null>(null);
  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  const ply = plies[k];
  const mv = review.moves[ply];
  const color = game.playerColor;

  const good = (t: string) => {
    play('correct');
    setState('ok');
    setText(t);
    if (clean.current) setSolved((s) => s + 1);
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (state === 'busy' || state === 'ok' || state === 'shown') return false;
    const c = new Chess(fens[ply].fen);
    let r;
    try {
      r = c.move({ from, to, promotion });
    } catch {
      return false;
    }
    playMoveSound(r.san);
    setFen(c.fen());
    if (r.from + r.to + (r.promotion ?? '') === mv.bestUci || c.isCheckmate()) {
      good(tr(`${r.san} ist der beste Zug.`, `${r.san} is the best move.`));
      return true;
    }
    if (r.san === mv.san) {
      wrong(tr(`${r.san} hast du in der Partie gespielt. Such etwas Besseres.`, `${r.san} is what you played in the game. Look for something better.`));
      return true;
    }
    // andere Züge: Stockfish entscheidet, ob sie (fast) genauso gut sind
    setState('busy');
    void engine.current!.analyse(c.fen(), { depth: 14, movetime: 1200 }).then((a) => {
      const side = (cp: number) => (color === 'w' ? winPercent(cp) : 100 - winPercent(cp));
      const after = c.isGameOver() ? 50 : a.lines[0] ? side(a.lines[0].cp) : 0;
      if (side(review.evals[ply]) - after <= 6) good(tr(`${r.san} ist auch gut. Am stärksten war ${mv.bestSan}.`, `${r.san} is good too. The strongest was ${mv.bestSan}.`));
      else wrong(tr(`${r.san} hilft hier nicht. Prüfe Schachs, Schlagzüge und Drohungen.`, `${r.san} does not help here. Check checks, captures and threats.`));
    });
    return true;
  };
  const wrong = (t: string) => {
    play('wrong');
    clean.current = false;
    setState('bad');
    setText(t);
    setTimeout(() => setFen(fens[ply].fen), 500);
  };
  const next = () => {
    clean.current = true;
    setState('ask');
    setText('');
    setFen(fens[plies[k + 1]]?.fen ?? fen);
    setK(k + 1);
  };

  const arrows: Arrow[] = state === 'shown' && mv.bestUci ? [{ from: mv.bestUci.slice(0, 2), to: mv.bestUci.slice(2, 4), color: '#81b64ccc' }] : [];
  const last = k === plies.length - 1;

  return (
    <div className="play-layout">
      <div className="board-wrap">
        <Board fen={fen} orientation={color} movable={state === 'ask' || state === 'bad' ? color : 'none'} onMove={onMove} lastMove={fen === fens[ply].fen ? fens[ply].last : null} arrows={arrows} />
      </div>
      <div className="side">
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{tr('Fehler üben', 'Learn from mistakes')}</h2>
          <div className="muted small">{tr(`Stellung ${k + 1} von ${plies.length} · Zug ${Math.floor(ply / 2) + 1}`, `Position ${k + 1} of ${plies.length} · move ${Math.floor(ply / 2) + 1}`)}</div>
          <div className="feedback info">{tr(`Du hast ${mv.san} gespielt. Was war besser?`, `You played ${mv.san}. What was better?`)}</div>
          {state === 'busy' && <div className="row"><span className="spinner" /> {tr('Stockfish prüft deinen Zug …', 'Stockfish is checking your move …')}</div>}
          {state === 'ok' && <div className="feedback ok">{text}</div>}
          {state === 'bad' && <div className="feedback bad">{text}</div>}
          {state === 'shown' && <div className="feedback info">{tr(`Besser war ${mv.bestSan}.`, `${mv.bestSan} was better.`)}</div>}
          {(state === 'ok' || state === 'shown') && last && <div>{tr(`Fertig: ${solved} von ${plies.length} auf Anhieb gefunden.`, `Done: ${solved} of ${plies.length} found at the first try.`)}</div>}
          <div className="row">
            {(state === 'ok' || state === 'shown') && !last && <button className="btn primary" onClick={next}>{tr('Nächste Stellung', 'Next position')}</button>}
            {(state === 'ask' || state === 'bad') && <button className="btn small" onClick={() => { clean.current = false; setFen(fens[ply].fen); setState('shown'); }}>{tr('Lösung zeigen', 'Show solution')}</button>}
            <button className="btn small" onClick={onExit}>{tr('Zurück zum Review', 'Back to review')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
