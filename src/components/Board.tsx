import { Chess, type Square, type PieceSymbol, type Color } from 'chess.js';
import { useMemo, useRef, useState, useEffect, type PointerEvent as RPointerEvent } from 'react';
import { useSettings } from '../lib/settings';

export interface Arrow {
  from: string;
  to: string;
  color?: string;
}

export interface Badge {
  icon: string;
  color: string;
}

export interface BoardProps {
  fen: string;
  orientation?: 'w' | 'b';
  /** Wer darf ziehen? 'turn' = die Seite, die am Zug ist */
  movable?: 'w' | 'b' | 'turn' | 'none';
  onMove?: (from: string, to: string, promotion?: string) => boolean | void;
  lastMove?: [string, string] | null;
  arrows?: Arrow[];
  badges?: Record<string, Badge>;
  highlights?: Record<string, string>;
  onSquareClick?: (sq: string) => void;
  /** Züge schon eingeben, während der Gegner denkt */
  premoves?: boolean;
  hideCoords?: boolean;
}

const FILES = 'abcdefgh';

interface PieceItem {
  id: number;
  sq: string;
  color: Color;
  type: PieceSymbol;
}

function squareXY(sq: string, orientation: 'w' | 'b') {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]) - 1;
  return orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
}

function xyToSquare(x: number, y: number, orientation: 'w' | 'b') {
  if (x < 0 || x > 7 || y < 0 || y > 7) return null;
  return orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
}

let nextId = 1;

