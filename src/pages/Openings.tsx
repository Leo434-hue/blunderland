import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'react';
import Board, { type Arrow } from '../components/Board';
import { MoveList } from '../components/Widgets';
import { OPENINGS, type Opening } from '../data/openings';
import { useT } from '../lib/i18n';
import { lookupOpening, openingForFens } from '../lib/openings';
import { go } from '../lib/router';
import { play, playMoveSound } from '../lib/sound';
import { progress } from '../lib/storage';

const MASTER = 3;
type Scores = Record<string, number>; // "openingId:lineIdx" -> saubere Durchläufe

export default function Openings({ id }: { id?: string }) {
  const op = OPENINGS.find((o) => o.id === id);
  return op ? <Trainer op={op} /> : <List />;
}

function List() {
  const { tr, txt } = useT();
  const scores = progress.get<Scores>('openings', {});
  const group = (side: 'w' | 'b') => (
    <div className="grid cols-3">
      {OPENINGS.filter((o) => o.side === side).map((o) => {
        const mastered = o.lines.filter((_, i) => (scores[`${o.id}:${i}`] ?? 0) >= MASTER).length;
        return (
          <button key={o.id} className="card tile stack" style={{ gap: 6 }} onClick={() => go('openings/' + o.id)}>
            <div className="big-ico" style={{ margin: 0 }}>{o.icon}</div>
            <h3 style={{ margin: 0 }}>{txt(o.name)}</h3>
            <div className="muted small">{txt(o.desc)}</div>
            <div className="progress"><div style={{ width: `${(mastered / o.lines.length) * 100}%` }} /></div>
            <div className="muted small">{tr(`${mastered} von ${o.lines.length} Varianten sitzen`, `${mastered} of ${o.lines.length} lines mastered`)}</div>
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="stack" style={{ gap: 18 }}>
      <h1>📖 {tr('Eröffnungstrainer', 'Opening trainer')}</h1>
      <p className="muted" style={{ margin: 0 }}>
        {tr('Wähle eine Eröffnung. Im Modus „Lernen“ zeigt dir ein Pfeil den Zug, im Modus „Üben“ spielst du die Züge selbst. Eine Variante sitzt, wenn du sie 3-mal fehlerfrei geübt hast.',
          'Pick an opening. In “Learn” mode an arrow shows the move, in “Practice” mode you play the moves yourself. A line is mastered after 3 error-free practice runs.')}
      </p>
      <h2>⚪ {tr('Als Weiß', 'As White')}</h2>
      {group('w')}
      <h2>⚫ {tr('Als Schwarz', 'As Black')}</h2>
      {group('b')}
    </div>
  );
}

function Trainer({ op }: { op: Opening }) {
  const { tr, txt } = useT();
  const [scores, setScores] = useState<Scores>(() => progress.get('openings', {}));
  const firstOpen = op.lines.findIndex((_, i) => (scores[`${op.id}:${i}`] ?? 0) < MASTER);
  const [lineIdx, setLineIdx] = useState(Math.max(0, firstOpen));
  const [mode, setMode] = useState<'learn' | 'practice'>(() => ((scores[`${op.id}:${Math.max(0, firstOpen)}`] ?? -1) >= 0 ? 'practice' : 'learn'));
  const [run, setRun] = useState(0);
  const line = op.lines[lineIdx].moves.split(' ');
  const chess = useRef(new Chess());
  const [fen, setFen] = useState(chess.current.fen());
  const [fens, setFens] = useState<string[]>([chess.current.fen()]);
  const [ply, setPly] = useState(0);
  const [lastMove, setLastMove] = useState<[string, string] | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'bad' | 'info'; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const key = `${op.id}:${lineIdx}`;

  // Neustart bei Variantenwechsel / neuem Durchlauf
  useEffect(() => {
    chess.current = new Chess();
    setFen(chess.current.fen());
    setFens([chess.current.fen()]);
    setPly(0);
    setLastMove(null);
    setMistakes(0);
    setFeedback(null);
    setShowHint(false);
    setDone(false);
  }, [lineIdx, run, mode]);

  const applySan = (san: string) => {
    const r = chess.current.move(san);
    playMoveSound(r.san);
    setFen(chess.current.fen());
    setFens((f) => [...f, chess.current.fen()]);
    setLastMove([r.from, r.to]);
    return r;
  };

  const complete = () => {
    setDone(true);
    play('correct');
    if (mode === 'practice' && mistakes === 0) {
      const s = { ...progress.get<Scores>('openings', {}) };
      s[key] = Math.min(MASTER, (s[key] ?? 0) + 1);
      progress.set('openings', s);
      setScores(s);
      setFeedback({ kind: 'ok', text: tr('Fehlerfrei! ⭐ +1', 'Flawless! ⭐ +1') });
    } else if (mode === 'practice') {
      setFeedback({ kind: 'info', text: tr(`Geschafft, mit ${mistakes} Fehler(n). Nochmal fehlerfrei für einen Stern!`, `Done, with ${mistakes} mistake(s). Again without mistakes for a star!`) });
    } else {
      const s = { ...progress.get<Scores>('openings', {}) };
      s[key] = s[key] ?? 0;
      progress.set('openings', s);
      setScores(s);
      setFeedback({ kind: 'ok', text: tr('Variante gelernt! Jetzt im Modus „Üben“ ohne Pfeile wiederholen.', 'Line learned! Now repeat it in “Practice” mode without arrows.') });
    }
  };

  // Gegnerzüge automatisch spielen
  useEffect(() => {
    if (done || ply >= line.length) return;
    if (chess.current.turn() === op.side) return;
    const t = setTimeout(() => {
      applySan(line[ply]);
      const next = ply + 1;
      setPly(next);
      if (next >= line.length) complete();
    }, ply === 0 ? 600 : 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ply, done, fen]);

  const onMove = (from: string, to: string, promotion?: string) => {
    if (done || ply >= line.length || chess.current.turn() !== op.side) return false;
    const test = new Chess(chess.current.fen());
    let r;
    try {
      r = test.move({ from, to, promotion });
    } catch {
      return false;
    }
    if (r.san === line[ply]) {
      applySan(r.san);
      setShowHint(false);
      setFeedback({ kind: 'ok', text: tr(`✓ ${r.san} – richtig!`, `✓ ${r.san} – correct!`) });
      const next = ply + 1;
      setPly(next);
      if (next >= line.length) complete();
      return true;
    }
    play('wrong');
    setMistakes((m) => m + 1);
    setShowHint(true);
    setFeedback({ kind: 'bad', text: tr(`${r.san} ist hier nicht der Theoriezug. Gesucht ist ${line[ply]}.`, `${r.san} is not the book move here. The move is ${line[ply]}.`) });
    return false;
  };

  const arrows: Arrow[] = [];
  if (!done && ply < line.length && chess.current.turn() === op.side && (mode === 'learn' || showHint)) {
    const t = new Chess(chess.current.fen());
    const r = t.move(line[ply]);
    arrows.push({ from: r.from, to: r.to, color: mode === 'learn' ? '#3b82f6bb' : '#ef4444bb' });
  }
  const opening = openingForFens(fens) ?? lookupOpening(fen);

  return (
    <div className="play-layout">
      <div className="board-wrap">
        <Board fen={fen} orientation={op.side} movable={done ? 'none' : op.side} onMove={onMove} lastMove={lastMove} arrows={arrows} />
      </div>
      <div className="side">
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>{op.icon} {txt(op.name)}</h2>
            <span className="pill">{op.side === 'w' ? tr('Weiß', 'White') : tr('Schwarz', 'Black')}</span>
          </div>
          <div className="seg">
            <button className={mode === 'learn' ? 'on' : ''} onClick={() => setMode('learn')}>🎓 {tr('Lernen', 'Learn')}</button>
            <button className={mode === 'practice' ? 'on' : ''} onClick={() => setMode('practice')}>💪 {tr('Üben', 'Practice')}</button>
          </div>
          <div className="small muted">{opening ? `${opening.eco} · ${opening.name}` : ' '}</div>
          {feedback && <div className={'feedback ' + feedback.kind}>{feedback.text}</div>}
          {!feedback && !done && (
            <div className="feedback info">
              {mode === 'learn' ? tr('Folge dem blauen Pfeil.', 'Follow the blue arrow.') : tr('Spiel die Theoriezüge aus dem Gedächtnis.', 'Play the book moves from memory.')}
            </div>
          )}
          <MoveList moves={line.slice(0, ply)} current={ply} onSelect={() => {}} />
          <div className="progress"><div style={{ width: `${(ply / line.length) * 100}%`, background: 'var(--accent)' }} /></div>
          <div className="row">
            <button className="btn small" onClick={() => setRun((r) => r + 1)}>↺ {tr('Neu starten', 'Restart')}</button>
            {done && lineIdx < op.lines.length - 1 && (
              <button className="btn small primary" onClick={() => setLineIdx(lineIdx + 1)}>{tr('Nächste Variante', 'Next line')} →</button>
            )}
            {done && <button className="btn small primary" onClick={() => setRun((r) => r + 1)}>{tr('Nochmal', 'Again')}</button>}
          </div>
        </div>
        <div className="card stack">
          <h3>{tr('Varianten', 'Lines')}</h3>
          {op.lines.map((l, i) => {
            const sc = scores[`${op.id}:${i}`];
            return (
              <button key={i} className={'bot-card' + (i === lineIdx ? ' on' : '')} onClick={() => setLineIdx(i)} style={{ justifyContent: 'space-between' }}>
                <span>{txt(l.name)}</span>
                <span title={tr('Fehlerfreie Durchläufe', 'Clean runs')}>{'⭐'.repeat(sc ?? 0)}{'☆'.repeat(MASTER - (sc ?? 0))}</span>
              </button>
            );
          })}
          <button className="btn small" onClick={() => go('openings')}>← {tr('Alle Eröffnungen', 'All openings')}</button>
        </div>
      </div>
    </div>
  );
}
