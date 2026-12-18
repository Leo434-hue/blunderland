import { Chess, type Square } from 'chess.js';
import { Engine, winPercent, type EngineLine } from './engine';
import { isBookPosition, loadOpenings } from './openings';

export type Classification =
  | 'book' | 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export const CLS_INFO: Record<Classification, { icon: string; color: string; de: string; en: string }> = {
  brilliant: { icon: '!!', color: '#1baca6', de: 'Brillant', en: 'Brilliant' },
  great: { icon: '!', color: '#5c8bb0', de: 'Starker Zug', en: 'Great move' },
  best: { icon: '★', color: '#81b64c', de: 'Bester Zug', en: 'Best move' },
  excellent: { icon: '👍', color: '#81b64c', de: 'Exzellent', en: 'Excellent' },
  good: { icon: '✓', color: '#77915f', de: 'Gut', en: 'Good' },
  book: { icon: '📖', color: '#a88865', de: 'Theorie', en: 'Book' },
  inaccuracy: { icon: '?!', color: '#f7c631', de: 'Ungenauigkeit', en: 'Inaccuracy' },
  mistake: { icon: '?', color: '#ffa459', de: 'Fehler', en: 'Mistake' },
  blunder: { icon: '??', color: '#fa412d', de: 'Patzer', en: 'Blunder' },
};

export const CLS_ORDER: Classification[] = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder'];

export interface MoveReview {
  san: string;
  uci: string;
  color: 'w' | 'b';
  cls: Classification;
  /** Bewertung nach dem Zug (cp aus Sicht von Weiß) */
  evalAfter: number;
  mateAfter: number | null;
  /** bester Zug in der Stellung davor */
  bestUci: string | null;
  bestSan: string | null;
  accuracy: number;
  winLoss: number;
}

export interface GameReview {
  version: 1;
  moves: MoveReview[];
  /** Bewertung jeder Stellung (Index = Halbzug), cp aus Sicht von Weiß */
  evals: number[];
  accuracy: { w: number; b: number };
  depth: number;
}

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Ist der Zug ein echtes Opfer? Die gezogene Figur steht danach angegriffen und ist
 *  schlechter gedeckt bzw. von einer billigeren Figur angegriffen. */
function isSacrifice(before: Chess, uci: string): boolean {
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const piece = before.get(from);
  if (!piece || piece.type === 'p' || piece.type === 'k') return false;
  const captured = before.get(to);
  const after = new Chess(before.fen());
  try {
    after.move({ from, to, promotion: uci[4] ?? 'q' });
  } catch {
    return false;
  }
  // Angreifer auf das Zielfeld
  const attackers = after.moves({ verbose: true }).filter((m) => m.to === to && m.captured);
  if (!attackers.length) return false;
  const cheapest = Math.min(...attackers.map((m) => VALUE[m.piece]));
  const gain = captured ? VALUE[captured.type] : 0;
  const defended = after.isAttacked(to, piece.color);
  if (!defended) return VALUE[piece.type] > gain;
  return cheapest < VALUE[piece.type] && VALUE[piece.type] - gain >= 2;
}

function moverWp(cp: number, color: 'w' | 'b') {
  const w = winPercent(cp);
  return color === 'w' ? w : 100 - w;
}

export function moveAccuracy(winLoss: number) {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * winLoss) - 3.1669));
}

