<script lang="ts">
  import { counterBlock, encryptCtr, hasWebCrypto, randomBytes } from '../lib/crypto/ctr';
  import { toBytes } from '../lib/crypto/crib';
  import { i18n } from '../lib/i18n/store.svelte';
  import { prefersReducedMotion } from '../lib/motion';
  import { theme } from '../lib/theme.svelte';
  import { drawTint } from '../lib/tint';

  const DRIFT = 5200; // ms, one unprompted pass of the light, then it rests
  const letter = $derived(i18n.t.hero.letter.repeat(6));

  let bits = $state.raw<Uint8Array | null>(null);
  let section: HTMLElement;
  let canvas: HTMLCanvasElement;
  let lens: HTMLDivElement;
  let sheet: HTMLDivElement;

  $effect(() => {
    const plain = toBytes(letter);
    let stale = false;
    const ciphertext = hasWebCrypto()
      ? encryptCtr(randomBytes(16), counterBlock(randomBytes(12)), plain)
      : Promise.resolve(randomBytes(plain.length));
    void ciphertext.then((bytes) => {
      if (!stale) bits = bytes;
    });
    return () => {
      stale = true;
    };
  });

  $effect(() => {
    if (!bits) return;
    const pattern = bits;
    const colors = theme.current;
    drawTint(canvas, pattern, colors);
    const observer = new ResizeObserver(() => drawTint(canvas, pattern, colors));
    observer.observe(canvas);
    return () => observer.disconnect();
  });

  /**
   * The light is a round window that moves over the letter while the letter
   * moves the opposite way inside it. Only transforms change, so the GPU can
   * do the work and the text is never repainted.
   */
  $effect(() => {
    let width = 0;
    let height = 0;
    let x = 0;
    let y = 0;
    let target = { x: 0, y: 0 };
    let touched = false;
    let driftTime = 0;
    let last = 0;
    let frame = 0;
    let visible = false;

    const drift = (progress: number) => {
      const swing = Math.sin(progress * Math.PI * 2);
      return width > 768
        ? { x: width * (0.74 + 0.1 * swing), y: height * (0.38 + 0.14 * Math.sin(progress * Math.PI * 4)) }
        : { x: width * (0.52 + 0.2 * swing), y: 118 + 22 * Math.sin(progress * Math.PI * 4) };
    };
    const place = () => {
      lens.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      sheet.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    };
    const tick = (now: number) => {
      const elapsed = last ? Math.min(50, now - last) : 16;
      last = now;
      if (!touched) {
        driftTime = Math.min(DRIFT, driftTime + elapsed);
        target = drift(driftTime / DRIFT);
      }
      const ease = 1 - Math.exp(-elapsed / 90);
      x += (target.x - x) * ease;
      y += (target.y - y) * ease;
      place();
      const resting = Math.hypot(target.x - x, target.y - y) < 0.3 && (touched || driftTime >= DRIFT);
      frame = 0;
      if (visible && !resting) wake();
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const follow = (event: PointerEvent) => {
      const box = section.getBoundingClientRect();
      target = { x: event.clientX - box.left, y: event.clientY - box.top };
      touched = true;
      if (prefersReducedMotion()) {
        ({ x, y } = target);
        place();
      } else wake();
    };

    const size = new ResizeObserver(() => {
      width = section.clientWidth;
      height = section.clientHeight;
      sheet.style.width = `${width}px`;
      sheet.style.height = `${height}px`;
      if (!touched) {
        ({ x, y } = target = drift(driftTime / DRIFT));
        place();
      }
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !prefersReducedMotion()) wake();
    });
    size.observe(section);
    seen.observe(section);
    section.addEventListener('pointermove', follow, { passive: true });
    section.addEventListener('pointerdown', follow, { passive: true });
    return () => {
      size.disconnect();
      seen.disconnect();
      cancelAnimationFrame(frame);
      section.removeEventListener('pointermove', follow);
      section.removeEventListener('pointerdown', follow);
    };
  });
</script>

<section bind:this={section}>
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  <div class="unsealed letter" aria-hidden="true"><p>{letter}</p></div>
  <div class="lens" bind:this={lens} aria-hidden="true">
    <div class="sheet letter" bind:this={sheet}><p>{letter}</p></div>
  </div>

  <div class="window">
    <h1>
      {#each i18n.t.hero.title as line (line)}<span>{line}</span>{' '}{/each}
    </h1>
    <p>{i18n.t.hero.lead}</p>
    <ul>
      {#each ['#intro', '#ecb', '#nonce', '#forge', '#challenge'] as href, i (href)}
        <li><a {href}>{i18n.t.hero.links[i]}</a></li>
      {/each}
    </ul>
  </div>
</section>
<p class="caption">{i18n.t.hero.caption}</p>

<style>
  section {
    position: relative;
    display: flex;
    align-items: flex-end;
    min-height: min(40rem, 82svh);
    padding: 3rem var(--gutter);
    overflow: clip;
    background: var(--pale);
    touch-action: pan-y;
  }
  canvas,
  .unsealed {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .letter {
    background: var(--sheet);
    pointer-events: none;
    user-select: none;
  }
  .letter p {
    margin: 0;
    padding: 1.5rem 1.25rem;
    color: var(--leak);
    font-size: 1.625rem;
    font-weight: 600;
    line-height: 1.5;
  }
  .lens {
    --radius: 13rem;
    position: absolute;
    top: calc(var(--radius) * -1);
    left: calc(var(--radius) * -1);
    width: calc(var(--radius) * 2);
    height: calc(var(--radius) * 2);
    overflow: hidden;
    mask-image: radial-gradient(closest-side, #000 55%, transparent);
    pointer-events: none;
    will-change: transform;
  }
  .sheet {
    position: absolute;
    top: var(--radius);
    left: var(--radius);
    will-change: transform;
  }
  .unsealed {
    opacity: 0;
  }
  /* Scrolling away holds the whole envelope up to the light. */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      section {
        view-timeline: --envelope;
      }
      .unsealed {
        animation: unseal linear both;
        animation-timeline: --envelope;
        animation-range: exit 0% exit 65%;
      }
    }
  }
  @keyframes unseal {
    to {
      opacity: 1;
    }
  }
  .window {
    position: relative;
    max-width: 35rem;
    padding: 2rem 2.25rem 1.75rem;
    border-radius: 22px;
    background: var(--paper);
    box-shadow: inset 0 2px 5px rgb(23 32 58 / 0.35);
  }
  h1 {
    margin: 0 0 1rem;
    font-size: clamp(2.5rem, 7.2vw, 4.25rem);
    font-weight: 800;
    line-height: 0.98;
    letter-spacing: -0.045em;
  }
  h1 span {
    display: block;
  }
  .window p {
    margin: 0 0 1rem;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: inline-block;
    padding: 0.4rem 0;
    color: var(--accent);
    font-weight: 600;
    text-underline-offset: 4px;
  }
  a:hover {
    text-decoration-thickness: 3px;
  }
  .caption {
    margin: 0.75rem var(--gutter) 0;
    color: var(--muted);
    font-size: 0.9375rem;
  }
  @media (max-width: 48rem) {
    section {
      padding: 15rem 1rem 1rem;
    }
    .lens {
      --radius: 8.5rem;
    }
    .letter p {
      font-size: 1.3125rem;
    }
    .window {
      padding: 1.5rem;
    }
  }
</style>
