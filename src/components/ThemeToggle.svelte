<script lang="ts">
  import { i18n } from '../lib/i18n/store.svelte';
  import { theme } from '../lib/theme.svelte';

  const dark = $derived(theme.current === 'dark');
</script>

<button
  type="button"
  role="switch"
  aria-checked={dark}
  aria-label={i18n.t.darkMode}
  title={i18n.t.darkMode}
  class={{ dark }}
  onclick={(event) => theme.toggle(event.currentTarget)}
>
  <span class="track">
    <svg class="knob" viewBox="0 0 24 24" aria-hidden="true">
      <mask id="moon">
        <rect width="24" height="24" fill="#fff" />
        <circle class="bite" cx="12" cy="12" r="6" fill="#000" />
      </mask>
      <circle class="disc" cx="12" cy="12" r="5" mask="url(#moon)" />
      <path class="rays" d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </svg>
  </span>
</button>

<style>
  button {
    display: grid;
    place-items: center;
    min-width: 3.75rem;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .track {
    width: 3.5rem;
    height: 1.875rem;
    padding: 3px;
    border-radius: 1rem;
    background: var(--pale);
    box-shadow: inset 0 0 0 1.5px var(--line);
  }
  .knob {
    display: block;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 50%;
    background: var(--fill);
  }
  .disc {
    fill: #fff;
    transform-origin: center;
  }
  .bite {
    transform: translate(12px, -12px);
  }
  .rays {
    stroke: #fff;
    stroke-width: 2;
    stroke-linecap: round;
    transform-origin: center;
  }
  .dark .knob {
    transform: translateX(1.625rem);
  }
  .dark .disc {
    transform: scale(1.5);
  }
  .dark .bite {
    transform: translate(4px, -3px);
  }
  .dark .rays {
    transform: scale(0) rotate(90deg);
  }
  /* These keep moving while the rest of the page is frozen for the theme change. */
  @media (prefers-reduced-motion: no-preference) {
    .knob,
    .disc,
    .bite,
    .rays {
      transition: transform 0.45s cubic-bezier(0.4, 0, 0.2, 1) !important;
    }
  }
</style>
