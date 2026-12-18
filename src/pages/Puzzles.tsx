import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'react';
import Board from '../components/Board';
import { useT, type Text } from '../lib/i18n';
import { go } from '../lib/router';
import { play, playMoveSound } from '../lib/sound';
import { progress } from '../lib/storage';
import confetti from 'canvas-confetti';
import { useSettings } from '../lib/settings';

type RawPuzzle = [string, string, string, number, string[]];
interface PuzzleData {
  puzzles: RawPuzzle[];
  themes: Record<string, number[]>;
  daily: number[];
}

let cache: Promise<PuzzleData> | null = null;
function loadPuzzles() {
  cache ??= fetch(new URL('data/puzzles.json', document.baseURI)).then((r) => r.json());
  return cache;
}

export const THEMES: Record<string, { icon: string; t: Text; d: Text }> = {
  mateIn1: { icon: '1️⃣', t: { de: 'Matt in 1', en: 'Mate in 1' }, d: { de: 'Finde das Matt in einem Zug', en: 'Find checkmate in one move' } },
  mateIn2: { icon: '2️⃣', t: { de: 'Matt in 2', en: 'Mate in 2' }, d: { de: 'Matt in zwei Zügen', en: 'Checkmate in two moves' } },
  mateIn3: { icon: '3️⃣', t: { de: 'Matt in 3', en: 'Mate in 3' }, d: { de: 'Matt in drei Zügen', en: 'Checkmate in three moves' } },
  fork: { icon: '🍴', t: { de: 'Gabel', en: 'Fork' }, d: { de: 'Eine Figur greift zwei an', en: 'One piece attacks two' } },
  pin: { icon: '📌', t: { de: 'Fesselung', en: 'Pin' }, d: { de: 'Die Figur kann nicht weg', en: 'The piece cannot move away' } },
  skewer: { icon: '🍢', t: { de: 'Spieß', en: 'Skewer' }, d: { de: 'Die wertvolle Figur muss weichen', en: 'The valuable piece must move' } },
  discoveredAttack: { icon: '🎭', t: { de: 'Abzugsangriff', en: 'Discovered attack' }, d: { de: 'Ziehe eine Figur weg und enthülle einen Angriff', en: 'Move a piece to reveal an attack' } },
  doubleCheck: { icon: '⚡', t: { de: 'Doppelschach', en: 'Double check' }, d: { de: 'Zwei Figuren geben gleichzeitig Schach', en: 'Two pieces give check at once' } },
  hangingPiece: { icon: '🎁', t: { de: 'Hängende Figur', en: 'Hanging piece' }, d: { de: 'Schnapp dir ungedeckte Figuren', en: 'Grab undefended pieces' } },
  trappedPiece: { icon: '🪤', t: { de: 'Gefangene Figur', en: 'Trapped piece' }, d: { de: 'Die Figur kann nicht mehr fliehen', en: 'The piece has no escape' } },
  sacrifice: { icon: '🔥', t: { de: 'Opfer', en: 'Sacrifice' }, d: { de: 'Gib Material für mehr', en: 'Give material to gain more' } },
  deflection: { icon: '↪️', t: { de: 'Ablenkung', en: 'Deflection' }, d: { de: 'Lenk den Verteidiger ab', en: 'Lure the defender away' } },
  attraction: { icon: '🧲', t: { de: 'Hinlenkung', en: 'Attraction' }, d: { de: 'Zieh eine Figur auf ein schlechtes Feld', en: 'Lure a piece onto a bad square' } },
  backRankMate: { icon: '🧱', t: { de: 'Grundreihenmatt', en: 'Back rank mate' }, d: { de: 'Der König ist hinter seinen Bauern gefangen', en: 'The king is trapped behind its pawns' } },
  smotheredMate: { icon: '🐴', t: { de: 'Ersticktes Matt', en: 'Smothered mate' }, d: { de: 'Springer-Matt gegen eingeklemmten König', en: 'Knight mate against a boxed-in king' } },
  promotion: { icon: '👑', t: { de: 'Umwandlung', en: 'Promotion' }, d: { de: 'Mach aus dem Bauern eine Dame', en: 'Turn the pawn into a queen' } },
  endgame: { icon: '🏁', t: { de: 'Endspiel', en: 'Endgame' }, d: { de: 'Taktik mit wenig Material', en: 'Tactics with few pieces' } },
};

