import en from './translations/en.json';
import vi from './translations/vi.json';
import ja from './translations/ja.json';
import steamEn from './translations/steam/en.json';
import steamVi from './translations/steam/vi.json';
import steamJa from './translations/steam/ja.json';
import googlePlayEn from './translations/google-play/en.json';
import googlePlayVi from './translations/google-play/vi.json';
import googlePlayJa from './translations/google-play/ja.json';
import matchmakingEn from './translations/matchmaking/en.json';
import matchmakingVi from './translations/matchmaking/vi.json';
import matchmakingJa from './translations/matchmaking/ja.json';
export const defaultLocale = 'en';
export const locales = ['en', 'vi', 'ja'] as const;
export type ValidLocale = typeof locales[number];
export const translations = {
    en: { ...en, steam: steamEn, googlePlay: googlePlayEn, matchmaking: matchmakingEn },
    vi: { ...vi, steam: steamVi, googlePlay: googlePlayVi, matchmaking: matchmakingVi },
    ja: { ...ja, steam: steamJa, googlePlay: googlePlayJa, matchmaking: matchmakingJa },
} as const;
export const getTranslation = (locale: ValidLocale) => {
    return translations[locale];
};
