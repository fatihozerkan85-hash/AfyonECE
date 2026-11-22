import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { dictionaries, formatArea, resolveLang, type I18nKey, type Lang } from './index';

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: I18nKey) => string;
  th: (key: I18nKey) => { __html: string };
  area: (trValue: string) => string;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    typeof window !== 'undefined' ? resolveLang() : 'tr',
  );

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('ece-lang', l);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', l);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const t = useCallback(
    (key: I18nKey) => {
      const v = dictionaries[lang][key];
      if (v == null) throw new Error(`Missing i18n key: ${key} (${lang})`);
      return v;
    },
    [lang],
  );

  const th = useCallback((key: I18nKey) => ({ __html: t(key) }), [t]);

  const area = useCallback((trValue: string) => formatArea(trValue, lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = dictionaries[lang]['meta.title'];
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', dictionaries[lang]['meta.desc']);
    let og = document.querySelector('meta[property="og:locale"]');
    if (!og) {
      og = document.createElement('meta');
      og.setAttribute('property', 'og:locale');
      document.head.appendChild(og);
    }
    og.setAttribute('content', dictionaries[lang]['meta.ogLocale']);
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t, th, area }),
    [lang, setLang, t, th, area],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang outside provider');
  return ctx;
}
