import { SAMPLE, WORDS } from './bn';

export type Lang = 'en' | 'bn';
let lang: Lang = 'en';
export const setWords = (l: Lang) => { lang = l; };

const words = new Map(Object.entries(WORDS)), sample = new Map(Object.entries(SAMPLE)), back = new Map(Object.entries(SAMPLE).map(([en, bn]) => [bn, en]));

/** Numbers in the digits of the chosen language. */
export const digits = (v: string | number) => lang === 'bn' ? String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]) : String(v);
/** Turns Bangla digits into 0 to 9, so both keyboards work in every number box. */
export const latin = (s: string) => s.replace(/[০-৯]/g, d => String(d.charCodeAt(0) - 0x9e6));

/** The app's own words. English is the key. Two stars mark bold text, see `Rich`. */
export function tr(en: string, vars?: Record<string, string | number>) {
  const s = lang === 'bn' ? words.get(en) ?? en : en;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => typeof vars[k] === 'number' ? digits(vars[k]) : vars[k]) : s;
}
/** Names and messages. Sample ones exist in both languages. What people write themselves stays as they wrote it. */
export const own = (s: string) => (lang === 'bn' ? sample : back).get(s) ?? s;
export const isBangla = () => lang === 'bn';
