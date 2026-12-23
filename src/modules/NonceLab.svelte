<script lang="ts">
  import { untrack } from 'svelte';
  import CodeSample from '../components/CodeSample.svelte';
  import Deeper from '../components/Deeper.svelte';
  import ModeToggle, { type Mode } from '../components/ModeToggle.svelte';
  import RealCase from '../components/RealCase.svelte';
  import Seam from '../components/Seam.svelte';
  import {
    applyCrib,
    MIN_CRIB,
    printable,
    rankOffsets,
    readability,
    READABLE_THRESHOLD,
    toBytes,
    toHex,
    xor,
  } from '../lib/crypto/crib';
  import { counterBlock, encryptCtr, randomBytes } from '../lib/crypto/ctr';
  import { dictionaries, i18n } from '../lib/i18n/store.svelte';
  import { easeInOut, onFirstView, prefersReducedMotion, tween } from '../lib/motion';

  const MAX_MESSAGE = 64;
  const DEMO_START = 14;
  const CELL = 26; // px, mirrors --cell below
  const code = {
    wrong: `const nonce = new Uint8Array(12); // always zero

const seal = (message) =>
  crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    key,
    message,
  );`,
    right: `const seal = async (message) => {
  // fresh for every single message
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    key,
    message,
  );
  return { nonce, data };
};`,
  };

  interface Piece {
    offset: number;
    owner: 0 | 1;
    guess: Uint8Array;
    result: Uint8Array;
  }

  const t = $derived(i18n.t.nonce);
  const key = randomBytes(16);

  let mode = $state<Mode>('wrong');
  let messages = $state<[string, string]>([...i18n.t.nonce.defaults]);
  let ciphertexts = $state.raw<[Uint8Array, Uint8Array]>([new Uint8Array(), new Uint8Array()]);
  let crib = $state(i18n.t.nonce.cribs[0]);
  let position = $state(prefersReducedMotion() ? 0 : DEMO_START);
  let gliding = $state(false);
  let owner = $state<0 | 1>(0);
  let pieces = $state.raw<Piece[]>([]);
  let scroller = $state<HTMLDivElement>();

  // Switching language swaps the examples, but never text the visitor typed.
  $effect(() => {
    const next = i18n.t.nonce;
    untrack(() => {
      if (messages[0] === next.defaults[0] && messages[1] === next.defaults[1]) return;
      const others = Object.values(dictionaries).map((dict) => dict.nonce);
      if (others.some(({ defaults }) => defaults[0] === messages[0] && defaults[1] === messages[1])) {
        messages = [...next.defaults];
        if (others.some(({ cribs }) => cribs.includes(crib))) {
          crib = next.cribs[0];
          cancelGlide();
          position = 0;
          owner = 0;
        }
      }
    });
  });

  $effect(() => {
    const plain = messages.map(toBytes);
    const first = counterBlock(randomBytes(12));
    const second = mode === 'wrong' ? first : counterBlock(randomBytes(12));
    let stale = false;
    void Promise.all([encryptCtr(key, first, plain[0]), encryptCtr(key, second, plain[1])]).then((result) => {
      if (stale) return;
      ciphertexts = result;
      pieces = [];
    });
    return () => {
      stale = true;
    };
  });

  const xored = $derived(xor(ciphertexts[0], ciphertexts[1]));
  const cribBytes = $derived(toBytes(crib));
  const lastOffset = $derived(Math.max(0, xored.length - cribBytes.length));
  const offset = $derived(Math.min(position, lastOffset));
  const problem = $derived(
    xored.length === 0
      ? t.empty
      : cribBytes.length < MIN_CRIB
        ? t.tooShort(MIN_CRIB)
        : cribBytes.length > xored.length
          ? t.tooLong
          : null,
  );
  const result = $derived(problem ? new Uint8Array() : applyCrib(xored, cribBytes, offset));
  const readable = $derived(readability(result) >= READABLE_THRESHOLD);
  const savable = $derived(result.length > 0 && [...result].every((byte) => printable(byte) !== null));
  const candidates = $derived(problem ? [] : rankOffsets(xored, cribBytes));

  const recovered = $derived.by(() => {
    const rows: (number | null)[][] = [0, 1].map(() => Array(xored.length).fill(null));
    for (const piece of pieces) {
      piece.guess.forEach((byte, i) => (rows[piece.owner][piece.offset + i] = byte));
      piece.result.forEach((byte, i) => (rows[1 - piece.owner][piece.offset + i] = byte));
    }
    return rows;
  });

  // Keep the guess in view when the table is wider than the screen.
  $effect(() => {
    const left = offset * CELL;
    const right = (offset + cribBytes.length) * CELL;
    if (!scroller) return;
    const labels = scroller.querySelector('.label')?.clientWidth ?? 0;
    const visible = scroller.clientWidth - labels;
    if (left < scroller.scrollLeft || right > scroller.scrollLeft + visible) {
      scroller.scrollLeft = Math.max(0, left - CELL);
    }
  });

  function glyph(byte: number | null | undefined): string {
    if (byte === null || byte === undefined) return '';
    return byte === 0x20 ? '␣' : (printable(byte) ?? '×');
  }

  let stopTween = () => {};
  let explored = false;

  function cancelGlide() {
    explored = true;
    stopTween();
    gliding = false;
  }

  /** Drags the guess through every position in between, the way an attacker would. */
  function glideTo(target: number) {
    cancelGlide();
    const from = offset;
    if (from === target) return;
    gliding = true;
    stopTween = tween(Math.min(900, 250 + Math.abs(target - from) * 45), (progress) => {
      position = Math.round(from + (target - from) * easeInOut(progress));
      if (progress === 1) gliding = false;
    });
  }

  // First visit: slide the example guess into place once.
  $effect(() => {
    if (!scroller) return;
    const stop = onFirstView(
      scroller,
      () => {
        if (!explored) glideTo(0);
      },
      0.8,
    );
    return stop;
  });
  $effect(() => () => stopTween());

  function save() {
    pieces = [...pieces, { offset, owner, guess: cribBytes, result }];
  }