export function dailyKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

type Level = 'easy' | 'medium' | 'hard';
const LEVELS: Record<Level, [number, number]> = { easy: [0, 1100], medium: [1100, 1500], hard: [1500, 9999] };

export default function Puzzles({ sub, arg }: { sub?: string; arg?: string }) {
  const [data, setData] = useState<PuzzleData | null>(null);
  useEffect(() => {
    void loadPuzzles().then(setData);
  }, []);
  if (!data) return <div className="row"><span className="spinner" /> …</div>;
  if (sub === 'daily') return <Daily data={data} />;
  if (sub === 'theme' && arg && data.themes[arg]) return <ThemeTrainer data={data} theme={arg} />;
  return <Overview data={data} />;
}

function Overview({ data }: { data: PuzzleData }) {
  const { tr, txt } = useT();
  const solved = progress.get<Record<string, boolean>>('puzzlesSolved', {});
  const dailyDone = progress.get<Record<string, boolean>>('daily', {});
  const streak = dailyStreak(dailyDone);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <h1>🧩 Puzzles</h1>
      <button className="card tile row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }} onClick={() => go('puzzles/daily')}>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <div className="big-ico">📅</div>
          <div>
            <h2 style={{ margin: 0 }}>{tr('Tagesrätsel', 'Daily puzzle')}</h2>
            <div className="muted">
              {dailyDone[dailyKey()] ? tr('Heute gelöst ✅', 'Solved today ✅') : tr('Das heutige Rätsel – für alle gleich', 'Today’s puzzle – the same for everyone')}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>🔥 {streak}</div>
          <div className="muted small">{tr('Tage in Folge', 'day streak')}</div>
        </div>
      </button>
      <h2>{tr('Nach Thema üben', 'Practise by theme')}</h2>
      <div className="grid cols-4">
        {Object.entries(THEMES).map(([key, th]) => {
          const ids = data.themes[key] ?? [];
          const done = ids.filter((i) => solved[data.puzzles[i][0]]).length;
          return (
            <button key={key} className="card tile stack" style={{ gap: 6 }} onClick={() => go('puzzles/theme/' + key)}>
              <div className="big-ico" style={{ margin: 0 }}>{th.icon}</div>
              <h3 style={{ margin: 0 }}>{txt(th.t)}</h3>
              <div className="muted small">{txt(th.d)}</div>
              <div className="progress"><div style={{ width: `${(done / Math.max(1, ids.length)) * 100}%` }} /></div>
              <div className="muted small">{done} / {ids.length}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function dailyStreak(done: Record<string, boolean>) {
  let n = 0;
  const d = new Date();
  if (!done[dailyKey(d)]) d.setDate(d.getDate() - 1);
  while (done[dailyKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function Daily({ data }: { data: PuzzleData }) {
  const { tr, lang } = useT();
  const key = dailyKey();
  const dayNr = Math.floor(new Date(key + 'T12:00:00').getTime() / 86400000);
  const p = data.puzzles[data.daily[dayNr % data.daily.length]];
  const [done, setDone] = useState(() => !!progress.get<Record<string, boolean>>('daily', {})[key]);
  return (
    <PuzzleSolver
      puzzle={p}
      title={`📅 ${tr('Tagesrätsel', 'Daily puzzle')} · ${new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'long' })}`}
      subtitle={done ? tr('Heute schon gelöst ✅ – du kannst es trotzdem nochmal spielen.', 'Already solved today ✅ – you can still replay it.') : undefined}
      onSolved={() => {
        const d = progress.get<Record<string, boolean>>('daily', {});
        d[key] = true;
        progress.set('daily', d);
        setDone(true);
      }}
      footer={
        <div className="row">
          <button className="btn" onClick={() => go('puzzles')}>🧩 {tr('Mehr Puzzles nach Thema', 'More puzzles by theme')}</button>
        </div>
      }
    />
  );
}

function ThemeTrainer({ data, theme }: { data: PuzzleData; theme: string }) {
  const { tr, txt } = useT();
  const [level, setLevel] = useState<Level>(() => progress.get('puzzleLevel', 'easy'));
  const [n, setN] = useState(0);
  const [streak, setStreak] = useState(0);
  const pick = () => {
    const solved = progress.get<Record<string, boolean>>('puzzlesSolved', {});
    const [lo, hi] = LEVELS[level];
    const all = data.themes[theme].map((i) => data.puzzles[i]);
    let pool = all.filter((p) => p[3] >= lo && p[3] < hi && !solved[p[0]]);
    if (!pool.length) pool = all.filter((p) => p[3] >= lo && p[3] < hi);
    if (!pool.length) pool = all;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const [puzzle, setPuzzle] = useState<RawPuzzle>(pick);
  useEffect(() => {
    setPuzzle(pick());
    progress.set('puzzleLevel', level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);
  const th = THEMES[theme];
  return (
    <PuzzleSolver
      key={puzzle[0] + n}
      puzzle={puzzle}
      title={`${th.icon} ${txt(th.t)}`}
      subtitle={streak > 1 ? tr(`🔥 ${streak} richtig in Folge`, `🔥 ${streak} correct in a row`) : undefined}
      onSolved={(first) => {
        const s = progress.get<Record<string, boolean>>('puzzlesSolved', {});
        s[puzzle[0]] = true;
        progress.set('puzzlesSolved', s);
        setStreak((x) => (first ? x + 1 : 0));
      }}
      onFailed={() => setStreak(0)}
      onNext={() => {
        setPuzzle(pick());
        setN((x) => x + 1);
      }}
      footer={
        <div className="stack">
          <div className="seg">
            {(['easy', 'medium', 'hard'] as Level[]).map((l) => (
              <button key={l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>
                {l === 'easy' ? tr('Leicht', 'Easy') : l === 'medium' ? tr('Mittel', 'Medium') : tr('Schwer', 'Hard')}
              </button>
            ))}
          </div>
          <button className="btn small" onClick={() => go('puzzles')}>← {tr('Alle Themen', 'All themes')}</button>
        </div>
      }
    />
  );
}

function PuzzleSolver({
  puzzle,
  title,
  subtitle,
  onSolved,
  onFailed,
  onNext,
  footer,
}: {
  puzzle: RawPuzzle;
  title: string;
  subtitle?: string;
  onSolved: (firstTry: boolean) => void;
  onFailed?: () => void;
  onNext?: () => void;
  footer?: React.ReactNode;
}) {
  const { tr, txt } = useT();
  const { settings } = useSettings();
  const [, startFen, movesStr, rating, themes] = puzzle;
  const solution = movesStr.split(' ');
  const chess = useRef(new Chess(startFen));
  const [fen, setFen] = useState(startFen);
  const [step, setStep] = useState(0); // Index des nächsten Zugs in solution
  const [lastMove, setLastMove] = useState<[string, string] | null>(null);
  const [state, setState] = useState<'playing' | 'wrong' | 'solved' | 'shown'>('playing');
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(false);
  const playerColor = new Chess(startFen).turn() === 'w' ? 'b' : 'w';

  const apply = (uci: string) => {
    const r = chess.current.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    playMoveSound(r.san);
    setFen(chess.current.fen());
    setLastMove([r.from, r.to]);
  };

  // erster Zug kommt vom Gegner
  useEffect(() => {
    const t = setTimeout(() => {
      apply(solution[0]);
      setStep(1);
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const solved = () => {
    setState('solved');
    play('correct');
    onSolved(!failed);
    if (!failed && settings.animations) confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (state === 'solved' || state === 'shown' || step === 0) return false;
    const expected = solution[step];
    const test = new Chess(chess.current.fen());
    let r;
    try {
      r = test.move({ from, to, promotion });
    } catch {
      return false;
    }
    const uci = r.from + r.to + (r.promotion ?? '');
    // Jedes Matt zählt als richtig, auch wenn es ein anderer Zug ist
    if (uci === expected || test.isCheckmate()) {
      apply(uci);
      setHint(false);
      setState('playing');
      const next = step + 1;
      if (next >= solution.length || test.isCheckmate()) {
        setStep(solution.length);
        solved();
      } else {
        setStep(next + 1);
        setTimeout(() => apply(solution[next]), 450);
      }
      return true;
    }
    play('wrong');
    setState('wrong');
    if (!failed) onFailed?.();
    setFailed(true);
    return false;
  };

  const showSolution = () => {
    setFailed(true);
    setState('shown');
    onFailed?.();
    let i = step;
    const run = () => {
      if (i >= solution.length) return;
      apply(solution[i]);
      i++;
      setStep(i);
      setTimeout(run, 700);
    };
    run();
  };

  const expected = solution[step];
  const highlights: Record<string, string> = {};
  if (hint && expected && state !== 'solved') highlights[expected.slice(0, 2)] = 'rgba(59,130,246,.45)';

  return (
    <div className="play-layout">
      <div className="board-wrap">
        <Board fen={fen} orientation={playerColor} movable={state === 'solved' || state === 'shown' ? 'none' : playerColor} onMove={onMove} lastMove={lastMove} highlights={highlights} />
      </div>
      <div className="side">
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{title}</h2>
          {subtitle && <div className="muted small">{subtitle}</div>}
          <div className="feedback info">
            <span style={{ fontSize: '1.4rem' }}>{playerColor === 'w' ? '⚪' : '⚫'}</span>
            {playerColor === 'w' ? tr('Weiß am Zug – finde den besten Zug!', 'White to move – find the best move!') : tr('Schwarz am Zug – finde den besten Zug!', 'Black to move – find the best move!')}
          </div>
          {state === 'wrong' && <div className="feedback bad">✗ {tr('Das ist nicht der Zug. Versuch’s nochmal!', 'That’s not it. Try again!')}</div>}
          {state === 'playing' && step > 1 && <div className="feedback ok">✓ {tr('Richtig! Weiter so …', 'Correct! Keep going …')}</div>}
          {state === 'solved' && <div className="feedback ok">🎉 {failed ? tr('Gelöst (mit Hilfe).', 'Solved (with help).') : tr('Super, gelöst!', 'Great, solved!')}</div>}
          {state === 'shown' && <div className="feedback info">👀 {tr('So geht die Lösung.', 'Here is the solution.')}</div>}
          {(state === 'solved' || state === 'shown') && (
            <div className="muted small">
              {tr('Schwierigkeit', 'Rating')}: {rating} · {themes.map((t) => (THEMES[t] ? txt(THEMES[t].t) : t)).join(', ')}
            </div>
          )}
          <div className="row">
            {state !== 'solved' && state !== 'shown' && (
              <>
                <button className="btn small" onClick={() => { setHint(true); setFailed(true); }}>💡 {tr('Tipp', 'Hint')}</button>
                <button className="btn small" onClick={showSolution}>👀 {tr('Lösung zeigen', 'Show solution')}</button>
              </>
            )}
            {onNext && (state === 'solved' || state === 'shown') && (
              <button className="btn primary" onClick={onNext}>{tr('Nächstes Puzzle', 'Next puzzle')} →</button>
            )}
          </div>
        </div>
        {footer}
      </div>
    </div>
  );
}
