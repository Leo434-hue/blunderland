import { useState } from 'react';
import { Medal } from '../components/Widgets';
import { BOTS, botById } from '../data/bots';
import { LINE_COUNT } from '../data/openings';
import { useT } from '../lib/i18n';
import type { GameReview } from '../lib/review';
import { go } from '../lib/router';
import { games, progress, type SavedGame } from '../lib/storage';
import type { Medals } from './Play';
import { getPuzzleRating, getRushBest } from './Puzzles';

interface Wdl { w: number; d: number; l: number }
const total = (r: Wdl) => r.w + r.d + r.l;

function outcome(g: SavedGame): keyof Wdl {
  if (g.result === '1/2-1/2') return 'd';
  return (g.result === '1-0') === (g.playerColor === 'w') ? 'w' : 'l';
}
function tally(list: SavedGame[]): Wdl {
  const r = { w: 0, d: 0, l: 0 };
  for (const g of list) r[outcome(g)]++;
  return r;
}

function WdlRow({ label, r }: { label: string; r: Wdl }) {
  const { tr } = useT();
  const n = total(r);
  const text = tr(`${r.w} gewonnen, ${r.d} remis, ${r.l} verloren`, `${r.w} won, ${r.d} drawn, ${r.l} lost`);
  return (
    <tr>
      <td>{label}</td>
      <td className="wdl-cell">
        <div className="wdl" title={text} role="img" aria-label={text}>
          {(['w', 'd', 'l'] as const).filter((k) => r[k] > 0).map((k) => <span key={k} className={k} style={{ flexGrow: r[k] }} />)}
        </div>
      </td>
      <td className="num">{r.w}</td>
      <td className="num">{r.d}</td>
      <td className="num">{r.l}</td>
      <td className="num"><b>{Math.round(((r.w + r.d / 2) / n) * 100)} %</b></td>
    </tr>
  );
}

function WdlTable({ title, rows }: { title: string; rows: [string, Wdl][] }) {
  const { tr } = useT();
  return (
    <div className="card stack">
      <h2 style={{ margin: 0 }}>{title}</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="list stats">
          <thead>
            <tr className="muted small">
              <th />
              <th />
              <th className="num"><i className="key w" />{tr('Siege', 'Wins')}</th>
              <th className="num"><i className="key d" />{tr('Remis', 'Draws')}</th>
              <th className="num"><i className="key l" />{tr('Verloren', 'Losses')}</th>
              <th className="num">{tr('Punkte', 'Score')}</th>
            </tr>
          </thead>
          <tbody>{rows.map(([label, r]) => <WdlRow key={label} label={label} r={r} />)}</tbody>
        </table>
      </div>
    </div>
  );
}

