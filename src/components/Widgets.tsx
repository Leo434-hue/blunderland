import { useT } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { winPercent } from '../lib/engine';
import type { ReactNode } from 'react';

/** Bewertungsbalken: cp aus Sicht von Weiß */
export function EvalBar({ cp, mate, orientation = 'w' }: { cp: number | null; mate?: number | null; orientation?: 'w' | 'b' }) {
  const wp = cp === null ? 50 : winPercent(cp);
  const label =
    cp === null ? '' : mate !== null && mate !== undefined ? `M${Math.abs(mate)}` : Math.abs(cp / 100).toFixed(1);
  const whiteAhead = cp === null || cp >= 0;
  const flipped = orientation === 'b';
  return (
    <div className="evalbar">
      <div className="white" style={{ height: `${wp}%`, [flipped ? 'top' : 'bottom']: 0 }} />
      <div
        className="label"
        style={{
          color: whiteAhead ? '#403d39' : '#f4f4f4',
          [whiteAhead !== flipped ? 'bottom' : 'top']: 4,
        }}
      >
        {label}
      </div>
    </div>
  );
}

/** Bewertungsverlauf der Partie (Werte = cp aus Sicht von Weiß) */
export function EvalGraph({
  values,
  current,
  onSelect,
  marks = [],
}: {
  values: number[];
  current: number;
  onSelect: (i: number) => void;
  marks?: { i: number; color: string }[];
}) {
  const w = 600;
  const h = 90;
  const n = Math.max(values.length - 1, 1);
  const pts = values.map((v, i) => [(i / n) * w, h - (winPercent(v) / 100) * h]);
  const area = `M0,${h} ` + pts.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ` L${w},${h} Z`;
  return (
    <svg
      className="evalgraph"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      onClick={(e) => {
        const r = (e.currentTarget as SVGElement).getBoundingClientRect();
        onSelect(Math.round(((e.clientX - r.left) / r.width) * n));
      }}
    >
      <path d={area} fill="#f4f4f4" />
      <line x1="0" x2={w} y1={h / 2} y2={h / 2} stroke="#888" strokeWidth="1" strokeDasharray="4 4" />
      {marks.map((m) => (
        <circle key={m.i} cx={pts[m.i]?.[0]} cy={pts[m.i]?.[1]} r="4" fill={m.color} />
      ))}
      <line x1={(current / n) * w} x2={(current / n) * w} y1="0" y2={h} stroke="var(--accent)" strokeWidth="2" />
    </svg>
  );
}

/** Zugliste mit Klick-Navigation. index = Anzahl gespielter Halbzüge der angezeigten Stellung */
export function MoveList({
  moves,
  current,
  onSelect,
  decorate,
}: {
  moves: string[];
  current: number;
  onSelect: (ply: number) => void;
  decorate?: (ply: number) => ReactNode;
}) {
  const rows = [];
  for (let i = 0; i < moves.length; i += 2) {
    rows.push(
      <div className="mrow" key={i}>
        <span className="num">{i / 2 + 1}.</span>
        {[i, i + 1].map((k) =>
          k < moves.length ? (
            <span key={k} className={'mv' + (current === k + 1 ? ' cur' : '')} onClick={() => onSelect(k + 1)}
              ref={(el) => {
                // nur die Zugliste scrollen, nicht die ganze Seite
                const box = el?.closest('.moves') as HTMLElement | null;
                if (el && box && current === k + 1) box.scrollTop = el.offsetTop - box.clientHeight / 2;
              }}>
              {decorate?.(k + 1)}
              {moves[k]}
            </span>
          ) : (
            <span key={k} />
          ),
        )}
      </div>,
    );
  }
  return <div className="moves">{rows.length ? rows : <span className="muted small" style={{ padding: 6 }}>—</span>}</div>;
}

export function NavButtons({ ply, max, setPly, extra }: { ply: number; max: number; setPly: (n: number) => void; extra?: ReactNode }) {
  return (
    <div className="row" style={{ justifyContent: 'center' }}>
      <button className="btn small" onClick={() => setPly(0)} disabled={ply === 0}>⏮</button>
      <button className="btn small" onClick={() => setPly(Math.max(0, ply - 1))} disabled={ply === 0}>◀</button>
      <button className="btn small" onClick={() => setPly(Math.min(max, ply + 1))} disabled={ply >= max}>▶</button>
      <button className="btn small" onClick={() => setPly(max)} disabled={ply >= max}>⏭</button>
      {extra}
    </div>
  );
}

/** Medaille für einen Sieg: 3 = Gold, 2 = Silber, 1 = Bronze */
export function Medal({ level }: { level: 1 | 2 | 3 }) {
  const { tr } = useT();
  const name = level === 3 ? 'Gold' : level === 2 ? tr('Silber', 'Silver') : 'Bronze';
  return <span className={'medal m' + level} title={name} role="img" aria-label={name}>{level === 3 ? '1' : level === 2 ? '2' : '3'}</span>;
}

export function Avatar({ name, color, size }: { name: string; color: string; size?: 'lg' }) {
  const words = name.replace(/[^A-Za-zÄÖÜäöüß ]/g, '').split(' ').filter(Boolean);
  const initials = words.length > 1 ? (words[0][0] + words[words.length - 1][0]).toUpperCase() : (words[0] ?? '?').slice(0, 2);
  return (
    <div className={'avatar' + (size ? ' ' + size : '')} style={{ ['--av' as string]: color }}>
      {initials}
    </div>
  );
}

/** Kleines, nicht bedienbares Brett für Listen und Vorschauen */
export function MiniBoard({ fen, orientation = 'w', size, lastMove }: { fen: string; orientation?: 'w' | 'b'; size?: number; lastMove?: [string, string] }) {
  const { settings } = useSettings();
  const rows = fen.split(' ')[0].split('/');
  const cells: { sq: string; piece?: string }[] = [];
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < Number(ch); i++) cells.push({ sq: 'abcdefgh'[f++] + (8 - r) });
      } else {
        cells.push({ sq: 'abcdefgh'[f++] + (8 - r), piece: (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase() });
      }
    }
  });
  const ordered = orientation === 'w' ? cells : [...cells].reverse();
  return (
    <div className="mini-board" style={size ? { width: size } : undefined}>
      {ordered.map((c) => {
        const light = ('abcdefgh'.indexOf(c.sq[0]) + Number(c.sq[1])) % 2 === 1;
        const hl = lastMove?.includes(c.sq);
        return (
          <div key={c.sq} className={'msq ' + (light ? 'light' : 'dark') + (hl ? ' last' : '')}>
            {c.piece && <img src={`pieces/${settings.pieces}/${c.piece}.svg`} alt="" draggable={false} />}
          </div>
        );
      })}
    </div>
  );
}

/** Silhouette einer Figur als Icon (färbt sich mit currentColor) */
export function PieceIcon({ piece, size = 20 }: { piece: 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'; size?: number }) {
  return <span className="piece-icon" style={{ width: size, height: size, ['--src' as string]: `url("${new URL(`pieces/fresca/b${piece}.svg`, document.baseURI).href}")` }} />;
}
