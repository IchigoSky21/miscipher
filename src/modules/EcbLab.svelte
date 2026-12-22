<script lang="ts">
  import CodeSample from '../components/CodeSample.svelte';
  import ModeToggle, { type Mode } from '../components/ModeToggle.svelte';
  import { BLOCK_SIZE, encryptEcb } from '../lib/crypto/aes';
  import { analyzeBlocks } from '../lib/crypto/blocks';
  import { toHex } from '../lib/crypto/crib';
  import { counterBlock, encryptCtr, randomBytes } from '../lib/crypto/ctr';
  import { i18n } from '../lib/i18n/store.svelte';
  import { paint, PIXELS_PER_BLOCK, rasterFromFile, type Raster } from '../lib/image';
  import { drawSample, SAMPLE_NAMES, type SampleName } from '../lib/samples';

  const FEW_REPEATS = 0.02;
  const code = {
    wrong: `import { createCipheriv } from 'node:crypto';

// ECB: no nonce, every block on its own
const cipher = createCipheriv('aes-128-ecb', key, null);
const data = Buffer.concat([
  cipher.update(pixels),
  cipher.final(),
]);`,
    right: `const nonce = crypto.getRandomValues(new Uint8Array(12));

// GCM: secret and tamper-evident
const data = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv: nonce },
  key,
  pixels,
);
// Store the nonce next to the ciphertext.`,
  };

  const t = $derived(i18n.t.ecb);
  let mode = $state<Mode>('wrong');
  let sample = $state<SampleName | null>('memo');
  let source = $state.raw<Raster>(drawSample('memo'));
  let key = $state.raw(randomBytes(16));
  // Plaintext and ciphertext travel together so they can never mismatch.
  let pair = $state.raw<{ plain: Raster; cipher: Raster; mode: Mode } | null>(null);
  let selectedBlock = $state<number | null>(null);
  let uploadFailed = $state(false);
  let uploadId = 0;

  let plainCanvas = $state<HTMLCanvasElement>();
  let cipherCanvas = $state<HTMLCanvasElement>();

  $effect(() => {
    const plain = source;
    const currentMode = mode;
    const finish = (data: Uint8Array<ArrayBuffer>) => {
      pair = { plain, cipher: { ...plain, data }, mode: currentMode };
    };
    if (currentMode === 'wrong') {
      finish(encryptEcb(key, plain.data));
      return;
    }
    let stale = false;
    void encryptCtr(key, counterBlock(randomBytes(12)), plain.data).then((data) => {
      if (!stale) finish(data);
    });
    return () => {
      stale = true;
    };
  });

  const stats = $derived(pair && analyzeBlocks(pair.cipher.data));
  const selectedId = $derived(
    stats && selectedBlock !== null && selectedBlock < stats.total ? stats.ids[selectedBlock] : null,
  );
  const fewRepeats = $derived(
    pair?.mode === 'wrong' && stats !== null && stats.repeated / stats.total < FEW_REPEATS,
  );

  $effect(() => {
    if (!pair || !stats || !plainCanvas || !cipherCanvas) return;
    paint(plainCanvas, pair.plain, stats.ids, selectedId);
    paint(cipherCanvas, pair.cipher, stats.ids, selectedId);
  });

  function show(raster: Raster, name: SampleName | null) {
    uploadId++;
    source = raster;
    sample = name;
    selectedBlock = null;
    uploadFailed = false;
  }

  async function upload(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const current = ++uploadId;
    try {
      const raster = await rasterFromFile(file);
      if (current === uploadId) show(raster, null);
    } catch {
      if (current === uploadId) uploadFailed = true;
    }
    input.value = ''; // so the same file can be picked again
  }

  function inspect(event: MouseEvent & { currentTarget: HTMLCanvasElement }) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * canvas.width)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor(((event.clientY - box.top) / box.height) * canvas.height)));
    selectedBlock = (y * canvas.width + x) / PIXELS_PER_BLOCK | 0;
  }

  function blockHex(data: Uint8Array, block: number): string {
    return Array.from(data.subarray(block * BLOCK_SIZE, (block + 1) * BLOCK_SIZE), toHex).join(' ');
  }
</script>

