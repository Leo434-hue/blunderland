import { Chess, validateFen, type PieceSymbol, type Color, type Square } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import Board, { pieceUrl } from '../components/Board';
import { EvalBar, MoveList, NavButtons } from '../components/Widgets';
import { Engine, formatEval, type EngineLine } from '../lib/engine';
import { useT } from '../lib/i18n';
import { OPENINGS } from '../data/openings';
import { bookMoves, lookupOpening } from '../lib/openings';
import { go, handoff } from '../lib/router';
import { useSettings } from '../lib/settings';
import { playMoveSound } from '../lib/sound';
import { games, newId } from '../lib/storage';

const START = new Chess().fen();
const EMPTY = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

/** Wandelt eine Zugfolge (UCI) in SAN um, für die Anzeige der Engine-Varianten */
function pvToSan(fen: string, pv: string[], max = 8) {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of pv.slice(0, max)) {
    try {
      out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    } catch {
      break;
    }
  }
  return out.join(' ');
}

function guessCastling(board: ReturnType<Chess['board']>) {
  const at = (sq: string) => {
    const f = 'abcdefgh'.indexOf(sq[0]);
    const r = 8 - Number(sq[1]);
    return board[r][f];
  };
  const is = (sq: string, c: Color, t: PieceSymbol) => {
    const p = at(sq);
    return p && p.color === c && p.type === t;
  };
  let s = '';
  if (is('e1', 'w', 'k')) {
    if (is('h1', 'w', 'r')) s += 'K';
    if (is('a1', 'w', 'r')) s += 'Q';
  }
  if (is('e8', 'b', 'k')) {
    if (is('h8', 'b', 'r')) s += 'k';
    if (is('a8', 'b', 'r')) s += 'q';
  }
  return s || '-';
}

