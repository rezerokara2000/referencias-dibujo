import es from './es.json';
import en from './en.json';

export const languages = { es, en };
export type Lang = keyof typeof languages;
export const categories = ['character', 'clothing', 'pose', 'background'] as const;
export const useT = (lang: Lang) => languages[lang];
export const langPaths = () => Object.keys(languages).map((lang) => ({ params: { lang } }));
