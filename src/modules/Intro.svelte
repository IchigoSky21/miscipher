<script lang="ts">
  import { untrack } from 'svelte';
  import { toBytes, toHex } from '../lib/crypto/crib';
  import { randomBytes } from '../lib/crypto/ctr';
  import { seal } from '../lib/crypto/gcm';
  import { dictionaries, i18n } from '../lib/i18n/store.svelte';

  const PARTS = ['key', 'nonce', 'ciphertext', 'tag'] as const;
  type Part = (typeof PARTS)[number];

  const t = $derived(i18n.t.intro);
  const key = randomBytes(16);

  let message = $state(i18n.t.intro.example);
  let round = $state(0);
  let selected = $state<Part>('ciphertext');
  let bytes = $state.raw<Record<Part, Uint8Array> | null>(null);

  // Switching language swaps the example, but never text the visitor typed.
  $effect(() => {
    const next = i18n.t.intro.example;
    untrack(() => {
      if (Object.values(dictionaries).some((dict) => dict.intro.example === message)) message = next;
    });
  });

  $effect(() => {
    void round; // "Seal again" repeats this with the same message
    const nonce = randomBytes(12);
    let stale = false;
    void seal(key, nonce, toBytes(message)).then((sealed) => {
      if (!stale) bytes = { key, nonce, ...sealed };
    });
    return () => {
      stale = true;
    };
  });

  function sealAgain() {
    round++;
    selected = 'nonce';
  }

  const hex = (data: Uint8Array) => Array.from(data, toHex).join(' ');
</script>

<section class="lab" id="intro" aria-labelledby="intro-title">
  <h2 id="intro-title">{t.title}</h2>
  <p class="lead">{t.lead}</p>

  <div class="demo">
    <div>
      <label>
        {t.message}
        <input type="text" maxlength="24" autocomplete="off" spellcheck="false" bind:value={message} />
      </label>
      <button type="button" class="button" onclick={sealAgain}>{t.again}</button>
    </div>

    <div class="parts" role="group" aria-label={t.partsLabel}>
      {#each PARTS as part (part)}
        <button type="button" class="part" aria-pressed={selected === part} onclick={() => (selected = part)}>
          <span class="name">{t.parts[part].name}</span>
          <span class="who">{part === 'key' ? t.secret : t.sent}</span>
          <span class="bytes" aria-hidden="true">{bytes ? hex(bytes[part]) || t.empty : ''}</span>
        </button>
      {/each}
    </div>

    <div class="meaning" aria-live="polite">
      {#key selected}
        <div>
          <h3>{t.parts[selected].name}</h3>
          <p>{t.parts[selected].meaning}</p>
        </div>
      {/key}
    </div>
  </div>

  <div class="stakes">
    <div>
      <h3>{t.impact.title}</h3>
      <p>{t.impact.body}</p>
    </div>
    <ul>
      {#each t.impact.items as { title, body, href, link } (href)}
        <li>
          <h4>{title}</h4>
          <p>{body}</p>
          <a {href}>{link}</a>
        </li>
      {/each}
    </ul>
  </div>

  <div class="stakes">
    <h3>{t.use.title}</h3>
    <p>{t.use.body}</p>
  </div>
</section>

<style>
  section {
    scroll-margin-top: 1.75rem; /* no seam above this one, so leave some air */
  }
  .demo {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: 1.25rem 3rem;
  }
  .demo > div:first-child {
    display: flex;
    grid-column: 1 / -1;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0.75rem;
  }
  label {
    flex: 1 1 16rem;
    max-width: 34rem;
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
    font-size: 1.125rem;
    font-weight: 400;
  }
  .demo .button {
    min-height: 3.25rem;
  }

  .parts {
    border-top: 1.5px solid var(--accent);
  }
  .part {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.1rem 1rem;
    width: 100%;
    min-height: 4.75rem;
    align-content: center;
    padding: 0.6rem 0.9rem;
    border: 0;
    border-bottom: 1.5px solid var(--accent);
    background: none;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  .part:hover,
  .part[aria-pressed='true'] {
    background: var(--pale);
  }
  .part[aria-pressed='true'] {
    box-shadow: inset 5px 0 var(--accent);
  }
  .name {
    font-size: 1.125rem;
    font-weight: 700;
  }
  .who {
    align-self: center;
    color: var(--muted);
    font-size: 0.9375rem;
  }
  .bytes {
    grid-column: 1 / -1;
    min-height: 1.9em;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 0.75rem;
    font-stretch: 75%;
    line-height: 1.9;
    overflow-wrap: anywhere;
  }
  .part[aria-pressed='true'] :is(.who, .bytes) {
    color: var(--ink);
  }
  .meaning {
    min-height: 13rem;
  }
  .meaning h3 {
    font-size: clamp(1.625rem, 3.4vw, 2.25rem);
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .meaning p {
    max-width: 46ch;
    margin: 0;
    font-size: 1.125rem;
  }

  .stakes {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
    gap: 1rem 3rem;
    margin-top: 3rem;
  }
  .stakes p {
    max-width: 62ch;
    margin: 0;
  }
  ul {
    display: grid;
    gap: 1.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  h4 {
    margin: 0 0 0.2rem;
    font-size: 1.125rem;
    font-weight: 700;
  }
  a {
    display: inline-block;
    padding: 0.4rem 0;
    color: var(--accent);
    font-weight: 600;
    text-underline-offset: 4px;
  }

  @media (prefers-reduced-motion: no-preference) {
    .meaning > div {
      animation: turn 0.28s cubic-bezier(0.2, 0.7, 0.3, 1);
    }
  }
  @keyframes turn {
    from {
      transform: translateX(1rem);
      opacity: 0;
    }
  }
  @media (max-width: 48rem) {
    .demo,
    .stakes {
      grid-template-columns: minmax(0, 1fr);
    }
    .demo .button {
      flex: 1 1 100%;
    }
    .meaning {
      min-height: 12rem;
    }
  }
</style>
