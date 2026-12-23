import { flushSync } from 'svelte';
import { prefersReducedMotion } from './motion';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'miscipher:theme';
const BROWSER_BAR: Record<Theme, string> = { light: '#fbfcfe', dark: '#131a2e' };
const root = document.documentElement;

function savedTheme(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

class ThemeStore {
  // public/theme.js has already picked the theme by the time this runs.
  current = $state<Theme>(root.dataset.theme === 'dark' ? 'dark' : 'light');
  #transition: ViewTransition | null = null;

  constructor() {
    this.#paintBrowserBar();
    // Follow the system until the visitor makes a choice of their own.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
      if (!savedTheme()) this.#apply(event.matches ? 'dark' : 'light');
    });
  }

  #paintBrowserBar() {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR[this.current]);
  }

  #apply(theme: Theme) {
    root.dataset.theme = theme;
    // Canvases redraw in effects. Flushing puts them in the same frame as the CSS.
    flushSync(() => (this.current = theme));
    this.#paintBrowserBar();
  }

  /** Switches theme and lets the new one spread out from `source`. */
  toggle(source: Element) {
    const next: Theme = this.current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice simply will not survive a reload.
    }

    if (!document.startViewTransition || prefersReducedMotion()) {
      this.#apply(next);
      return;
    }

    const box = source.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    this.#transition?.skipTransition();
    root.classList.add('switching-theme');
    const transition = document.startViewTransition(() => this.#apply(next));
    this.#transition = transition;
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
          { duration: 620, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {
        // Skipped, for example by a second tap. The theme itself is already applied.
      });
    transition.finished.finally(() => {
      if (this.#transition !== transition) return;
      this.#transition = null;
      root.classList.remove('switching-theme');
    });
  }
}

export const theme = new ThemeStore();
