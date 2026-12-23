import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'de' | 'en';
export type BoardTheme = 'green' | 'brown' | 'blue' | 'gray' | 'walnut' | 'maple' | 'oak' | 'marble' | 'olive';
export type PieceSet = 'fresca' | 'cburnett' | 'merida' | 'maestro' | 'staunty' | 'gioco' | 'california' | 'chessnut';

export interface Settings {
  lang: Lang;
  dark: boolean;
  board: BoardTheme;
  pieces: PieceSet;
  sound: boolean;
  animations: boolean;
  legalMoves: boolean;
}

export interface BoardThemeDef {
  name: [string, string]; // de, en
  light: string; // helle Felder (bei Bildern: Farbe für Koordinaten)
  dark: string;
  image?: string; // ganzes Brett als Bild (aus Lichess, AGPLv3+)
}

export const BOARD_THEMES: Record<BoardTheme, BoardThemeDef> = {
  green: { name: ['Grün', 'Green'], light: '#eeeed2', dark: '#769656' },
  brown: { name: ['Braun', 'Brown'], light: '#f0d9b5', dark: '#b58863' },
  blue: { name: ['Blau', 'Blue'], light: '#dee3e6', dark: '#8ca2ad' },
  gray: { name: ['Grau', 'Grey'], light: '#e3e1dc', dark: '#a09b92' },
  walnut: { name: ['Walnuss', 'Walnut'], light: '#e4c38f', dark: '#9a6a3c', image: 'boards/wood4.jpg' },
  maple: { name: ['Ahorn', 'Maple'], light: '#f2d3a6', dark: '#c27c48', image: 'boards/maple.jpg' },
  oak: { name: ['Eiche', 'Oak'], light: '#f5c37a', dark: '#b8732f', image: 'boards/wood.jpg' },
  marble: { name: ['Marmor', 'Marble'], light: '#ece9e2', dark: '#8597a8', image: 'boards/blue-marble.jpg' },
  olive: { name: ['Oliv', 'Olive'], light: '#b8b19f', dark: '#7a755e', image: 'boards/olive.jpg' },
};

export const PIECE_SETS: { id: PieceSet; name: string }[] = [
  { id: 'fresca', name: 'Fresca' },
  { id: 'cburnett', name: 'Classic' },
  { id: 'maestro', name: 'Maestro' },
  { id: 'staunty', name: 'Staunty' },
  { id: 'merida', name: 'Merida' },
  { id: 'gioco', name: 'Gioco' },
  { id: 'california', name: 'California' },
  { id: 'chessnut', name: 'Chessnut' },
];

const KEY = 'blunderland.settings';

const defaults: Settings = {
  lang: navigator.language?.startsWith('en') ? 'en' : 'de',
  dark: true,
  board: 'green',
  pieces: 'fresca',
  sound: true,
  animations: true,
  legalMoves: true,
};

function load(): Settings {
  try {
    const s: Settings = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    if (!BOARD_THEMES[s.board]) s.board = 'green';
    if (!PIECE_SETS.some((p) => p.id === s.pieces)) s.pieces = 'fresca';
    return s;
  } catch {
    return defaults;
  }
}

interface Ctx {
  settings: Settings;
  update: (s: Partial<Settings>) => void;
}

const SettingsContext = createContext<Ctx>({ settings: defaults, update: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
    document.documentElement.dataset.theme = settings.dark ? 'dark' : 'light';
    document.documentElement.lang = settings.lang;
    const t = BOARD_THEMES[settings.board];
    const st = document.documentElement.style;
    st.setProperty('--sq-light', t.light);
    st.setProperty('--sq-dark', t.dark);
    st.setProperty('--board-img', t.image ? `url("${new URL(t.image, document.baseURI).href}")` : 'none');
    document.documentElement.dataset.boardImg = t.image ? '1' : '0';
  }, [settings]);
  return (
    <SettingsContext.Provider value={{ settings, update: (s) => setSettings((o) => ({ ...o, ...s })) }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