export default function Analysis() {
  const { tr, txt } = useT();
  const { settings } = useSettings();
  const init = useMemo(() => handoff.take<{ startFen?: string; moves: string[]; ply: number }>('analysis'), []);
  const [startFen, setStartFen] = useState(init?.startFen ?? START);
  const [moves, setMoves] = useState<string[]>(init?.moves ?? []);
  const [ply, setPly] = useState(init?.ply ?? 0);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [engineOn, setEngineOn] = useState(true);
  const [lines, setLines] = useState<EngineLine[]>([]);
  const [editing, setEditing] = useState(false);
  const [editFen, setEditFen] = useState(START);
  const [brush, setBrush] = useState<string>('wP');
  const [editTurn, setEditTurn] = useState<'w' | 'b'>('w');
  const [pgnText, setPgnText] = useState('');
  const [fenText, setFenText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const engine = useRef<Engine | null>(null);

  const positions = useMemo(() => {
    const c = new Chess(startFen);
    const list: { fen: string; last: [string, string] | null }[] = [{ fen: c.fen(), last: null }];
    for (const m of moves) {
      try {
        const r = c.move(m);
        list.push({ fen: c.fen(), last: [r.from, r.to] });
      } catch {
        break;
      }
    }
    return list;
  }, [startFen, moves]);

  const cur = positions[Math.min(ply, positions.length - 1)];

  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    e.stop();
    setLines([]);
    if (!engineOn || editing) return;
    const c = new Chess(cur.fen);
    if (c.isGameOver()) return;
    const mpv = Math.min(3, c.moves().length);
    void e.analyse(cur.fen, { depth: 22, multipv: mpv, onUpdate: (r) => setLines(r.lines) });
  }, [cur.fen, engineOn, editing]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement).tagName === 'TEXTAREA' || (ev.target as HTMLElement).tagName === 'INPUT') return;
      if (ev.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
      if (ev.key === 'ArrowRight') setPly((p) => Math.min(positions.length - 1, p + 1));
      if (ev.key === 'x') setOrientation((o) => (o === 'w' ? 'b' : 'w'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [positions.length]);

  const onMove = (from: string, to: string, promotion?: string) => {
    const c = new Chess(cur.fen);
    let r;
    try {
      r = c.move({ from, to, promotion });
    } catch {
      return false;
    }
    playMoveSound(r.san);
    if (moves[ply] === r.san) setPly(ply + 1);
    else {
      setMoves([...moves.slice(0, ply), r.san]);
      setPly(ply + 1);
    }
    return true;
  };

  const loadFen = (fen: string) => {
    const v = validateFen(fen.trim());
    if (!v.ok) {
      setMsg(tr('Ungültige FEN: ', 'Invalid FEN: ') + v.error);
      return;
    }
    setStartFen(fen.trim());
    setMoves([]);
    setPly(0);
    setMsg(null);
  };

  const loadPgn = (pgn: string) => {
    const c = new Chess();
    try {
      c.loadPgn(pgn.trim());
    } catch {
      setMsg(tr('PGN konnte nicht gelesen werden.', 'Could not read PGN.'));
      return;
    }
    const hdr = c.getHeaders();
    const start = hdr.FEN ?? START;
    setStartFen(start);
    setMoves(c.history());
    setPly(0);
    setMsg(tr(`PGN geladen: ${c.history().length} Halbzüge.`, `PGN loaded: ${c.history().length} plies.`));
  };

  const pgnOut = () => {
    const c = new Chess(startFen);
    if (startFen !== START) {
      c.setHeader('SetUp', '1');
      c.setHeader('FEN', startFen);
    }
    for (const m of moves) c.move(m);
    return c.pgn();
  };

  const startReview = () => {
    const id = newId();
    const c = new Chess(startFen);
    for (const m of moves) c.move(m);
    let result: '1-0' | '0-1' | '1/2-1/2' = '1/2-1/2';
    if (c.isCheckmate()) result = c.turn() === 'w' ? '0-1' : '1-0';
    games.save({
      id, date: new Date().toISOString(), white: tr('Weiß', 'White'), black: tr('Schwarz', 'Black'), playerColor: 'w',
      result, termination: tr('Analyse', 'Analysis'), startFen: startFen === START ? undefined : startFen, moves,
    });
    go('review/' + id);
  };

  // ---------- Stellungs-Editor ----------
  const editChess = useMemo(() => new Chess(editFen, { skipValidation: true }), [editFen]);
  const onEditClick = (sq: string) => {
    const c = new Chess(editFen, { skipValidation: true });
    const p = c.get(sq as Square);
    if (brush === 'x' || (p && p.color + p.type.toUpperCase() === brush)) c.remove(sq as Square);
    else {
      if (brush[1] === 'K') {
        // nur ein König pro Farbe
        for (const row of c.board()) for (const q of row) if (q && q.type === 'k' && q.color === brush[0]) c.remove(q.square);
      }
      c.put({ color: brush[0] as Color, type: brush[1].toLowerCase() as PieceSymbol }, sq as Square);
    }
    setEditFen(c.fen());
  };
  const finishEdit = () => {
    const parts = editFen.split(' ');
    const fen = `${parts[0]} ${editTurn} ${guessCastling(editChess.board())} - 0 1`;
    const v = validateFen(fen);
    if (!v.ok) {
      setMsg(tr('Diese Stellung ist nicht gültig (z. B. fehlt ein König oder der König steht im Schach). ', 'This position is not valid (e.g. a king is missing or in check). ') + v.error);
      return;
    }
    setEditing(false);
    loadFen(fen);
  };

  const best = lines[0];
  // Eröffnungsbuch: bekannte Fortsetzungen und passende Varianten aus dem Trainer
  const book = useMemo(() => bookMoves(cur.fen), [cur.fen]);
  const trained = useMemo(() => {
    if (startFen !== START || ply === 0) return [];
    const pre = moves.slice(0, ply).join(' ');
    return OPENINGS.map((o) => ({ o, n: o.lines.filter((l) => (l.moves + ' ').startsWith(pre + ' ')).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 4);
  }, [startFen, moves, ply]);

  return (
    <div className="play-layout">
      <div>
        <div className="board-col" style={{ marginTop: 8 }}>
          {!editing && <EvalBar cp={engineOn && best ? best.cp : null} mate={best?.mate} orientation={orientation} />}
          <div className="board-wrap">
            {editing ? (
              <Board fen={editFen} orientation={orientation} onSquareClick={onEditClick} />
            ) : (
              <Board
                fen={cur.fen}
                orientation={orientation}
                movable="turn"
                onMove={onMove}
                lastMove={cur.last}
                arrows={engineOn && best?.pv[0] ? [{ from: best.pv[0].slice(0, 2), to: best.pv[0].slice(2, 4), color: '#3b82f6aa' }] : []}
              />
            )}
          </div>
        </div>
      </div>
      <div className="side">
        {editing ? (
          <div className="card stack">
            <h2>{tr('Stellung aufbauen', 'Set up position')}</h2>
            <div className="muted small">{tr('Figur wählen, dann aufs Feld klicken. Nochmal klicken entfernt sie.', 'Pick a piece, then click a square. Click again to remove it.')}</div>
            <div className="palette">
              {(['w', 'b'] as const).flatMap((c) =>
                ['K', 'Q', 'R', 'B', 'N', 'P'].map((t) => (
                  <button key={c + t} className={brush === c + t ? 'on' : ''} onClick={() => setBrush(c + t)}>
                    <img src={pieceUrl(settings.pieces, c, t.toLowerCase() as PieceSymbol)} alt="" />
                  </button>
                )).concat(c === 'w' ? [<button key="x" className={brush === 'x' ? 'on' : ''} onClick={() => setBrush('x')}>×</button>] : [<span key="sp" />]),
              )}
            </div>
            <div className="row">
              <span>{tr('Am Zug:', 'To move:')}</span>
              <div className="seg">
                <button className={editTurn === 'w' ? 'on' : ''} onClick={() => setEditTurn('w')}>{tr('Weiß', 'White')}</button>
                <button className={editTurn === 'b' ? 'on' : ''} onClick={() => setEditTurn('b')}>{tr('Schwarz', 'Black')}</button>
              </div>
            </div>
            <div className="row">
              <button className="btn small" onClick={() => setEditFen(START)}>{tr('Grundstellung', 'Starting position')}</button>
              <button className="btn small" onClick={() => setEditFen(EMPTY)}>{tr('Leeres Brett', 'Empty board')}</button>
            </div>
            {msg && <div className="feedback bad small">{msg}</div>}
            <div className="row">
              <button className="btn primary" onClick={finishEdit}>{tr('Fertig', 'Done')}</button>
              <button className="btn" onClick={() => { setEditing(false); setMsg(null); }}>{tr('Abbrechen', 'Cancel')}</button>
            </div>
          </div>
        ) : (
          <>
            <div className="card stack">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>{tr('Analyse', 'Analysis')}</h2>
                <div className="seg">
                  <button className={engineOn ? 'on' : ''} onClick={() => setEngineOn(true)}>Stockfish</button>
                  <button className={!engineOn ? 'on' : ''} onClick={() => setEngineOn(false)}>{tr('Aus', 'Off')}</button>
                </div>
              </div>
              {engineOn && (
                <div className="engine-lines">
                  {lines.length === 0 && !new Chess(cur.fen).isGameOver() && <span className="muted"><span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} /> …</span>}
                  {new Chess(cur.fen).isCheckmate() && <span>{tr('Schachmatt', 'Checkmate')}</span>}
                  {lines.map((l, i) => (
                    <div key={i}>
                      <b>{formatEval(l)}</b> {pvToSan(cur.fen, l.pv)}
                    </div>
                  ))}
                  {best && <span className="muted small">{tr('Tiefe', 'Depth')} {best.depth}</span>}
                </div>
              )}
              <div className="small muted">{lookupOpening(cur.fen)?.name ?? ''}</div>
              {book.length > 0 && (
                <details className="book" open>
                  <summary>{tr('Eröffnungsbuch', 'Opening book')}</summary>
                  <div className="book-list">
                    {book.map((b) => (
                      <button key={b.san} onClick={() => onMove(b.from, b.to)}><b>{b.san}</b><span className="muted small">{b.name}</span></button>
                    ))}
                  </div>
                </details>
              )}
              {trained.length > 0 && (
                <div className="row small">
                  <span className="muted">{tr('Trainieren:', 'Train:')}</span>
                  {trained.map(({ o, n }) => <a key={o.id} href={'#/openings/' + o.id}>{txt(o.name)} ({n})</a>)}
                </div>
              )}
              <MoveList moves={moves} current={ply} onSelect={setPly} />
              <NavButtons ply={ply} max={positions.length - 1} setPly={setPly}
                extra={<button className="btn small" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>{tr('Drehen', 'Flip')}</button>} />
              <div className="row">
                <button className="btn small" onClick={() => { setEditFen(cur.fen); setEditTurn(new Chess(cur.fen).turn()); setEditing(true); setMsg(null); }}>{tr('Stellung aufbauen', 'Set up position')}</button>
                <button className="btn small" onClick={() => { setStartFen(START); setMoves([]); setPly(0); }}>↺ {tr('Neu', 'Reset')}</button>
                <button className="btn small" disabled={startFen !== START || !moves.length || new Chess(cur.fen).isGameOver()} onClick={() => { handoff.set('play', { moves: moves.slice(0, ply), color: orientation }); go('play'); }}>{tr('Gegen Bot spielen', 'Play against a bot')}</button>
                <button className="btn small primary" disabled={moves.length < 2} onClick={startReview}>{tr('Partie-Review', 'Game review')}</button>
              </div>
            </div>
            <div className="card stack">
              <h3>{tr('Importieren & Exportieren', 'Import & export')}</h3>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input type="text" placeholder="FEN" value={fenText} onChange={(e) => setFenText(e.target.value)} />
                <button className="btn small" onClick={() => loadFen(fenText)}>{tr('Laden', 'Load')}</button>
              </div>
              <textarea rows={4} placeholder={tr('PGN hier einfügen …', 'Paste PGN here …')} value={pgnText} onChange={(e) => setPgnText(e.target.value)} />
              <div className="row">
                <button className="btn small" onClick={() => loadPgn(pgnText)}>{tr('PGN laden', 'Load PGN')}</button>
                <button className="btn small" onClick={() => { void navigator.clipboard?.writeText(cur.fen); setMsg(tr('FEN kopiert.', 'FEN copied.')); }}>FEN</button>
                <button className="btn small" onClick={() => { void navigator.clipboard?.writeText(pgnOut()); setMsg(tr('PGN kopiert.', 'PGN copied.')); }}>PGN</button>
              </div>
              {msg && <div className="feedback info small">{msg}</div>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
