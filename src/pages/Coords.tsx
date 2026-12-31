import { useEffect, useRef, useState } from 'react';
import Board from '../components/Board';
import { useT } from '../lib/i18n';
import { go } from '../lib/router';
import { play } from '../lib/sound';
import { progress } from '../lib/storage';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
const SECONDS = 30;

function randomSquare(not?: string): string {
  let s = not;
  while (!s || s === not) s = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8));
  return s;
}

/** Koordinaten-Training: das genannte Feld so schnell wie möglich finden */
export default function Coords() {
  const { tr } = useT();
  const [side, setSide] = useState<'w' | 'b'>('w');
  const [pieces, setPieces] = useState(false);
  const [run, setRun] = useState(false);
  const [target, setTarget] = useState('');
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [flash, setFlash] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ score: number; record: boolean } | null>(null);
  const [best, setBest] = useState(() => progress.get('coordsBest', 0));
  const endAt = useRef(0);
  const scoreRef = useRef(0);
  scoreRef.current = score;

  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s > 0) return;
      setRun(false);
      setFlash({});
      play('end');
      const old = progress.get('coordsBest', 0);
      const record = scoreRef.current > old;
      if (record) {
        progress.set('coordsBest', scoreRef.current);
        setBest(scoreRef.current);
      }
      setResult({ score: scoreRef.current, record });
    }, 100);
    return () => clearInterval(t);
  }, [run]);

  const start = () => {
    endAt.current = Date.now() + SECONDS * 1000;
    setScore(0);
    setWrong(0);
    setLeft(SECONDS);
    setResult(null);
    setFlash({});
    setTarget(randomSquare());
    setRun(true);
  };

  const click = (sq: string) => {
    if (!run) return;
    if (sq === target) {
      setScore((s) => s + 1);
      setFlash({ [sq]: 'rgba(110,170,80,.65)' });
      setTarget(randomSquare(target));
    } else {
      setWrong((w) => w + 1);
      setFlash({ [sq]: 'rgba(214,72,59,.6)' });
    }
  };

  return (
    <div className="play-layout">
      <div className="board-wrap">
        <Board fen={pieces ? START : EMPTY} orientation={side} onSquareClick={click} highlights={flash} hideCoords />
      </div>
      <div className="side">
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{tr('Koordinaten', 'Coordinates')}</h2>
          <div className="muted small">{tr('Klick das genannte Feld an. Wer Felder blind findet, liest Varianten und Notation schneller.', 'Click the named square. Knowing squares by heart makes notation and lines easier to read.')}</div>
          {run ? (
            <>
              <div className="score-row">
                <div><div className="muted small">{tr('Finde', 'Find')}</div><div className="big-number" style={{ fontSize: '4rem' }}>{target}</div></div>
                <div><div className="muted small">{tr('Zeit', 'Time')}</div><div className="big-number">{left}</div></div>
                <div><div className="muted small">{tr('Richtig', 'Correct')}</div><div className="big-number">{score}</div></div>
              </div>
              <div className="muted small">{tr(`Falsche Klicks: ${wrong}`, `Wrong clicks: ${wrong}`)}</div>
            </>
          ) : (
            <>
              {result && (
                <div className={'feedback ' + (result.record ? 'ok' : 'info')}>
                  {tr(`${result.score} Felder in ${SECONDS} Sekunden, ${wrong} Fehlklicks.`, `${result.score} squares in ${SECONDS} seconds, ${wrong} wrong clicks.`)}
                  {result.record && ' ' + tr('Neuer Rekord!', 'New record!')}
                </div>
              )}
              <div className="row">
                <div className="seg">
                  <button className={side === 'w' ? 'on' : ''} onClick={() => setSide('w')}>{tr('Als Weiß', 'As White')}</button>
                  <button className={side === 'b' ? 'on' : ''} onClick={() => setSide('b')}>{tr('Als Schwarz', 'As Black')}</button>
                </div>
                <div className="seg">
                  <button className={!pieces ? 'on' : ''} onClick={() => setPieces(false)}>{tr('Leer', 'Empty')}</button>
                  <button className={pieces ? 'on' : ''} onClick={() => setPieces(true)}>{tr('Mit Figuren', 'With pieces')}</button>
                </div>
              </div>
              <div className="muted small">{tr(`Rekord: ${best}`, `Best: ${best}`)}</div>
              <div className="row">
                <button className="btn primary" onClick={start}>{result ? tr('Nochmal', 'Again') : tr('Los', 'Go')}</button>
                <button className="btn" onClick={() => go('puzzles')}>{tr('Alle Puzzles', 'All puzzles')}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
