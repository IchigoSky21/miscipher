import { en } from './en';
import { id, type Dict } from './id';

export type Lang = 'id' | 'en';

export const dictionaries: Record<Lang, Dict> = { id, en };
const STORAGE_KEY = 'miscipher:lang';

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Storage can be blocked. Fall through to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en';
}

class I18n {
  lang = $state<Lang>(detect());

  get t(): Dict {
    return dictionaries[this.lang];
  }

  set(lang: Lang) {
    this.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // The choice simply will not survive a reload.
    }
  }

  number(value: number): string {
    return value.toLocaleString(this.t.locale);
  }
}

export const i18n = new I18n();