</script>

{#snippet row(label: string, cells: ArrayLike<string>, kind: string)}
  <div class="row {kind}">
    <span class="label">{label}</span>
    {#each { length: xored.length }, i}
      <span class={['cell', { filled: cells[i] }]}>{cells[i] ?? ''}</span>
    {/each}
  </div>
{/snippet}

<section class="lab" id="nonce" aria-labelledby="nonce-title">
  <Seam />
  <div class="lab-head">
    <h2 id="nonce-title">{t.title}</h2>
    <p class="lead">{t.lead}</p>
  </div>

  <ModeToggle
    bind:mode
    name="nonce-mode"
    details={i18n.lang === 'id'
      ? { wrong: 'Nonce sama', right: 'Nonce baru' }
      : { wrong: 'Same nonce', right: 'Fresh nonce' }}
  />

  <div class="messages">
    {#each [0, 1] as const as i (i)}
      <label>
        {t.message(i + 1)}
        <input type="text" maxlength={MAX_MESSAGE} autocomplete="off" spellcheck="false" bind:value={messages[i]} />
      </label>
    {/each}
  </div>

  <div class="attack">
    <label>
      {t.cribLabel}
      <input type="text" maxlength={MAX_MESSAGE} autocomplete="off" spellcheck="false" bind:value={crib} oninput={cancelGlide} />
    </label>
    <div class="chips" role="group" aria-label={t.tryThese}>
      {#each t.cribs as option (option)}
        <button type="button" class="button" aria-pressed={crib === option} onclick={() => {
            cancelGlide();
            crib = option;
          }}
          >{option.trim()}</button
        >
      {/each}
    </div>
  </div>

  {#if xored.length > 0}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="table" bind:this={scroller} role="region" aria-label={t.gridLabel} tabindex="0">
      <div class="rows" aria-hidden="true">
        {#if !problem}
          <div
            class={['window', { readable }]}
            style:width="{cribBytes.length * CELL}px"
            style:transform="translateX({offset * CELL}px)"
          >
            <div class="letters">
              {#each cribBytes as byte, i (i)}<span class="cell">{glyph(byte)}</span>{/each}
            </div>
            <div class="letters outcome">
              {#each result as byte, i (i)}<span class="cell" style:--i={i}>{glyph(byte)}</span>{/each}
            </div>
          </div>
        {/if}
        {@render row(t.ciphertext(1), Array.from(ciphertexts[0], toHex), 'hex')}
        {@render row(t.ciphertext(2), Array.from(ciphertexts[1], toHex), 'hex')}
        {@render row(t.xored, Array.from(xored, toHex), 'hex xored')}
        {@render row(t.crib, [], 'guess')}
        {@render row(t.result, [], 'result')}
        {#if pieces.length > 0}
          {@render row(t.recovered(1), recovered[0].map(glyph), 'recovered')}
          {@render row(t.recovered(2), recovered[1].map(glyph), 'recovered')}
        {/if}
      </div>
    </div>
  {/if}

  <label class="slider">
    {t.position}
    <input
      type="range"
      min="0"
      max={lastOffset}
      value={offset}
      disabled={problem !== null}
      oninput={(event) => {
        cancelGlide();
        position = event.currentTarget.valueAsNumber;
      }}
    />
  </label>

  <p class={['verdict', { leaking: readable }]} aria-live={gliding ? 'off' : 'polite'}>
    {problem ?? (readable ? t.readable(String.fromCharCode(...result).trim()) : t.unreadable)}
  </p>

  {#if !problem}
    <div class="tools">
      <div>
        <h3>{t.candidates}</h3>
        {#if candidates.length > 0}
          <ul class="chips">
            {#each candidates as candidate (candidate.offset)}
              <li>
                <button
                  type="button"
                  class="button candidate"
                  aria-pressed={candidate.offset === offset}
                  onclick={() => glideTo(candidate.offset)}
                  >{candidate.offset}: <span>{candidate.text.replaceAll(' ', '␣')}</span></button
                >
              </li>
            {/each}
          </ul>
        {:else}
          <p>{t.noCandidates[mode]}</p>
        {/if}
      </div>

      <div>
        <fieldset>
          <legend>{t.owner}</legend>
          {#each [0, 1] as const as i (i)}
            <label><input type="radio" name="owner" value={i} bind:group={owner} /> {t.message(i + 1)}</label>
          {/each}
        </fieldset>
        <div class="chips">
          <button type="button" class="button" disabled={!savable} onclick={save}>{t.save}</button>
          {#if pieces.length > 0}
            <button type="button" class="button" onclick={() => (pieces = [])}>{t.reset}</button>
          {/if}
        </div>
        <p class={['note', { hidden: savable }]}>{t.saveBlocked}</p>
      </div>
    </div>
  {/if}
  <p class="note">{t.legend}</p>

  <div class="explain">
    <div>
      <h3>{t.why[mode].title}</h3>
      {#each t.why[mode].body as paragraph (paragraph)}<p>{paragraph}</p>{/each}
    </div>
    <CodeSample {mode} {code} />
  </div>
  <Deeper {...t.deeper} />
  <RealCase content={t.realCase} href="https://papers.mathyvanhoef.com/ccs2017.pdf" />
</section>

<style>
  .messages {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem 1.5rem;
  }
  .messages label,
  .attack label,
  .slider {
    display: block;
    font-weight: 600;
  }
  input[type='text'] {
    display: block;
    width: 100%;
    min-height: 2.75rem;
    margin-top: 0.35rem;
    padding: 0.5rem 0.75rem;
    border: 1.5px solid var(--line);
    border-radius: 6px;
    background: var(--field);
    font-weight: 400;
  }
  .attack {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: end;
    gap: 0.75rem 1.5rem;
    margin: 1.5rem 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .table {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    border-block: 1.5px solid var(--accent);
  }
  .rows {
    --cell: 26px;
    --row: 2rem;
    --label: 8.25rem;
    position: relative;
    width: max-content;
    padding: 0.5rem 0;
  }
  .row {
    position: relative; /* above the moving frame */
    display: flex;
    height: var(--row);
    align-items: center;
  }
  .label {
    position: sticky;
    left: 0;
    flex: none;
    width: var(--label);
    height: 100%;
    display: flex;
    align-items: center;
    background: var(--paper);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .cell {
    display: grid;
    flex: none;
    width: var(--cell);
    height: 100%;
    place-items: center;
    font-family: var(--mono);
    font-size: 0.6875rem;
    font-stretch: 75%;
    color: var(--muted);
  }
  .xored .cell {
    color: var(--ink);
  }
  .letters .cell,
  .recovered .cell {
    font-size: 0.9375rem;
    font-stretch: 100%;
    font-weight: 600;
    color: var(--ink);
  }
  .recovered .cell {
    color: var(--leak);
  }

  /* One moving frame instead of recoloring hundreds of cells. */
  .window {
    position: absolute;
    top: 0.5rem;
    left: var(--label);
    height: calc(var(--row) * 5);
    padding-top: calc(var(--row) * 3);
    background: var(--pale);
    transition: transform 0.09s linear;
  }
  .letters {
    display: flex;
    height: var(--row);
  }
  .outcome .cell {
    color: var(--muted);
  }
  .readable .outcome .cell {
    background: var(--leak-fill);
    color: #fff;
  }
  @media (prefers-reduced-motion: no-preference) {
    .readable .outcome .cell {
      animation: stamp 0.28s calc(var(--i) * 22ms) backwards;
    }
    .recovered .cell.filled {
      animation: drop 0.3s backwards;
    }
  }
  @keyframes stamp {
    from {
      transform: scale(1.5);
      background: transparent;
      color: transparent;
    }
  }
  @keyframes drop {
    from {
      transform: translateY(-1rem);
      opacity: 0;
    }
  }
  .hidden {
    visibility: hidden;
  }

  .slider {
    margin: 1.25rem 0 0.75rem;
  }
  input[type='range'] {
    display: block;
    width: 100%;
    height: 2.75rem;
    margin: 0;
    accent-color: var(--accent);
  }
  .verdict {
    min-height: 2.5em;
    margin: 0 0 1.25rem;
    font-size: clamp(1.25rem, 2.6vw, 1.625rem);
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.02em;
    color: var(--accent);
    overflow-wrap: anywhere;
  }
  .verdict.leaking {
    color: var(--leak);
  }
  .tools {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    margin-bottom: 1rem;
  }
  .tools h3,
  legend {
    padding: 0;
    margin: 0 0 0.5rem;
    font-size: 1.0625rem;
    font-weight: 600;
    letter-spacing: 0;
  }
  .tools p {
    margin: 0;
  }
  .candidate span {
    font-family: var(--mono);
    font-size: 0.8125rem;
  }
  fieldset {
    margin: 0 0 0.75rem;
    padding: 0;
    border: 0;
  }
  fieldset label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    margin-right: 1.25rem;
  }
  fieldset input {
    width: 1.15rem;
    height: 1.15rem;
    accent-color: var(--accent);
  }
  .note,
  .tools .note {
    margin-top: 0.5rem;
    color: var(--muted);
  }
  @media (max-width: 48rem) {
    .messages,
    .attack,
    .tools {
      grid-template-columns: minmax(0, 1fr);
    }
    .rows {
      --label: 6.75rem;
    }
    .label {
      font-size: 0.8125rem;
    }
  }
</style>
