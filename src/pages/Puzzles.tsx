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

export const THEMES: Record<string, { t: Text; d: Text }> = {
  mateIn1: { t: { de: 'Matt in 1', en: 'Mate in 1' }, d: { de: 'Finde das Matt in einem Zug', en: 'Find checkmate in one move' } },
  mateIn2: { t: { de: 'Matt in 2', en: 'Mate in 2' }, d: { de: 'Matt in zwei Zügen', en: 'Checkmate in two moves' } },
  mateIn3: { t: { de: 'Matt in 3', en: 'Mate in 3' }, d: { de: 'Matt in drei Zügen', en: 'Checkmate in three moves' } },
  fork: { t: { de: 'Gabel', en: 'Fork' }, d: { de: 'Eine Figur greift zwei an', en: 'One piece attacks two' } },
  pin: { t: { de: 'Fesselung', en: 'Pin' }, d: { de: 'Die Figur kann nicht weg', en: 'The piece cannot move away' } },
  skewer: { t: { de: 'Spieß', en: 'Skewer' }, d: { de: 'Die wertvolle Figur muss weichen', en: 'The valuable piece must move' } },
  discoveredAttack: { t: { de: 'Abzugsangriff', en: 'Discovered attack' }, d: { de: 'Ziehe eine Figur weg und enthülle einen Angriff', en: 'Move a piece to reveal an attack' } },
  doubleCheck: { t: { de: 'Doppelschach', en: 'Double check' }, d: { de: 'Zwei Figuren geben gleichzeitig Schach', en: 'Two pieces give check at once' } },
  hangingPiece: { t: { de: 'Hängende Figur', en: 'Hanging piece' }, d: { de: 'Schnapp dir ungedeckte Figuren', en: 'Grab undefended pieces' } },
  trappedPiece: { t: { de: 'Gefangene Figur', en: 'Trapped piece' }, d: { de: 'Die Figur kann nicht mehr fliehen', en: 'The piece has no escape' } },
  sacrifice: { t: { de: 'Opfer', en: 'Sacrifice' }, d: { de: 'Gib Material für mehr', en: 'Give material to gain more' } },
  deflection: { t: { de: 'Ablenkung', en: 'Deflection' }, d: { de: 'Lenk den Verteidiger ab', en: 'Lure the defender away' } },
  attraction: { t: { de: 'Hinlenkung', en: 'Attraction' }, d: { de: 'Zieh eine Figur auf ein schlechtes Feld', en: 'Lure a piece onto a bad square' } },
  backRankMate: { t: { de: 'Grundreihenmatt', en: 'Back rank mate' }, d: { de: 'Der König ist hinter seinen Bauern gefangen', en: 'The king is trapped behind its pawns' } },
  smotheredMate: { t: { de: 'Ersticktes Matt', en: 'Smothered mate' }, d: { de: 'Springer-Matt gegen eingeklemmten König', en: 'Knight mate against a boxed-in king' } },
  promotion: { t: { de: 'Umwandlung', en: 'Promotion' }, d: { de: 'Mach aus dem Bauern eine Dame', en: 'Turn the pawn into a queen' } },
  endgame: { t: { de: 'Endspiel', en: 'Endgame' }, d: { de: 'Taktik mit wenig Material', en: 'Tactics with few pieces' } },
};

export function dailyKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

type Level = 'easy' | 'medium' | 'hard';
const LEVELS: Record<Level, [number, number]> = { easy: [0, 1100], medium: [1100, 1500], hard: [1500, 9999] };

/** Eigene Puzzle-Wertung (Elo wie beim Schach: Puzzle = Gegner) */
export interface PuzzleRating {
  rating: number;
  n: number;
  /** Verlauf der letzten 200 Werte */
  history: number[];
}
export const getPuzzleRating = () => progress.get<PuzzleRating>('puzzleRating', { rating: 800, n: 0, history: [800] });

function ratePuzzle(puzzle: number, solved: boolean) {
  const r = getPuzzleRating();
  const expected = 1 / (1 + 10 ** ((puzzle - r.rating) / 400));
  const k = r.n < 20 ? 40 : 20; // am Anfang schneller einpendeln
  const rating = Math.max(400, Math.round(r.rating + k * ((solved ? 1 : 0) - expected)));
  const next = { rating, n: r.n + 1, history: [...r.history, rating].slice(-200) };
  progress.set('puzzleRating', next);
  return { ...next, diff: rating - r.rating };
}

export type RushMode = '3' | '5' | 'survival';
export const getRushBest = () => progress.get<Partial<Record<RushMode, number>>>('rushBest', {});

