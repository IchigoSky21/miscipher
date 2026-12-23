<script lang="ts">
  import { i18n } from '../lib/i18n/store.svelte';

  let opening: HTMLDivElement;
  let visible = $state(false);

  // Watching the first screenful is cheaper than listening to every scroll event.
  $effect(() => {
    const observer = new IntersectionObserver(([entry]) => (visible = !entry.isIntersecting));
    observer.observe(opening);
    return () => observer.disconnect();
  });

  function toTop() {
    window.scrollTo({ top: 0 }); // smooth unless reduced motion is on, see app.css
    document.querySelector<HTMLElement>('header a')?.focus({ preventScroll: true });
  }
</script>

<div class="opening" bind:this={opening} aria-hidden="true"></div>
<button type="button" class={{ visible }} aria-label={i18n.t.toTop} title={i18n.t.toTop} onclick={toTop}>
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle class="progress" cx="24" cy="24" r="21.5" pathLength="100" />
    <path d="M24 32V17M17 23.5l7-7 7 7" />
  </svg>
</button>

<style>
  .opening {
    position: absolute;
    top: 0;
    left: 0;
    width: 1px;
    height: 90svh;
    pointer-events: none;
  }
  button {
    position: fixed;
    z-index: 4;
    right: max(1rem, env(safe-area-inset-right));
    bottom: max(1rem, env(safe-area-inset-bottom));
    width: 3rem;
    height: 3rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--fill);
    box-shadow: 0 2px 8px rgb(23 32 58 / 0.35);
    cursor: pointer;
    visibility: hidden;
    opacity: 0;
    transform: translateY(1rem);
    transition:
      transform 0.25s,
      opacity 0.25s,
      visibility 0.25s;
  }
  button.visible {
    visibility: visible;
    opacity: 1;
    transform: none;
  }
  button.visible:active {
    transform: scale(0.92);
  }
  svg {
    display: block;
    fill: none;
    stroke: #fff;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* The ring fills up as the page is read. Hidden where scroll timelines are missing. */
  .progress {
    display: none;
  }
  @supports (animation-timeline: scroll()) {
    .progress {
      display: block;
      stroke-linecap: butt;
      stroke-dasharray: 100;
      transform: rotate(-90deg);
      transform-origin: center;
      animation: fill-ring linear both;
      animation-timeline: scroll(root);
    }
  }
  @keyframes fill-ring {
    from {
      stroke-dashoffset: 100;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
</style>
