import { Chess } from 'chess.js';
import type { Bot } from '../data/bots';
import { Engine, winPercent, type EngineLine } from './engine';
import { isBookPosition } from './openings';

export interface BotChoice {
  uci: string;
  kind: 'normal' | 'blunder' | 'sharp';
  /** Bewertung der Stellung VOR dem Bot-Zug (cp aus Sicht von Weiß) */
  evalBefore: number | null;
  /** erwartete Bewertung nach dem gewählten Zug (cp aus Sicht von Weiß) */
  evalAfter: number | null;
}

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function moverWp(cp: number, white: boolean) {
  const w = winPercent(cp);
  return white ? w : 100 - w;
}

/** Wählt einen Zug passend zur Persönlichkeit des Bots. */
export async function chooseBotMove(engine: Engine, fen: string, bot: Bot): Promise<BotChoice | null> {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (!legal.length) return null;
  const white = chess.turn() === 'w';

  // Moment der Inspiration: tiefer rechnen und den besten Zug spielen
  if (Math.random() < bot.sharpChance) {
    const r = await engine.analyse(fen, { depth: bot.sharpDepth, multipv: 1 });
    if (r.bestmove) return { uci: r.bestmove, kind: 'sharp', evalBefore: r.lines[0]?.cp ?? null, evalAfter: r.lines[0]?.cp ?? null };
  }

  const r = await engine.analyse(fen, { depth: bot.depth, multipv: Math.min(bot.multipv, legal.length) });
  const lines = r.lines.filter((l): l is EngineLine => !!l && l.pv.length > 0);
  if (!lines.length) {
    const m = legal[Math.floor(Math.random() * legal.length)];
    return { uci: m.from + m.to + (m.promotion ?? ''), kind: 'normal', evalBefore: null, evalAfter: null };
  }
  const evalBefore = lines[0].cp;

  // Patzer: ein Zug, den die Engine nicht unter den besten zwei sieht
  if (Math.random() < bot.blunder && legal.length > 3) {
    const top = new Set(lines.slice(0, 2).map((l) => l.pv[0]));
    const pool = legal.filter((m) => !top.has(m.from + m.to + (m.promotion ?? '')));
    // keine Matt-in-1-Chance verschenken ist bei echten Anfängern unrealistisch – also wirklich zufällig
    const m = pool[Math.floor(Math.random() * pool.length)];
    const known = lines.find((l) => l.pv[0] === m.from + m.to + (m.promotion ?? ''));
    return { uci: m.from + m.to + (m.promotion ?? ''), kind: 'blunder', evalBefore, evalAfter: known?.cp ?? null };
  }

  const best = moverWp(lines[0].cp, white);
  const scored = lines.map((l) => {
    const uci = l.pv[0];
    const mv = legal.find((m) => m.from + m.to + (m.promotion ?? '') === uci);
    let bonus = 0;
    if (mv) {
      if (mv.captured) bonus += bot.aggression * (2 + VALUE[mv.captured]);
      if (mv.san.includes('+')) bonus += bot.aggression * 3;
      if (mv.piece === 'p') bonus += bot.pawnLove ?? 0;
      // In der Eröffnung spielen Bots gern bekannte Theoriezüge (wirkt menschlicher)
      if (chess.moveNumber() <= 10) {
        const t = new Chess(fen);
        t.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
        if (isBookPosition(t.fen())) bonus += 6;
      }
    }
    const loss = best - moverWp(l.cp, white);
    return { l, s: -(Math.max(0, loss) - bonus) / Math.max(0.1, bot.temperature) };
  });
  const maxS = Math.max(...scored.map((x) => x.s));
  const weights = scored.map((x) => Math.exp(x.s - maxS));
  let rnd = Math.random() * weights.reduce((a, b) => a + b, 0);
  let pick = scored[0];
  for (let i = 0; i < scored.length; i++) {
    rnd -= weights[i];
    if (rnd <= 0) {
      pick = scored[i];
      break;
    }
  }
  return { uci: pick.l.pv[0], kind: 'normal', evalBefore, evalAfter: pick.l.cp };
}

export function uciToMove(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined };
}