function diffPieces(prev: PieceItem[], board: ReturnType<Chess['board']>): PieceItem[] {
  const now: { sq: string; color: Color; type: PieceSymbol }[] = [];
  for (const row of board) for (const p of row) if (p) now.push({ sq: p.square, color: p.color, type: p.type });
  const used = new Set<number>();
  const result: (PieceItem | null)[] = now.map(() => null);
  // 1. gleiche Figur auf gleichem Feld behält ihre ID
  now.forEach((p, i) => {
    const m = prev.find((o) => !used.has(o.id) && o.sq === p.sq && o.color === p.color && o.type === p.type);
    if (m) {
      used.add(m.id);
      result[i] = { ...p, id: m.id };
    }
  });
  // 2. sonst nächstgelegene gleichartige Figur (für die Zug-Animation)
  now.forEach((p, i) => {
    if (result[i]) return;
    let best: PieceItem | null = null;
    let bestD = 99;
    for (const o of prev) {
      if (used.has(o.id) || o.color !== p.color || o.type !== p.type) continue;
      const d = Math.abs(FILES.indexOf(o.sq[0]) - FILES.indexOf(p.sq[0])) + Math.abs(+o.sq[1] - +p.sq[1]);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    // Umwandlung: Bauer wird zur neuen Figur
    if (!best && (p.sq[1] === '8' || p.sq[1] === '1')) {
      best = prev.find((o) => !used.has(o.id) && o.color === p.color && o.type === 'p' && Math.abs(+o.sq[1] - +p.sq[1]) === 1) ?? null;
    }
    if (best) {
      used.add(best.id);
      result[i] = { ...p, id: best.id };
    } else result[i] = { ...p, id: nextId++ };
  });
  return result as PieceItem[];
}

export function pieceUrl(set: string, color: Color, type: PieceSymbol) {
  return `pieces/${set}/${color}${type.toUpperCase()}.svg`;
}

export default function Board({
  fen,
  orientation = 'w',
  movable = 'none',
  onMove,
  lastMove,
  arrows = [],
  badges = {},
  highlights = {},
  onSquareClick,
  premoves = false,
  hideCoords = false,
}: BoardProps) {
  const { settings } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const prevPieces = useRef<PieceItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ sq: string; x: number; y: number } | null>(null);
  const [pre, setPre] = useState<[string, string] | null>(null); // Vorauszug
  const [marks, setMarks] = useState<{ arrows: [string, string][]; squares: string[] }>({ arrows: [], squares: [] });
  const rightFrom = useRef<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen, { skipValidation: true });
    } catch {
      return new Chess();
    }
  }, [fen]);

  const pieces = useMemo(() => {
    const p = diffPieces(prevPieces.current, chess.board());
    prevPieces.current = p;
    return p;
  }, [chess]);

  useEffect(() => {
    setSelected(null);
    setPromo(null);
    setMarks({ arrows: [], squares: [] });
  }, [fen]);

  const turn = chess.turn();
  const canPremove = (c: Color) => premoves && movable !== 'none' && movable !== 'turn' && c === movable && c !== turn;

  // Vorauszug ausführen, sobald man dran ist (nicht mehr legal = verfällt)
  useEffect(() => {
    if (!pre) return;
    if (movable === 'none') {
      setPre(null);
      return;
    }
    if (turn !== movable) return;
    const t = setTimeout(() => {
      setPre(null);
      const mv = legalFrom(pre[0]).find((m) => m.to === pre[1]);
      if (mv) onMove?.(pre[0], pre[1], mv.promotion ? 'q' : undefined);
    }, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, pre, movable]);
  const canMoveColor = (c: Color) =>
    movable !== 'none' && (movable === 'turn' ? c === turn : c === movable && c === turn);

  const legalFrom = (sq: string) => {
    try {
      return chess.moves({ square: sq as Square, verbose: true });
    } catch {
      return [];
    }
  };

  const targets = useMemo(() => {
    if (!selected) return new Map<string, boolean>();
    const m = new Map<string, boolean>();
    for (const mv of legalFrom(selected)) m.set(mv.to, !!chess.get(mv.to as Square) || mv.flags.includes('e'));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, chess]);

  const tryMove = (from: string, to: string) => {
    const mv = legalFrom(from).find((m) => m.to === to);
    if (!mv) return false;
    if (mv.promotion) {
      setPromo({ from, to });
      return true;
    }
    onMove?.(from, to);
    setSelected(null);
    return true;
  };

  const pointToSquare = (clientX: number, clientY: number) => {
    const r = ref.current!.getBoundingClientRect();
    const x = Math.floor(((clientX - r.left) / r.width) * 8);
    const y = Math.floor(((clientY - r.top) / r.height) * 8);
    return xyToSquare(x, y, orientation);
  };

  const onPointerDown = (e: RPointerEvent) => {
    if (e.button === 2 && !onSquareClick) {
      rightFrom.current = pointToSquare(e.clientX, e.clientY);
      setPre(null);
      return;
    }
    if (e.button !== 0 || promo) return;
    const sq = pointToSquare(e.clientX, e.clientY);
    if (!sq) return;
    if (marks.arrows.length || marks.squares.length) setMarks({ arrows: [], squares: [] });
    if (onSquareClick) {
      onSquareClick(sq);
      return;
    }
    const p = chess.get(sq as Square);
    if (selected && sq !== selected && targets.has(sq)) {
      tryMove(selected, sq);
      return;
    }
    if (selected && sq !== selected && canPremove(chess.get(selected as Square)?.color ?? turn) && !(p && canPremove(p.color))) {
      setPre([selected, sq]);
      setSelected(null);
      return;
    }
    if (pre) setPre(null);
    if (p && (canMoveColor(p.color) || canPremove(p.color))) {
      setSelected(sq);
      const r = ref.current!.getBoundingClientRect();
      setDrag({ sq, x: e.clientX - r.left, y: e.clientY - r.top });
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } else setSelected(null);
  };

  const onPointerMove = (e: RPointerEvent) => {
    if (!drag) return;
    const r = ref.current!.getBoundingClientRect();
    setDrag({ ...drag, x: e.clientX - r.left, y: e.clientY - r.top });
  };

  const onPointerUp = (e: RPointerEvent) => {
    if (e.button === 2 && rightFrom.current) {
      const from = rightFrom.current;
      const to = pointToSquare(e.clientX, e.clientY);
      rightFrom.current = null;
      if (!to) return;
      setMarks((m) => {
        if (from === to) return { ...m, squares: m.squares.includes(to) ? m.squares.filter((s) => s !== to) : [...m.squares, to] };
        const has = m.arrows.some((a) => a[0] === from && a[1] === to);
        return { ...m, arrows: has ? m.arrows.filter((a) => a[0] !== from || a[1] !== to) : [...m.arrows, [from, to]] };
      });
      return;
    }
    if (!drag) return;
    const sq = pointToSquare(e.clientX, e.clientY);
    const from = drag.sq;
    setDrag(null);
    if (sq && sq !== from) {
      if (canPremove(chess.get(from as Square)?.color ?? turn)) {
        setPre([from, sq]);
        setSelected(null);
      } else if (!tryMove(from, sq)) setSelected(null);
    }
  };

  // Feld des Königs im Schach
  let checkSq: string | null = null;
  if (chess.inCheck()) {
    for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) checkSq = p.square;
  }

  const squares = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const sq = xyToSquare(x, y, orientation)!;
      const light = (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 1;
      const cls = ['sq', light ? 'light' : 'dark'];
      if (lastMove && (lastMove[0] === sq || lastMove[1] === sq)) cls.push('last');
      if (selected === sq) cls.push('sel');
      if (pre && (pre[0] === sq || pre[1] === sq)) cls.push('pre');
      if (marks.squares.includes(sq)) cls.push('mark');
      squares.push(
        <div key={sq} className={cls.join(' ')} style={highlights[sq] ? { boxShadow: `inset 0 0 0 100px ${highlights[sq]}` } : undefined}>
          {checkSq === sq && <div className="check" />}
          {x === 0 && !hideCoords && <span className="coord rank">{sq[1]}</span>}
          {y === 7 && !hideCoords && <span className="coord file">{sq[0]}</span>}
          {settings.legalMoves && targets.has(sq) && <div className={targets.get(sq) ? 'hint capture' : 'hint'} />}
        </div>,
      );
    }
  }

  const allArrows: Arrow[] = [...arrows, ...marks.arrows.map(([from, to]) => ({ from, to, color: '#e08a1ecc' }))];
  const size = ref.current?.getBoundingClientRect().width ?? 0;

  return (
    <div
      className={'board' + (settings.animations ? ' animated' : '') + (onSquareClick ? ' editing' : '')}
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="squares">{squares}</div>
      {pieces.map((p) => {
        const { x, y } = squareXY(p.sq, orientation);
        const dragging = drag && drag.sq === p.sq;
        const style = dragging
          ? { transform: `translate(${drag.x - size / 16}px, ${drag.y - size / 16}px)`, transition: 'none', zIndex: 10 }
          : { transform: `translate(${x * 100}%, ${y * 100}%)` };
        return <img key={p.id} className="piece" src={pieceUrl(settings.pieces, p.color, p.type)} style={style} draggable={false} alt="" />;
      })}
      {Object.entries(badges).map(([sq, b]) => {
        const { x, y } = squareXY(sq, orientation);
        return (
          <div key={'b' + sq} className="badge" style={{ left: `${(x + 1) * 12.5}%`, top: `${y * 12.5}%`, background: b.color }}>
            {b.icon}
          </div>
        );
      })}
      {allArrows.length > 0 && (
        <svg className="arrows" viewBox="0 0 8 8">
          <defs>
            {allArrows.map((a, i) => (
              <marker key={i} id={`ah${i}`} markerWidth="3" markerHeight="3" refX="1.5" refY="1.5" orient="auto" markerUnits="strokeWidth">
                <path d="M0,0 L3,1.5 L0,3 z" fill={a.color ?? '#15781bcc'} />
              </marker>
            ))}
          </defs>
          {allArrows.map((a, i) => {
            const f = squareXY(a.from, orientation);
            const t = squareXY(a.to, orientation);
            const x1 = f.x + 0.5, y1 = f.y + 0.5, x2 = t.x + 0.5, y2 = t.y + 0.5;
            const len = Math.hypot(x2 - x1, y2 - y1);
            const k = (len - 0.35) / len;
            return (
              <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * k} y2={y1 + (y2 - y1) * k}
                stroke={a.color ?? '#15781bcc'} strokeWidth="0.16" strokeLinecap="round" markerEnd={`url(#ah${i})`} />
            );
          })}
        </svg>
      )}
      {promo && (
        <div className="promo-overlay" onPointerDown={(e) => { e.stopPropagation(); setPromo(null); }}>
          <div
            className="promo"
            style={{ left: `${squareXY(promo.to, orientation).x * 12.5}%`, top: squareXY(promo.to, orientation).y === 0 ? 0 : 'auto', bottom: squareXY(promo.to, orientation).y === 0 ? 'auto' : 0 }}
          >
            {(['q', 'n', 'r', 'b'] as PieceSymbol[]).map((t) => (
              <img key={t} src={pieceUrl(settings.pieces, turn, t)} alt={t}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onMove?.(promo.from, promo.to, t);
                  setPromo(null);
                  setSelected(null);
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
