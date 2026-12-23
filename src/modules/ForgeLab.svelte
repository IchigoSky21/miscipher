<script lang="ts">
  import { untrack } from 'svelte';
  import CodeSample from '../components/CodeSample.svelte';
  import Deeper from '../components/Deeper.svelte';
  import ModeToggle, { type Mode } from '../components/ModeToggle.svelte';
  import RealCase from '../components/RealCase.svelte';
  import Seam from '../components/Seam.svelte';
  import { toBytes, toHex, xor } from '../lib/crypto/crib';
  import { randomBytes } from '../lib/crypto/ctr';
  import { BLOCK, forge, open, seal, type Forgery, type Sealed } from '../lib/crypto/gcm';
  import { dictionaries, i18n } from '../lib/i18n/store.svelte';

  const code = {
    wrong: `let nonce = loadNonceFromConfig(); // same after restart

const seal = (message) =>
  crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    key,
    message,
  );`,
    right: `const nonce = crypto.getRandomValues(new Uint8Array(12));
const data = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv: nonce }, key, message);

// decrypt() throws when the tag does not match.
// Never use the data if it throws.
const text = await crypto.subtle.decrypt(
  { name: 'AES-GCM', iv: nonce }, key, data);`,
  };

  interface Letters {
    nonce: Uint8Array<ArrayBuffer>; // of message 1
    known: Uint8Array<ArrayBuffer>;
    sealed: [Sealed, Sealed];
  }
  interface Attempt {
    id: number;
    kind: 'old' | 'forged';
    changed: boolean;
    forgery: Forgery;
    opened: string | null;
  }

  const t = $derived(i18n.t.forge);
  const key = randomBytes(16);

  let mode = $state<Mode>('wrong');
  let wanted = $state(i18n.t.forge.wanted);
  let letters = $state.raw<Letters | null>(null);
  let attempt = $state.raw<Attempt | null>(null);
  let attempts = 0;

  // Switching language swaps the example, but never text the visitor typed.
  $effect(() => {
    const next = i18n.t.forge.wanted;
    untrack(() => {
      if (Object.values(dictionaries).some((dict) => dict.forge.wanted === wanted)) wanted = next;
    });
  });

  $effect(() => {
    const [known, other] = t.messages.map(toBytes);
    const first = randomBytes(12);
    const second = mode === 'wrong' ? first : randomBytes(12);
    let stale = false;
    void Promise.all([seal(key, first, known), seal(key, second, other)]).then((sealed) => {
      if (stale) return;
      letters = { nonce: first, known, sealed };
      attempt = null;
      attempts++;
    });
    return () => {
      stale = true;
    };
  });

  function edit(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const plain = input.value.replace(/[^\x20-\x7e]/g, '');
    if (plain !== input.value) input.value = plain;
    wanted = plain;
    attempt = null;
    attempts++;
  }

  async function send(kind: Attempt['kind']) {
    if (!letters) return;
    const { nonce, known, sealed } = letters;
    const target = toBytes(wanted.padEnd(BLOCK));
    const forgery = forge(sealed[0], sealed[1], known, target);
    const id = ++attempts;
    const opened = await open(key, nonce, {
      ciphertext: forgery.ciphertext,
      tag: kind === 'forged' ? forgery.tag : sealed[0].tag,
    });
    if (id !== attempts) return; // something changed while the server was checking
    attempt = {
      id,
      kind,
      changed: xor(known, target).some((byte) => byte !== 0),
      forgery,
      opened: opened && new TextDecoder().decode(opened).trimEnd(),
    };
  }

  const verdict = $derived.by(() => {
    if (!attempt) return t.waiting;
    if (!attempt.changed) return t.unchanged;
    if (attempt.opened !== null) return t.accepted(attempt.opened);
    return attempt.kind === 'old' ? t.rejectedOld : t.rejectedForged;
  });
  const sendable = $derived(letters !== null && wanted.trim() !== '');
  const fooled = $derived(attempt !== null && attempt.changed && attempt.opened !== null);
  const hex = (bytes: Uint8Array) => Array.from(bytes, toHex).join(' ');
</script>

