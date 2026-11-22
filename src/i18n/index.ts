import tr, { type I18nKey } from './tr';
import en from './en';

export type Lang = 'tr' | 'en';
export type { I18nKey };

export const dictionaries: Record<Lang, Record<I18nKey, string>> = { tr, en };

export function resolveLang(): Lang {
  const q = new URLSearchParams(window.location.search).get('lang');
  if (q === 'tr' || q === 'en') return q;
  const stored = localStorage.getItem('ece-lang');
  if (stored === 'tr' || stored === 'en') return stored;
  return 'tr';
}

export function formatArea(valueTr: string, lang: Lang): string {
  return lang === 'en' ? valueTr.replace(',', '.') : valueTr;
}
