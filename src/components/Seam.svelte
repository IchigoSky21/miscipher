<script lang="ts">
  import { drawTint } from '../lib/tint';
  import { theme } from '../lib/theme.svelte';
  import { randomBytes } from '../lib/crypto/ctr';

  let canvas: HTMLCanvasElement;

  const bits = randomBytes(64);

  $effect(() => {
    const colors = theme.current;
    drawTint(canvas, bits, colors);
    const observer = new ResizeObserver(() => drawTint(canvas, bits, colors));
    observer.observe(canvas);
    return () => observer.disconnect();
  });
</script>

<!-- The mouth of the envelope. The section heading slides out from behind it. -->
<div aria-hidden="true"><canvas bind:this={canvas}></canvas></div>

<style>
  div {
    position: relative;
    z-index: 2;
    height: var(--seam);
    margin-inline: calc(var(--gutter) * -1);
    background: var(--pale);
    box-shadow: 0 3px 6px rgb(23 32 58 / 0.28);
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