/** Verlauf der Puzzle-Wertung: eine Linie, Wert am Ende, Ablesen per Maus */
function RatingLine({ values }: { values: number[] }) {
  const { tr } = useT();
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 170, L = 44, R = 52, T = 14, B = 14;
  const step = Math.max(...values) - Math.min(...values) > 300 ? 200 : 100;
  const lo = Math.floor(Math.min(...values) / step) * step;
  const hi = Math.max(lo + step, Math.ceil(Math.max(...values) / step) * step);
  const x = (i: number) => L + (i / (values.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  const i = hover ?? values.length - 1;
  return (
    <svg className="rating-line" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={tr(`Puzzle-Wertung von ${values[0]} auf ${values[values.length - 1]}`, `Puzzle rating from ${values[0]} to ${values[values.length - 1]}`)}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        setHover(Math.max(0, Math.min(values.length - 1, Math.round(((px - L) / (W - L - R)) * (values.length - 1)))));
      }}
      onPointerLeave={() => setHover(null)}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" className="tick">{v}</text>
        </g>
      ))}
      <path d={values.map((v, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {hover !== null && <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="var(--muted)" strokeWidth="1" />}
      <circle cx={x(i)} cy={y(values[i])} r="5" fill="var(--accent)" stroke="var(--panel)" strokeWidth="2" />
      <text x={x(i) + 10} y={y(values[i]) + 4} className="value">{values[i]}</text>
    </svg>
  );
}

export default function Stats() {
  const { tr, lang } = useT();
  const list = games.list().filter((g) => g.botId);
  const medals = progress.get<Medals>('medals', {});
  const pr = getPuzzleRating();
  const rush = getRushBest();
  const scores = progress.get<Record<string, number>>('openings', {});
  const mastered = Object.values(scores).filter((s) => s >= 3).length;

  const reviewed = list.filter((g) => g.review).map((g) => ({ g, r: g.review as GameReview }));
  const acc = reviewed.length ? Math.round(reviewed.reduce((s, { g, r }) => s + r.accuracy[g.playerColor], 0) / reviewed.length) : null;

  // Fehler nach Partiephase (eigene Züge aus ausgewerteten Partien)
  const phase = { open: [0, 0], mid: [0, 0], end: [0, 0] };
  for (const { g, r } of reviewed)
    r.moves.forEach((m, i) => {
      if (m.color !== g.playerColor) return;
      const p = i < 20 ? phase.open : i < 60 ? phase.mid : phase.end;
      p[1]++;
      if (m.cls === 'mistake' || m.cls === 'blunder') p[0]++;
    });
  const phases: [string, number[]][] = [
    [tr('Züge 1–10', 'Moves 1–10'), phase.open],
    [tr('Züge 11–30', 'Moves 11–30'), phase.mid],
    [tr('Ab Zug 31', 'From move 31'), phase.end],
  ];
  const worst = phases.filter(([, p]) => p[1] >= 10).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])[0];

  const byBot: [string, Wdl][] = BOTS.map((b) => [`${b.name} (${b.elo})`, tally(list.filter((g) => g.botId === b.id))] as [string, Wdl]).filter(([, r]) => total(r));
  const fam = new Map<string, SavedGame[]>();
  for (const g of list) {
    if (!g.opening) continue;
    const k = g.opening.replace(/^[A-E]\d\d /, '').split(':')[0];
    fam.set(k, [...(fam.get(k) ?? []), g]);
  }
  const byOpening = [...fam.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([k, v]) => [k, tally(v)] as [string, Wdl]);
  const all = tally(list);

  const tile = (label: string, value: string | number, sub?: string) => (
    <div className="card stack" style={{ gap: 4 }}>
      <div className="muted small">{label}</div>
      <div className="big-number">{value}</div>
      {sub && <div className="muted small">{sub}</div>}
    </div>
  );

  return (
    <div className="stack" style={{ gap: 18 }}>
      <h1>{tr('Statistik', 'Statistics')}</h1>
      <div className="grid cols-4">
        {tile(tr('Partien gegen Bots', 'Games against bots'), list.length, list.length ? tr(`${all.w} gewonnen, ${all.d} remis, ${all.l} verloren`, `${all.w} won, ${all.d} drawn, ${all.l} lost`) : undefined)}
        {tile(tr('Genauigkeit', 'Accuracy'), acc === null ? '–' : `${acc} %`, tr(`Ausgewertete Partien: ${reviewed.length}`, `Reviewed games: ${reviewed.length}`))}
        {tile(tr('Puzzle-Wertung', 'Puzzle rating'), pr.rating, tr(`${pr.n} gewertet, Sprint-Rekord ${Math.max(0, ...Object.values(rush))}`, `${pr.n} rated, sprint best ${Math.max(0, ...Object.values(rush))}`))}
        {tile(tr('Eröffnungsvarianten', 'Opening lines'), mastered, tr(`von ${LINE_COUNT} sitzen`, `of ${LINE_COUNT} mastered`))}
      </div>

      {list.length === 0 ? (
        <div className="card row" style={{ justifyContent: 'space-between' }}>
          <span className="muted">{tr('Nach deiner ersten Partie siehst du hier, gegen wen und mit welcher Eröffnung es läuft.', 'After your first game you will see here which opponents and openings work for you.')}</span>
          <button className="btn primary" onClick={() => go('play')}>{tr('Partie starten', 'Start a game')}</button>
        </div>
      ) : (
        <>
          <WdlTable title={tr('Nach Farbe', 'By color')} rows={([[tr('Als Weiß', 'As White'), tally(list.filter((g) => g.playerColor === 'w'))], [tr('Als Schwarz', 'As Black'), tally(list.filter((g) => g.playerColor === 'b'))]] as [string, Wdl][]).filter(([, r]) => total(r))} />
          <WdlTable title={tr('Nach Gegner', 'By opponent')} rows={byBot} />
          {byOpening.length > 0 && <WdlTable title={tr('Nach Eröffnung', 'By opening')} rows={byOpening} />}
        </>
      )}

      {reviewed.length > 0 && (
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{tr('Wo die Fehler passieren', 'Where mistakes happen')}</h2>
          <table className="list stats">
            <tbody>
              {phases.filter(([, p]) => p[1]).map(([label, p]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td className="num"><b>{((p[0] / p[1]) * 100).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: 1 })} %</b></td>
                  <td className="muted small">{tr(`${p[0]} Fehler und Patzer in ${p[1]} Zügen`, `${p[0]} mistakes and blunders in ${p[1]} moves`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {worst && worst[1][0] > 0 && <div className="muted small">{tr(`Am anfälligsten bist du hier: ${worst[0]}.`, `You are most vulnerable here: ${worst[0]}.`)}</div>}
        </div>
      )}

      {pr.history.length > 2 && (
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{tr('Puzzle-Wertung', 'Puzzle rating')}</h2>
          <RatingLine values={pr.history} />
        </div>
      )}

      {Object.keys(medals).length > 0 && (
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{tr('Medaillen', 'Medals')}</h2>
          <div className="row">
            {Object.entries(medals).map(([id, m]) => <span key={id} className="row" style={{ gap: 6 }}><Medal level={m} /> {botById(id)?.name}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}
