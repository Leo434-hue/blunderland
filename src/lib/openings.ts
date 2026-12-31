import { Chess } from 'chess.js';

// Eröffnungsnamen aus der freien Lichess-Liste (CC0)
let data: Record<string, [string, string]> | null = null;
let loading: Promise<void> | null = null;

export function loadOpenings(): Promise<void> {
  loading ??= fetch(new URL('data/openings.json', document.baseURI))
    .then((r) => r.json())
    .then((d) => {
      data = d;
    })
    .catch(() => {});
  return loading;
}

export function openingKey(fen: string) {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function lookupOpening(fen: string): { eco: string; name: string } | null {
  const v = data?.[openingKey(fen)];
  return v ? { eco: v[0], name: v[1] } : null;
}

export function isBookPosition(fen: string) {
  return !!data?.[openingKey(fen)];
}

/** Name der Eröffnung: die letzte bekannte Stellung in der Zugfolge zählt. */
export function openingForFens(fens: string[]): { eco: string; name: string } | null {
  let found = null;
  for (const f of fens) found = lookupOpening(f) ?? found;
  return found;
}

/** Züge, die in eine benannte Eröffnungsstellung führen */
export function bookMoves(fen: string): { san: string; from: string; to: string; name: string }[] {
  const c = new Chess(fen);
  if (!data || c.moveNumber() > 16) return [];
  const out = [];
  for (const m of c.moves({ verbose: true })) {
    const hit = lookupOpening(m.after);
    if (hit) out.push({ san: m.san, from: m.from, to: m.to, name: hit.name });
  }
  return out;
}