<section class="lab" id="ecb" aria-labelledby="ecb-title">
  <h2 id="ecb-title">{t.title}</h2>
  <p class="lead">{t.lead}</p>

  <ModeToggle bind:mode name="ecb-mode" details={{ wrong: 'AES-ECB', right: 'AES-CTR' }} />

  <div class="picker" role="group" aria-label={t.pick}>
    {#each SAMPLE_NAMES as name (name)}
      <button
        type="button"
        class="button"
        aria-pressed={sample === name}
        onclick={() => show(drawSample(name), name)}>{t.samples[name]}</button
      >
    {/each}
    <label class="button upload">
      <input type="file" accept="image/*" onchange={upload} />
      {t.upload}
    </label>
  </div>
  {#if uploadFailed}<p class="error" role="alert">{t.uploadError}</p>{/if}

  <div class="images">
    <!-- Keyboard users reach the same data through the highlight button below. -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <figure>
      <figcaption>{t.original}</figcaption>
      <canvas bind:this={plainCanvas} aria-label={t.original} onclick={inspect}></canvas>
    </figure>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <figure>
      <figcaption>{t.encrypted[pair?.mode ?? mode]}</figcaption>
      <canvas
        bind:this={cipherCanvas}
       
        aria-label={t.encrypted[pair?.mode ?? mode]}
        onclick={inspect}
      ></canvas>
    </figure>
  </div>

  {#if pair && stats}
    <p class={['verdict', { leaking: stats.repeated > 0 }]} aria-live="polite">
      {t.repeated(i18n.number(stats.repeated), i18n.number(stats.total))}
    </p>
    {#if fewRepeats}<p class="note">{t.fewRepeats}</p>{/if}

    <div class="actions">
      <button type="button" class="button" onclick={() => (selectedBlock = stats.ids.indexOf(stats.topId))}
        >{t.highlight}</button
      >
      <button type="button" class="button" onclick={() => (key = randomBytes(16))}>{t.newKey}</button>
      {#if selectedId !== null}
        <button type="button" class="button" onclick={() => (selectedBlock = null)}>{t.clear}</button>
      {/if}
    </div>

    {#if selectedId !== null && selectedBlock !== null}
      <dl class="block">
        <dt>{t.block.plain}</dt>
        <dd>{blockHex(pair.plain.data, selectedBlock)}</dd>
        <dt>{t.block.cipher}</dt>
        <dd>{blockHex(pair.cipher.data, selectedBlock)}</dd>
      </dl>
      <p class="note">{t.appears(i18n.number(stats.counts[selectedId]))}</p>
    {:else}
      <p class="note">{t.hint} {t.render}</p>
    {/if}
  {/if}

  <div class="explain">
    <div>
      <h3>{t.why[mode].title}</h3>
      {#each t.why[mode].body as paragraph (paragraph)}<p>{paragraph}</p>{/each}
    </div>
    <CodeSample {mode} {code} />
  </div>
</section>

<style>
  .picker,
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .upload {
    position: relative;
    display: inline-flex;
    align-items: center;
    border-style: dashed;
  }
  .upload input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
    font-size: 0;
  }
  .upload:has(:focus-visible) {
    outline: 3px solid var(--tint);
    outline-offset: 3px;
  }
  .error {
    margin: 0.75rem 0 0;
    color: var(--leak);
    font-weight: 600;
  }
  .images {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    margin: 1.5rem 0 1.25rem;
  }
  figure {
    min-width: 0;
    margin: 0;
  }
  figcaption {
    margin-bottom: 0.4rem;
    font-weight: 600;
  }
  canvas {
    display: block;
    width: 100%;
    outline: 1px solid var(--pale);
    image-rendering: pixelated;
    cursor: crosshair;
  }
  .verdict {
    margin: 0 0 1rem;
    font-size: clamp(1.25rem, 2.6vw, 1.625rem);
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.02em;
    color: var(--tint);
  }
  .verdict.leaking {
    color: var(--leak);
  }
  .note {
    max-width: 68ch;
    margin: 0 0 1rem;
    color: var(--muted);
  }
  .actions + .note {
    margin-top: 1rem;
  }
  .block {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.35rem 1.25rem;
    margin: 1.25rem 0 0.5rem;
  }
  dd {
    margin: 0;
    font-family: var(--mono);
    font-size: 0.8125rem;
    font-stretch: 87.5%;
    line-height: 1.9;
  }
  @media (max-width: 48rem) {
    .images {
      grid-template-columns: 1fr;
    }
    .block {
      grid-template-columns: 1fr;
    }
  }
</style>