export async function reviewGame(
  sanMoves: string[],
  startFen: string | undefined,
  onProgress: (done: number, total: number) => void,
  depth = 14,
  shouldStop: () => boolean = () => false,
): Promise<GameReview | null> {
  await loadOpenings();
  const engine = new Engine();
  const chess = new Chess(startFen);
  const fens = [chess.fen()];
  const ucis: string[] = [];
  for (const m of sanMoves) {
    const r = chess.move(m);
    ucis.push(r.from + r.to + (r.promotion ?? ''));
    fens.push(chess.fen());
  }
  const analyses: { lines: EngineLine[]; bestmove: string | null }[] = [];
  try {
    for (let i = 0; i < fens.length; i++) {
      if (shouldStop()) return null;
      const c = new Chess(fens[i]);
      if (c.isGameOver()) {
        const cp = c.isCheckmate() ? (c.turn() === 'w' ? -100000 : 100000) : 0;
        analyses.push({ lines: [{ cp, mate: c.isCheckmate() ? 0 : null, pv: [], depth: 0 }], bestmove: null });
      } else {
        analyses.push(await engine.analyse(fens[i], { depth, movetime: 1500, multipv: 2 }));
      }
      onProgress(i + 1, fens.length);
    }
  } finally {
    engine.terminate();
  }

  const evals = analyses.map((a) => a.lines[0]?.cp ?? 0);
  const moves: MoveReview[] = [];
  let inBook = true;
  for (let i = 0; i < sanMoves.length; i++) {
    const color: 'w' | 'b' = new Chess(fens[i]).turn();
    const before = analyses[i];
    const best = before.lines[0];
    const second = before.lines[1];
    const wpBefore = moverWp(best?.cp ?? 0, color);
    const wpAfter = moverWp(evals[i + 1], color);
    const loss = Math.max(0, wpBefore - wpAfter);
    const uci = ucis[i];
    const isBest = before.bestmove === uci || (best && best.pv[0] === uci);
    let cls: Classification;

    if (inBook && i < 30 && isBookPosition(fens[i + 1])) cls = 'book';
    else {
      inBook = false;
      if (isBest || loss < 1) cls = 'best';
      else if (loss < 2.5) cls = 'excellent';
      else if (loss < 6) cls = 'good';
      else if (loss < 12) cls = 'inaccuracy';
      else if (loss < 22) cls = 'mistake';
      else cls = 'blunder';

      if (cls === 'best' || cls === 'excellent') {
        const pre = new Chess(fens[i]);
        // Brillant: gutes Opfer in einer Stellung, die nicht schon völlig entschieden ist
        if (loss < 2 && wpAfter > 35 && wpBefore < 97 && isSacrifice(pre, uci)) cls = 'brilliant';
        // Starker Zug: der einzige gute Zug (zweitbester deutlich schlechter)
        else if (isBest && second && wpBefore < 95 && moverWp(best.cp, color) - moverWp(second.cp, color) > 18 && wpAfter > 30) {
          const lastWasBlunder = moves.length && moves[moves.length - 1].cls === 'blunder';
          const recapture = sanMoves[i].includes('x') && i > 0 && sanMoves[i - 1].includes('x');
          if (!recapture || !lastWasBlunder) cls = 'great';
        }
      }
    }
    let bestSan: string | null = null;
    if (before.bestmove) {
      try {
        const t = new Chess(fens[i]);
        bestSan = t.move({ from: before.bestmove.slice(0, 2), to: before.bestmove.slice(2, 4), promotion: before.bestmove[4] }).san;
      } catch {
        bestSan = null;
      }
    }
    moves.push({
      san: sanMoves[i],
      uci,
      color,
      cls,
      evalAfter: evals[i + 1],
      mateAfter: analyses[i + 1].lines[0]?.mate ?? null,
      bestUci: before.bestmove,
      bestSan,
      accuracy: cls === 'book' ? 100 : moveAccuracy(loss),
      winLoss: loss,
    });
  }
  const acc = (c: 'w' | 'b') => {
    const a = moves.filter((m) => m.color === c).map((m) => m.accuracy);
    if (!a.length) return 100;
    // Mischung aus Durchschnitt und harmonischem Mittel: einzelne Patzer zählen stärker
    const mean = a.reduce((s, x) => s + x, 0) / a.length;
    const harm = a.length / a.reduce((s, x) => s + 1 / Math.max(x, 5), 0);
    return Math.round(((mean + harm) / 2) * 10) / 10;
  };
  return { version: 1, moves, evals, accuracy: { w: acc('w'), b: acc('b') }, depth };
}
