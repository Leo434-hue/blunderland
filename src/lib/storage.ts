// Alles wird lokal im Browser gespeichert (localStorage). Ab Version 2 kommt ein Server dazu.

function get<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem('blunderland.' + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function set<T>(key: string, value: T) {
  localStorage.setItem('blunderland.' + key, JSON.stringify(value));
}

export type Result = '1-0' | '0-1' | '1/2-1/2';

export interface SavedGame {
  id: string;
  date: string;
  white: string;
  black: string;
  botId?: string;
  playerColor: 'w' | 'b';
  result: Result;
  termination: string;
  startFen?: string;
  moves: string[]; // SAN
  opening?: string;
  timeControl?: string;
  review?: unknown; // gespeicherte Analyse (siehe review.ts)
}

export const games = {
  list: () => get<SavedGame[]>('games', []),
  get: (id: string) => get<SavedGame[]>('games', []).find((g) => g.id === id),
  save(g: SavedGame) {
    const all = get<SavedGame[]>('games', []).filter((x) => x.id !== g.id);
    all.unshift(g);
    set('games', all.slice(0, 200));
  },
  remove(id: string) {
    set('games', get<SavedGame[]>('games', []).filter((x) => x.id !== id));
  },
};

export const progress = {
  get: <T>(key: string, fallback: T) => get<T>('progress.' + key, fallback),
  set: <T>(key: string, value: T) => set('progress.' + key, value),
};

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
