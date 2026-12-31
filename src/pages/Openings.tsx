import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import Board, { type Arrow } from '../components/Board';
import { MiniBoard, MoveList } from '../components/Widgets';
import { LINE_COUNT, OPENINGS, type Opening } from '../data/openings';
import { useT } from '../lib/i18n';
import { lookupOpening, openingForFens } from '../lib/openings';
import { go, handoff } from '../lib/router';
import { play, playMoveSound } from '../lib/sound';
import { progress } from '../lib/storage';

const MASTER = 3;
type Scores = Record<string, number>; // "openingId:lineIdx" -> saubere Durchläufe
type Misses = Record<string, number>; // "openingId:lineIdx" -> wie oft zuletzt danebengelegen
type Mode = 'learn' | 'practice' | 'drill';

/** Stellung, die in der Liste als Vorschau gezeigt wird */
function previewFen(op: Opening) {
  const c = new Chess();
  const n = op.showAfter ?? Math.min(...op.lines.map((l) => l.moves.split(' ').length), 6);
  for (const san of op.lines[0].moves.split(' ').slice(0, n)) c.move(san);
  return c.fen();
}

export default function Openings({ id }: { id?: string }) {
  const op = OPENINGS.find((o) => o.id === id);
  return op ? <Trainer op={op} /> : <List />;
}

function Pips({ n }: { n: number }) {
  return (
    <span className="pips" aria-label={`${n}/${MASTER}`}>
      {Array.from({ length: MASTER }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}
    </span>
  );
}

type SideFilter = 'all' | 'w' | 'b';

function List() {
  const { tr, txt } = useT();
  const scores = progress.get<Scores>('openings', {});
  const [favs, setFavs] = useState<string[]>(() => progress.get('openingFavs', ['pirc']));
  const [side, setSide] = useState<SideFilter>(() => progress.get<SideFilter>('openingSide', 'all'));
  const [q, setQ] = useState('');

  const toggleFav = (id: string) => {
    const f = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    progress.set('openingFavs', f);
    setFavs(f);
  };
  const needle = q.trim().toLowerCase();
  const matches = (o: Opening) =>
    (side === 'all' || o.side === side) &&
    (!needle || [o.name, o.desc, ...o.lines.map((l) => l.name)].some((t) => t.de.toLowerCase().includes(needle) || t.en.toLowerCase().includes(needle)));

  const card = (o: Opening) => {
    const mastered = o.lines.filter((_, i) => (scores[`${o.id}:${i}`] ?? 0) >= MASTER).length;
    const fav = favs.includes(o.id);
    return (
      <div key={o.id} className="opening-cell">
        <button className="card tile opening-card" onClick={() => go('openings/' + o.id)}>
          <MiniBoard fen={previewFen(o)} orientation={o.side} />
          <div className="stack" style={{ gap: 6, minWidth: 0 }}>
            <h3 style={{ margin: 0, paddingRight: 26 }}>{txt(o.name)}</h3>
            <div className="muted small">{txt(o.desc)}</div>
            <div className="progress"><div style={{ width: `${(mastered / o.lines.length) * 100}%` }} /></div>
            <div className="muted small">{tr(`${mastered} von ${o.lines.length} Varianten sitzen`, `${mastered} of ${o.lines.length} lines mastered`)}</div>
          </div>
        </button>
        <button className={'fav' + (fav ? ' on' : '')} aria-pressed={fav} onClick={() => toggleFav(o.id)}
          title={fav ? tr('Aus meinem Repertoire entfernen', 'Remove from my repertoire') : tr('Zu meinem Repertoire', 'Add to my repertoire')}>★</button>
      </div>
    );
  };

  const shown = OPENINGS.filter(matches);
  const sections: [string, Opening[]][] = [
    [tr('Mein Repertoire', 'My repertoire'), shown.filter((o) => favs.includes(o.id))],
    [tr('Weiß: 1.e4', 'White: 1.e4'), shown.filter((o) => o.side === 'w' && o.cat === 'e4')],
    [tr('Weiß: 1.d4', 'White: 1.d4'), shown.filter((o) => o.side === 'w' && o.cat === 'd4')],
    [tr('Weiß: andere erste Züge', 'White: other first moves'), shown.filter((o) => o.side === 'w' && o.cat === 'other')],
    [tr('Schwarz gegen 1.e4', 'Black against 1.e4'), shown.filter((o) => o.side === 'b' && o.cat === 'e4')],
    [tr('Schwarz gegen 1.d4 und andere', 'Black against 1.d4 and others'), shown.filter((o) => o.side === 'b' && o.cat !== 'e4')],
  ];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <h1>{tr('Eröffnungstrainer', 'Opening trainer')}</h1>
      <p className="muted lead">
        {tr('Lernen: Ein Pfeil zeigt dir den Zug. Üben: Du spielst eine Variante aus dem Gedächtnis. Drill: Der Gegner wählt zufällig eine Variante, und du musst richtig antworten. Varianten, bei denen du Fehler machst, kommen öfter dran.',
          'Learn: an arrow shows the move. Practice: play one line from memory. Drill: the opponent picks a random line and you must answer correctly. Lines you get wrong come up more often.')}
      </p>
      <div className="row">
        <div className="seg">
          {(['all', 'w', 'b'] as SideFilter[]).map((v) => (
            <button key={v} className={side === v ? 'on' : ''} onClick={() => { setSide(v); progress.set('openingSide', v); }}>
              {v === 'all' ? tr('Alle', 'All') : v === 'w' ? tr('Als Weiß', 'As White') : tr('Als Schwarz', 'As Black')}
            </button>
          ))}
        </div>
        <input type="text" className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Eröffnung oder Variante suchen', 'Search opening or line')} />
        <span className="muted small">{tr(`${OPENINGS.length} Eröffnungen, ${LINE_COUNT} Varianten`, `${OPENINGS.length} openings, ${LINE_COUNT} lines`)}</span>
      </div>
      {shown.length === 0 && <div className="muted">{tr('Nichts gefunden.', 'Nothing found.')}</div>}
      {sections.filter(([, list]) => list.length).map(([title, list]) => (
        <section key={title} className="stack" style={{ gap: 10 }}>
          <h2 className="section-title">{title}</h2>
          <div className="opening-grid">{list.map(card)}</div>
        </section>
      ))}
    </div>
  );
}