export default function Puzzles({ sub, arg }: { sub?: string; arg?: string }) {
  const [data, setData] = useState<PuzzleData | null>(null);
  useEffect(() => {
    void loadPuzzles().then(setData);
  }, []);
  if (!data) return <div className="row"><span className="spinner" /> …</div>;
  if (sub === 'rated') return <Rated data={data} />;
  if (sub === 'rush') return <Rush data={data} />;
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
      <h1>Puzzles</h1>
      <button className="card tile row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }} onClick={() => go('puzzles/daily')}>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          
          <div>
            <h2 style={{ margin: 0 }}>{tr('Tagesrätsel', 'Daily puzzle')}</h2>
            <div className="muted">
              {dailyDone[dailyKey()] ? tr('Heute gelöst', 'Solved today') : tr('Das heutige Rätsel – für alle gleich', 'Today’s puzzle – the same for everyone')}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{streak}</div>
          <div className="muted small">{tr('Tage in Folge', 'day streak')}</div>
        </div>
      </button>
      <div className="grid cols-3">
        <button className="card tile stack" style={{ gap: 6 }} onClick={() => go('puzzles/rated')}>
          <h3 style={{ margin: 0 }}>{tr('Mit Wertung', 'Rated')}</h3>
          <div className="big-number">{getPuzzleRating().rating}</div>
          <div className="muted small">{tr('Puzzles passend zu deiner Stärke, die Wertung steigt und fällt mit.', 'Puzzles that match your strength; your rating moves with you.')}</div>
        </button>
        <button className="card tile stack" style={{ gap: 6 }} onClick={() => go('puzzles/rush')}>
          <h3 style={{ margin: 0 }}>{tr('Puzzle-Sprint', 'Puzzle sprint')}</h3>
          <div className="big-number">{Math.max(0, ...Object.values(getRushBest()))}</div>
          <div className="muted small">{tr('Rekord. Löse so viele wie möglich, beim dritten Fehler ist Schluss.', 'Best score. Solve as many as you can; three misses end the run.')}</div>
        </button>
        <button className="card tile stack" style={{ gap: 6 }} onClick={() => go('coords')}>
          <h3 style={{ margin: 0 }}>{tr('Koordinaten', 'Coordinates')}</h3>
          <div className="big-number">{progress.get('coordsBest', 0)}</div>
          <div className="muted small">{tr('Rekord. Finde in 30 Sekunden so viele Felder wie möglich.', 'Best score. Find as many squares as you can in 30 seconds.')}</div>
        </button>
      </div>
      <h2>{tr('Nach Thema üben', 'Practise by theme')}</h2>
      <div className="grid cols-4">
        {Object.entries(THEMES).map(([key, th]) => {
          const ids = data.themes[key] ?? [];
          const done = ids.filter((i) => solved[data.puzzles[i][0]]).length;
          return (
            <button key={key} className="card tile stack" style={{ gap: 6 }} onClick={() => go('puzzles/theme/' + key)}>
              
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
      title={`${tr('Tagesrätsel', 'Daily puzzle')} · ${new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'long' })}`}
      subtitle={done ? tr('Heute schon gelöst – du kannst es trotzdem nochmal spielen.', 'Already solved today – you can still replay it.') : undefined}
      onSolved={() => {
        const d = progress.get<Record<string, boolean>>('daily', {});
        d[key] = true;
        progress.set('daily', d);
        setDone(true);
      }}
      footer={
        <div className="row">
          <button className="btn" onClick={() => go('puzzles')}>{tr('Mehr Puzzles nach Thema', 'More puzzles by theme')}</button>
        </div>
      }
    />
  );
}

function Rated({ data }: { data: PuzzleData }) {
  const { tr } = useT();
  const [rating, setRating] = useState(getPuzzleRating);
  const [diff, setDiff] = useState<number | null>(null);
  const [n, setN] = useState(0);
  const counted = useRef(false);
  const pick = () => {
    const solved = progress.get<Record<string, boolean>>('puzzlesSolved', {});
    const target = getPuzzleRating().rating;
    const open = data.puzzles.filter((p) => !solved[p[0]]);
    const pool = [...(open.length > 20 ? open : data.puzzles)].sort((a, b) => Math.abs(a[3] - target) - Math.abs(b[3] - target)).slice(0, 40);
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const [puzzle, setPuzzle] = useState<RawPuzzle>(pick);
  const count = (ok: boolean) => {
    if (counted.current) return;
    counted.current = true;
    const r = ratePuzzle(puzzle[3], ok);
    setRating(r);
    setDiff(r.diff);
  };
  return (
    <PuzzleSolver
      key={puzzle[0] + n}
      puzzle={puzzle}
      title={tr('Puzzles mit Wertung', 'Rated puzzles')}
      subtitle={tr('Es zählt der erste Versuch. Tipp oder Lösung gilt als nicht gelöst.', 'Only the first try counts. A hint or the solution counts as a miss.')}
      onSolved={(first) => {
        const s = progress.get<Record<string, boolean>>('puzzlesSolved', {});
        s[puzzle[0]] = true;
        progress.set('puzzlesSolved', s);
        count(first);
      }}
      onFailed={() => count(false)}
      onNext={() => {
        counted.current = false;
        setDiff(null);
        setPuzzle(pick());
        setN((x) => x + 1);
      }}
      footer={
        <div className="card stack">
          <div className="score-row">
            <div>
              <div className="muted small">{tr('Deine Wertung', 'Your rating')}</div>
              <div className="big-number">{rating.rating}</div>
            </div>
            {diff !== null && <b>{diff >= 0 ? '+' : '−'}{Math.abs(diff)}</b>}
            <span className="muted small">{tr(`${rating.n} Puzzles gewertet`, `${rating.n} puzzles rated`)}</span>
          </div>
          <button className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => go('puzzles')}>← {tr('Alle Puzzles', 'All puzzles')}</button>
        </div>
      }
    />
  );
}

function Rush({ data }: { data: PuzzleData }) {
  const { tr } = useT();
  const [mode, setMode] = useState<RushMode>(() => progress.get<RushMode>('rushMode', '3'));
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [n, setN] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [puzzle, setPuzzle] = useState<RawPuzzle | null>(null);
  const [record, setRecord] = useState(false);
  const used = useRef(new Set<string>());
  const best = getRushBest();

  const pick = (i: number) => {
    // startet leicht und wird mit jedem Puzzle schwerer
    const target = Math.min(2050, 600 + i * 45);
    const pool = data.puzzles.filter((p) => !used.current.has(p[0])).sort((a, b) => Math.abs(a[3] - target) - Math.abs(b[3] - target)).slice(0, 25);
    const p = pool[Math.floor(Math.random() * pool.length)];
    used.current.add(p[0]);
    return p;
  };
  const start = () => {
    used.current = new Set();
    progress.set('rushMode', mode);
    setScore(0);
    setMisses(0);
    setN(0);
    setRecord(false);
    setPuzzle(pick(0));
    setNow(Date.now());
    setEndAt(mode === 'survival' ? 0 : Date.now() + Number(mode) * 60000);
    setPhase('run');
  };
  const over = (final: number) => {
    setPhase('over');
    play('end');
    const b = getRushBest();
    if (final > (b[mode] ?? 0)) {
      progress.set('rushBest', { ...b, [mode]: final });
      setRecord(true);
    }
  };
  useEffect(() => {
    if (phase !== 'run' || !endAt) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [phase, endAt]);
  useEffect(() => {
    if (phase === 'run' && endAt && now >= endAt) over(score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const next = (ok: boolean) => {
    if (phase !== 'run') return;
    const s = score + (ok ? 1 : 0);
    const m = misses + (ok ? 0 : 1);
    setScore(s);
    setMisses(m);
    if (m >= 3) return over(s);
    setPuzzle(pick(n + 1));
    setN(n + 1);
  };

  const left = Math.max(0, Math.ceil((endAt - now) / 1000));
  const label = (m: RushMode) => (m === 'survival' ? tr('Ohne Uhr', 'No clock') : tr(`${m} Minuten`, `${m} minutes`));
  const panel = (
    <div className="card stack">
      <div className="score-row">
        <div>
          <div className="muted small">{tr('Gelöst', 'Solved')}</div>
          <div className="big-number">{score}</div>
        </div>
        {phase === 'run' && endAt > 0 && (
          <div>
            <div className="muted small">{tr('Zeit', 'Time')}</div>
            <div className="big-number">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>
          </div>
        )}
        <div>
          <div className="muted small">{tr('Fehler', 'Misses')}</div>
          <span className="strikes" aria-label={`${misses}/3`}>{[0, 1, 2].map((i) => <i key={i} className={i < misses ? 'on' : ''} />)}</span>
        </div>
      </div>
      {phase === 'run' && <button className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => over(score)}>{tr('Beenden', 'Stop')}</button>}
    </div>
  );

  if (phase === 'run' && puzzle)
    return <PuzzleSolver key={puzzle[0] + n} rush puzzle={puzzle} title={tr('Puzzle-Sprint', 'Puzzle sprint')} onSolved={() => next(true)} onFailed={() => next(false)} footer={panel} />;

  return (
    <div className="stack" style={{ gap: 18, maxWidth: 560 }}>
      <h1>{tr('Puzzle-Sprint', 'Puzzle sprint')}</h1>
      {phase === 'over' && (
        <div className="result-banner">
          <h2>{tr(`${score} gelöst`, `${score} solved`)}</h2>
          <div>{record ? tr('Neuer Rekord!', 'New record!') : tr(`Dein Rekord: ${best[mode] ?? 0}`, `Your best: ${best[mode] ?? 0}`)}</div>
        </div>
      )}
      <div className="card stack">
        <p style={{ margin: 0 }}>{tr('Die Puzzles fangen leicht an und werden schwerer. Ein falscher Zug zählt als Fehler, nach drei Fehlern ist Schluss.', 'Puzzles start easy and get harder. One wrong move is a miss; three misses end the run.')}</p>
        <div className="seg" style={{ alignSelf: 'flex-start' }}>
          {(['3', '5', 'survival'] as RushMode[]).map((m) => (
            <button key={m} className={mode === m ? 'on' : ''} onClick={() => { setMode(m); setPhase('ready'); }}>{label(m)}</button>
          ))}
        </div>
        <div className="muted small">{tr(`Rekord in diesem Modus: ${best[mode] ?? 0}`, `Best in this mode: ${best[mode] ?? 0}`)}</div>
        <div className="row">
          <button className="btn primary big" onClick={start}>{phase === 'over' ? tr('Nochmal', 'Again') : tr('Los', 'Go')}</button>
          <button className="btn big" onClick={() => go('puzzles')}>{tr('Alle Puzzles', 'All puzzles')}</button>
        </div>
      </div>
    </div>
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
      title={txt(th.t)}
      subtitle={streak > 1 ? tr(`${streak} richtig in Folge`, `${streak} correct in a row`) : undefined}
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
  rush = false,
}: {
  puzzle: RawPuzzle;
  title: string;
  subtitle?: string;
  onSolved: (firstTry: boolean) => void;
  onFailed?: () => void;
  onNext?: () => void;
  footer?: React.ReactNode;
  /** Sprint: kein Tipp, ein Fehler beendet das Puzzle, danach geht es sofort weiter */
  rush?: boolean;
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
    }, rush ? 350 : 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const solved = () => {
    setState('solved');
    play('correct');
    if (rush) {
      setTimeout(() => onSolved(true), 300);
      return;
    }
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
        setTimeout(() => apply(solution[next]), rush ? 250 : 450);
      }
      return true;
    }
    play('wrong');
    if (rush) {
      setState('shown');
      setTimeout(() => onFailed?.(), 500);
      return false;
    }
    setState('wrong');
    if (!failed) onFailed?.();
    setFailed(true);
    return false;
  };

  const showSolution = () => {
    if (!failed) onFailed?.();
    setFailed(true);
    setState('shown');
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
            <span className={'side-dot ' + playerColor} />
            {playerColor === 'w' ? tr('Weiß am Zug – finde den besten Zug!', 'White to move – find the best move!') : tr('Schwarz am Zug – finde den besten Zug!', 'Black to move – find the best move!')}
          </div>
          {state === 'wrong' && <div className="feedback bad">{tr('Das ist nicht der Zug. Versuch’s nochmal!', 'That’s not it. Try again!')}</div>}
          {state === 'playing' && step > 1 && <div className="feedback ok">{tr('Richtig! Weiter so …', 'Correct! Keep going …')}</div>}
          {state === 'solved' && <div className="feedback ok">{failed ? tr('Gelöst (mit Hilfe).', 'Solved (with help).') : tr('Super, gelöst!', 'Great, solved!')}</div>}
          {state === 'shown' && (rush ? <div className="feedback bad">{tr('Falsch.', 'Wrong.')}</div> : <div className="feedback info">{tr('So geht die Lösung.', 'Here is the solution.')}</div>)}
          {(state === 'solved' || state === 'shown') && (
            <div className="muted small">
              {tr('Schwierigkeit', 'Rating')}: {rating} · {themes.map((t) => (THEMES[t] ? txt(THEMES[t].t) : t)).join(', ')}
            </div>
          )}
          <div className="row">
            {!rush && state !== 'solved' && state !== 'shown' && (
              <>
                <button className="btn small" onClick={() => { setHint(true); if (!failed) onFailed?.(); setFailed(true); }}>{tr('Tipp', 'Hint')}</button>
                <button className="btn small" onClick={showSolution}>{tr('Lösung zeigen', 'Show solution')}</button>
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