<section class="lab" id="forge" aria-labelledby="forge-title">
  <Seam />
  <div class="lab-head">
    <h2 id="forge-title">{t.title}</h2>
    <p class="lead">{t.lead}</p>
  </div>

  <ModeToggle bind:mode name="forge-mode" details={t.modes} />

  <h3>{t.seen}</h3>
  <div class="sealed">
    {#each [0, 1] as const as i (i)}
      <dl>
        <dt>{t.message(i + 1)}</dt>
        <dd class="text">{i === 0 ? t.messages[0] : t.hidden}</dd>
        <dt>{t.ciphertext}</dt>
        <dd>{letters ? hex(letters.sealed[i].ciphertext) : ''}</dd>
        <dt>{t.tag}</dt>
        <dd>{letters ? hex(letters.sealed[i].tag) : ''}</dd>
      </dl>
    {/each}
  </div>

  <div class="stage">
    <div class="attacker">
      <label>
        {t.change}
        <input type="text" maxlength={BLOCK} autocomplete="off" spellcheck="false" value={wanted} oninput={edit} />
      </label>
      <p class="note">{t.limit(BLOCK)}</p>
      <div class="buttons">
        <button type="button" class="button" disabled={!sendable} onclick={() => send('old')}>{t.sendOld}</button>
        <button type="button" class="button strong" disabled={!sendable} onclick={() => send('forged')}
          >{t.sendForged}</button
        >
      </div>
    </div>

    <div class="server">
      <h3>{t.server}</h3>
      <div class="desk" aria-hidden="true">
        {#if attempt}
          {#key attempt.id}
            <span class={['stamp', { fooled }]}>{attempt.opened !== null ? t.stamp.accepted : t.stamp.rejected}</span>
          {/key}
        {/if}
      </div>
      <p class={['verdict', { fooled }]} aria-live="polite">
        {#if attempt}<span class="visually-hidden"
            >{attempt.opened !== null ? t.stamp.accepted : t.stamp.rejected}.</span
          >{/if}
        {verdict}
      </p>
    </div>
  </div>

  {#if attempt?.kind === 'forged' && attempt.changed}
    {#key attempt.id}
      <ol class="steps">
        <li>
          <p>{t.steps[0]}</p>
          <code>{hex(attempt.forgery.tagDifference)}</code>
        </li>
        <li>
          <p>{t.steps[1]}</p>
          <code>{hex(attempt.forgery.hSquared)}</code>
        </li>
        <li>
          <p>{t.steps[2]}</p>
          <code class="tag">{hex(attempt.forgery.tag)}</code>
        </li>
      </ol>
    {/key}
  {/if}

  <div class="explain">
    <div>
      <h3>{t.why[mode].title}</h3>
      {#each t.why[mode].body as paragraph (paragraph)}<p>{paragraph}</p>{/each}
    </div>
    <CodeSample {mode} {code} />
  </div>
  <Deeper {...t.deeper} />
  <RealCase
    content={t.realCase}
    href="https://www.usenix.org/conference/woot16/workshop-program/presentation/bock"
  />
</section>

<style>
  .sealed {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
  }
  dl {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.35rem 1.25rem;
    min-width: 0;
    margin: 0;
    padding: 1rem 0;
    border-block: 1.5px solid var(--accent);
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 0;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 0.75rem;
    font-stretch: 75%;
    line-height: 2.1;
  }
  .text {
    color: var(--ink);
    font-size: 0.875rem;
    font-stretch: 100%;
    line-height: 1.8;
  }
  .stage {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    margin-top: 2rem;
  }
  label {
    display: block;
    font-weight: 600;
  }
  input {
    display: block;
    width: 100%;
    min-height: 3.25rem;
    margin-top: 0.35rem;
    padding: 0.5rem 0.75rem;
    border: 1.5px solid var(--line);
    border-radius: 6px;
    background: var(--field);
    font-family: var(--mono);
    font-size: 1.0625rem;
    font-stretch: 87.5%;
  }
  .note {
    margin: 0.5rem 0 1.25rem;
    color: var(--muted);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .strong:not(:disabled) {
    border-color: var(--leak-fill);
    background: var(--leak-fill);
    color: #fff;
  }
  .strong:hover:not(:disabled) {
    background: var(--leak-fill);
  }
  .server {
    min-height: 15.5rem;
    padding: 1.25rem 1.5rem;
    border-radius: 6px;
    background: var(--pale);
  }
  .desk {
    display: grid;
    place-items: center;
    height: 5.5rem;
  }
  .stamp {
    padding: 0.15em 0.6em;
    border: 4px solid currentColor;
    border-radius: 8px;
    color: var(--accent);
    font-size: 2rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    transform: rotate(-7deg);
  }
  .stamp.fooled,
  .verdict.fooled {
    color: var(--leak);
  }
  .verdict {
    margin: 0;
    font-weight: 600;
  }
  .steps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.5rem;
    margin: 2rem 0 0;
    padding: 0;
    list-style: none;
    counter-reset: step;
  }
  li {
    counter-increment: step;
  }
  li p {
    margin: 0 0 0.5rem;
  }
  li p::before {
    content: counter(step) '. ';
    font-weight: 700;
  }
  code {
    font-family: var(--mono);
    font-size: 0.75rem;
    font-stretch: 75%;
    line-height: 1.9;
    color: var(--muted);
  }
  code.tag {
    color: var(--leak);
  }
  @media (prefers-reduced-motion: no-preference) {
    .stamp {
      animation: slam 0.32s cubic-bezier(0.3, 0, 0.3, 1) backwards;
    }
    li {
      animation: write 0.4s calc(var(--at, 0) * 160ms) backwards;
    }
    li:nth-child(2) {
      --at: 1;
    }
    li:nth-child(3) {
      --at: 2;
    }
  }
  @keyframes slam {
    from {
      transform: rotate(4deg) scale(2.4);
      opacity: 0;
    }
    70% {
      transform: rotate(-8deg) scale(0.94);
      opacity: 1;
    }
  }
  @keyframes write {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0);
    }
  }
  @media (max-width: 48rem) {
    .sealed,
    .stage,
    .steps {
      grid-template-columns: minmax(0, 1fr);
    }
    .buttons .button {
      flex: 1 1 100%;
    }
  }
</style>