function pickDrillLine(op: Opening, scores: Scores, misses: Misses, last: number | null) {
  const weights = op.lines.map((_, i) => {
    if (i === last && op.lines.length > 1) return 0;
    const k = `${op.id}:${i}`;
    return 1 + (MASTER - Math.min(MASTER, scores[k] ?? 0)) + 2 * (misses[k] ?? 0);
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return 0;
}

function Trainer({ op }: { op: Opening }) {
  const { tr, txt } = useT();
  const [scores, setScores] = useState<Scores>(() => progress.get('openings', {}));
  const [misses, setMisses] = useState<Misses>(() => progress.get('openingsMiss', {}));
  const firstOpen = op.lines.findIndex((_, i) => (scores[`${op.id}:${i}`] ?? 0) < MASTER);
  const [lineIdx, setLineIdx] = useState(Math.max(0, firstOpen));
  const [mode, setMode] = useState<Mode>(() => ((scores[`${op.id}:${Math.max(0, firstOpen)}`] ?? -1) >= 0 ? 'practice' : 'learn'));
  const [run, setRun] = useState(0);
  const [session, setSession] = useState({ runs: 0, clean: 0 });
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
  const keepBoard = useRef(false); // Wechsel der Variante mitten im Drill, ohne neu zu starten
  const hidden = mode === 'drill' && !done; // im Drill bleibt die Variante geheim

  useEffect(() => {
    if (keepBoard.current) {
      keepBoard.current = false;
      return;
    }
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

  const nextDrill = () => {
    const i = pickDrillLine(op, progress.get('openings', {}), progress.get('openingsMiss', {}), lineIdx);
    setLineIdx(i);
    setRun((r) => r + 1);
  };

  const startMode = (m: Mode) => {
    setMode(m);
    if (m === 'drill') {
      setSession({ runs: 0, clean: 0 });
      setLineIdx(pickDrillLine(op, scores, misses, null));
    }
  };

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
    if (mode === 'learn') {
      const s = { ...progress.get<Scores>('openings', {}) };
      s[key] = s[key] ?? 0;
      progress.set('openings', s);
      setScores(s);
      setFeedback({ kind: 'ok', text: tr('Variante gelernt. Jetzt im Modus „Üben“ ohne Pfeil wiederholen.', 'Line learned. Now repeat it in “Practice” mode without the arrow.') });
      return;
    }
    const clean = mistakes === 0;
    const m = { ...progress.get<Misses>('openingsMiss', {}) };
    m[key] = clean ? Math.max(0, (m[key] ?? 0) - 1) : (m[key] ?? 0) + 1;
    progress.set('openingsMiss', m);
    setMisses(m);
    if (mode === 'drill') setSession((s) => ({ runs: s.runs + 1, clean: s.clean + (clean ? 1 : 0) }));
    if (clean) {
      const s = { ...progress.get<Scores>('openings', {}) };
      s[key] = Math.min(MASTER, (s[key] ?? 0) + 1);
      progress.set('openings', s);
      setScores(s);
      setFeedback({ kind: 'ok', text: tr('Fehlerfrei – ein Punkt mehr für diese Variante.', 'Flawless – one more point for this line.') });
    } else {
      setFeedback({ kind: 'info', text: tr(`Geschafft, mit ${mistakes} Fehler(n). Diese Variante kommt im Drill jetzt öfter.`, `Done, with ${mistakes} mistake(s). This line will come up more often in the drill.`) });
    }
  };

  // Gegnerzüge automatisch spielen
  useEffect(() => {
    if (done) return;
    if (ply >= line.length) {
      if (ply > 0) complete();
      return;
    }
    if (chess.current.turn() === op.side) return;
    const t = setTimeout(() => {
      applySan(line[ply]);
      const next = ply + 1;
      setPly(next);
    }, ply === 0 ? 600 : 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ply, done, fen, lineIdx]);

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
      setFeedback({ kind: 'ok', text: tr(`${r.san} – richtig.`, `${r.san} – correct.`) });
      setPly(ply + 1);
      return true;
    }
    // Der Zug gehört zu einer anderen Variante dieser Eröffnung
    const other = op.lines.findIndex((l) => {
      const mv = l.moves.split(' ');
      return mv[ply] === r.san && line.slice(0, ply).every((m, i) => m === mv[i]);
    });
    if (other >= 0 && mode === 'drill') {
      keepBoard.current = true;
      setLineIdx(other);
      applySan(r.san);
      setShowHint(false);
      setFeedback({ kind: 'ok', text: tr(`${r.san} – auch ein Repertoirezug. Es geht mit dieser Variante weiter.`, `${r.san} – also a repertoire move. We continue with that line.`) });
      setPly(ply + 1);
      return true;
    }
    if (other >= 0) {
      setShowHint(true);
      setFeedback({ kind: 'info', text: tr(`${r.san} ist auch gut und gehört zu „${txt(op.lines[other].name)}“. In dieser Variante spielst du ${line[ply]}.`, `${r.san} is fine too and belongs to “${txt(op.lines[other].name)}”. In this line you play ${line[ply]}.`) });
      return false;
    }
    play('wrong');
    setMistakes((m) => m + 1);
    setShowHint(true);
    setFeedback({ kind: 'bad', text: tr(`${r.san} ist hier nicht der Repertoirezug. Gesucht ist ${line[ply]}.`, `${r.san} is not the repertoire move here. The move is ${line[ply]}.`) });
    return false;
  };

  const arrows: Arrow[] = [];
  if (!done && ply < line.length && chess.current.turn() === op.side && (mode === 'learn' || showHint)) {
    const t = new Chess(chess.current.fen());
    const r = t.move(line[ply]);
    arrows.push({ from: r.from, to: r.to, color: mode === 'learn' ? '#3d8be0e6' : '#d6483be6' });
  }
  const opening = openingForFens(fens) ?? lookupOpening(fen);
  const cur = op.lines[lineIdx];

  // Varianten nach Gruppe ordnen
  const groups = useMemo(() => {
    const g: { title: string | null; items: number[] }[] = [];
    op.lines.forEach((l, i) => {
      const title = l.group ? txt(l.group) : null;
      const same = g.find((x) => x.title === title);
      if (same) same.items.push(i);
      else g.push({ title, items: [i] });
    });
    return g;
  }, [op, txt]);

  return (
    <div className="play-layout">
      <div className="board-wrap">
        <Board fen={fen} orientation={op.side} movable={done ? 'none' : op.side} onMove={onMove} lastMove={lastMove} arrows={arrows} />
      </div>
      <div className="side">
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>{txt(op.name)}</h2>
            <span className="pill">{op.side === 'w' ? tr('Weiß', 'White') : tr('Schwarz', 'Black')}</span>
          </div>
          <div className="seg">
            <button className={mode === 'learn' ? 'on' : ''} onClick={() => startMode('learn')}>{tr('Lernen', 'Learn')}</button>
            <button className={mode === 'practice' ? 'on' : ''} onClick={() => startMode('practice')}>{tr('Üben', 'Practice')}</button>
            <button className={mode === 'drill' ? 'on' : ''} onClick={() => startMode('drill')}>{tr('Drill (zufällig)', 'Drill (random)')}</button>
          </div>
          <div className="line-title">
            {hidden ? (
              <span className="muted">{tr('Welche Variante kommt? Der Gegner wählt zufällig.', 'Which line is it? The opponent picks at random.')}</span>
            ) : (
              <>
                {cur.group && <span className="muted small">{txt(cur.group)}</span>}
                <b>{txt(cur.name)}</b>
              </>
            )}
          </div>
          <div className="small muted">{opening ? `${opening.eco} · ${opening.name}` : ' '}</div>
          {feedback && <div className={'feedback ' + feedback.kind}>{feedback.text}</div>}
          {!feedback && !done && (
            <div className="feedback info">
              {mode === 'learn' ? tr('Folge dem blauen Pfeil.', 'Follow the blue arrow.') : tr('Spiel die Züge aus dem Gedächtnis.', 'Play the moves from memory.')}
            </div>
          )}
          {cur.note && (mode === 'learn' || done) && <div className="note">{txt(cur.note)}</div>}
          <MoveList moves={line.slice(0, ply)} current={ply} onSelect={() => {}} />
          <div className="progress"><div style={{ width: `${(ply / line.length) * 100}%`, background: 'var(--accent)' }} /></div>
          {mode === 'drill' && session.runs > 0 && (
            <div className="small muted">{tr(`Diese Runde: ${session.clean} von ${session.runs} fehlerfrei`, `This session: ${session.clean} of ${session.runs} flawless`)}</div>
          )}
          <div className="row">
            {mode === 'drill' ? (
              <button className={'btn small' + (done ? ' primary' : '')} onClick={nextDrill}>{tr('Nächste zufällige Variante', 'Next random line')}</button>
            ) : (
              <>
                <button className="btn small" onClick={() => setRun((r) => r + 1)}>{tr('Neu starten', 'Restart')}</button>
                {done && lineIdx < op.lines.length - 1 && (
                  <button className="btn small primary" onClick={() => setLineIdx(lineIdx + 1)}>{tr('Nächste Variante', 'Next line')}</button>
                )}
              </>
            )}
            {done && (
              <>
                <button className="btn small" onClick={() => { handoff.set('play', { moves: line, color: op.side }); go('play'); }}>{tr('Gegen Bot weiterspielen', 'Play on against a bot')}</button>
                <button className="btn small" onClick={() => { handoff.set('analysis', { moves: line, ply: line.length }); go('analysis'); }}>{tr('Analysieren', 'Analyse')}</button>
              </>
            )}
          </div>
        </div>
        <div className="card stack">
          <h3>{tr('Varianten', 'Lines')}</h3>
          <div className="line-list">
            {groups.map((g, gi) => (
              <div key={gi} className="stack" style={{ gap: 4 }}>
                {g.title && <div className="group-title">{g.title}</div>}
                {g.items.map((i) => (
                  <button key={i} className={'line-item' + (i === lineIdx && !hidden ? ' on' : '')}
                    onClick={() => { if (mode === 'drill') setMode('practice'); setLineIdx(i); setRun((r) => r + 1); }}>
                    <span>{txt(op.lines[i].name)}</span>
                    <Pips n={scores[`${op.id}:${i}`] ?? 0} />
                  </button>
                ))}
              </div>
            ))}
          </div>
          <button className="btn small" onClick={() => go('openings')}>{tr('Alle Eröffnungen', 'All openings')}</button>
        </div>
      </div>
    </div>
  );
}
