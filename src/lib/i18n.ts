import { useSettings, type Lang } from './settings';

export type Text = { de: string; en: string };

/** Übersetzung direkt im Code: tr('Hallo', 'Hello') */
export function useT() {
  const { settings } = useSettings();
  const lang = settings.lang;
  const tr = (de: string, en: string) => (lang === 'en' ? en : de);
  return { tr, lang, txt: (t: Text) => t[lang] };
}

export function pick(t: Text, lang: Lang) {
  return t[lang];
}
