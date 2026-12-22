<script lang="ts">
  import { counterBlock, encryptCtr, hasWebCrypto, randomBytes } from '../lib/crypto/ctr';
  import { toBytes } from '../lib/crypto/crib';
  import { i18n } from '../lib/i18n/store.svelte';

  const TILE = 26;
  let canvas: HTMLCanvasElement;
  let light: HTMLDivElement;
  const letter = $derived(i18n.t.hero.letter.repeat(6));

  /** One bit of ciphertext decides how each tile is turned. */
  function drawTint(bits: Uint8Array) {
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const c = canvas.getContext('2d')!;
    c.scale(ratio, ratio);
    c.strokeStyle = '#2f4b8f';
    c.lineWidth = 3;
    const columns = Math.ceil(width / TILE);
    const rows = Math.ceil(height / TILE);
    c.beginPath();
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const index = (row * columns + column) % (bits.length * 8);
        const flipped = (bits[index >> 3] >> (index & 7)) & 1;
        const x = column * TILE;
        const y = row * TILE;
        const corners = flipped
          ? [[x + TILE, y, 0.5], [x, y + TILE, 1.5]]
          : [[x, y, 0], [x + TILE, y + TILE, 1]];
        for (const [cx, cy, start] of corners) {
          for (const radius of [TILE * 0.3, TILE * 0.5, TILE * 0.7]) {
            c.moveTo(cx + radius * Math.cos(start * Math.PI), cy + radius * Math.sin(start * Math.PI));
            c.arc(cx, cy, radius, start * Math.PI, (start + 0.5) * Math.PI);
          }
        }
      }
    }
    c.stroke();
  }

  $effect(() => {
    const plain = toBytes(letter);
    let stale = false;
    let bits: Uint8Array | null = null;
    const observer = new ResizeObserver(() => bits && drawTint(bits));
    const ciphertext = hasWebCrypto()
      ? encryptCtr(randomBytes(16), counterBlock(randomBytes(12)), plain)
      : Promise.resolve(randomBytes(plain.length));
    void ciphertext.then((bytes) => {
      if (stale) return;
      bits = bytes;
      observer.observe(canvas);
    });
    return () => {
      stale = true;
      observer.disconnect();
    };
  });

  function moveLight(event: PointerEvent) {
    const box = light.getBoundingClientRect();
    light.style.setProperty('--x', `${event.clientX - box.left}px`);
    light.style.setProperty('--y', `${event.clientY - box.top}px`);
  }
</script>

<!-- Decorative light only. Everything meaningful sits in the window below. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<section onpointermove={moveLight} onpointerdown={moveLight}>
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  <div class="light" bind:this={light} aria-hidden="true"><p>{letter}</p></div>

  <div class="window">
    <h1>
      {#each i18n.t.hero.title as line (line)}<span>{line}</span>{' '}{/each}
    </h1>
    <p>{i18n.t.hero.lead}</p>
    <ul>
      <li><a href="#ecb">{i18n.t.hero.links[0]}</a></li>
      <li><a href="#nonce">{i18n.t.hero.links[1]}</a></li>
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
    overflow: hidden;
    background: var(--pale);
    touch-action: pan-y;
  }
  canvas,
  .light {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .light {
    --x: 76%;
    --y: 38%;
    background: rgb(251 252 254 / 0.9);
    mask-image: radial-gradient(circle 13rem at var(--x) var(--y), #000 55%, transparent);
    pointer-events: none;
    user-select: none;
  }
  .light p {
    margin: 0;
    padding: 1.5rem 1.25rem;
    color: var(--leak);
    font-size: 1.625rem;
    font-weight: 600;
    line-height: 1.5;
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
    color: var(--tint);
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
    .light {
      --x: 55%;
      --y: 7.5rem;
      mask-image: radial-gradient(circle 8.5rem at var(--x) var(--y), #000 60%, transparent);
    }
    .light p {
      font-size: 1.3125rem;
    }
    .window {
      padding: 1.5rem;
    }
  }
</style>
