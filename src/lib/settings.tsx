import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'de' | 'en';
export type BoardTheme = 'green' | 'brown' | 'blue' | 'gray' | 'purple';

export interface Settings {
  lang: Lang;
  dark: boolean;
  board: BoardTheme;
  pieces: 'cburnett' | 'merida';
  sound: boolean;
  animations: boolean;
  legalMoves: boolean;
}

export const BOARD_THEMES: Record<BoardTheme, [string, string]> = {
  green: ['#ebecd0', '#779556'],
  brown: ['#f0d9b5', '#b58863'],
  blue: ['#dee3e6', '#8ca2ad'],
  gray: ['#e0e0e0', '#9a9a9a'],
  purple: ['#e8e0f0', '#9479b0'],
};

const KEY = 'blunderland.settings';

const defaults: Settings = {
  lang: navigator.language?.startsWith('en') ? 'en' : 'de',
  dark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  board: 'green',
  pieces: 'cburnett',
  sound: true,
  animations: true,
  legalMoves: true,
};

function load(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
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
    const [l, d] = BOARD_THEMES[settings.board];
    document.documentElement.style.setProperty('--sq-light', l);
    document.documentElement.style.setProperty('--sq-dark', d);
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
