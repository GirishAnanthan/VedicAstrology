import React, { createContext, useContext, useMemo } from 'react';
import type { DignityType, PlanetId, VargaId } from '../engine/types';
import type { LangCode } from './translations';
import {
  localizeDignity,
  localizeHouseTheme,
  localizeNakshatraName,
  localizePlanetAbbr,
  localizePlanetName,
  localizeSignName,
  localizeTerm,
  localizeVara,
  localizeVerdict,
  VARGA_NAMES_I18N,
  type TermKey,
} from './astroDictionaries';

export interface LanguageContextValue {
  lang: LangCode;
  tTerm: (key: TermKey) => string;
  tSign: (signIndexOrName: number | string) => string;
  tPlanet: (planet: PlanetId) => string;
  tPlanetAbbr: (planet: PlanetId) => string;
  tNakshatra: (idxOrName: number | string) => string;
  tDignity: (dignity: DignityType) => string;
  tHouse: (house: number) => string;
  tVerdict: (text: string) => string;
  tVara: (vara: string) => string;
  tVarga: (vargaId: VargaId, fallback: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{
  lang: LangCode;
  children: React.ReactNode;
}> = ({ lang, children }) => {
  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      tTerm: (key) => localizeTerm(key, lang),
      tSign: (s) => localizeSignName(s, lang),
      tPlanet: (p) => localizePlanetName(p, lang),
      tPlanetAbbr: (p) => localizePlanetAbbr(p, lang),
      tNakshatra: (n) => localizeNakshatraName(n, lang),
      tDignity: (d) => localizeDignity(d, lang),
      tHouse: (h) => localizeHouseTheme(h, lang),
      tVerdict: (txt) => localizeVerdict(txt, lang),
      tVara: (v) => localizeVara(v, lang),
      tVarga: (id, fallback) => VARGA_NAMES_I18N[lang]?.[id] ?? fallback,
    }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLang(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  // Safe English fallback if rendered outside provider (e.g., isolated component test)
  return {
    lang: 'en',
    tTerm: (key) => localizeTerm(key, 'en'),
    tSign: (s) => localizeSignName(s, 'en'),
    tPlanet: (p) => localizePlanetName(p, 'en'),
    tPlanetAbbr: (p) => localizePlanetAbbr(p, 'en'),
    tNakshatra: (n) => localizeNakshatraName(n, 'en'),
    tDignity: (d) => localizeDignity(d, 'en'),
    tHouse: (h) => localizeHouseTheme(h, 'en'),
    tVerdict: (txt) => localizeVerdict(txt, 'en'),
    tVara: (v) => localizeVara(v, 'en'),
    tVarga: (id, fallback) => VARGA_NAMES_I18N.en?.[id] ?? fallback,
  };
}
