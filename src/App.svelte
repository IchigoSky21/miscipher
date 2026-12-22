<script lang="ts">
  import Hero from './components/Hero.svelte';
  import { hasWebCrypto } from './lib/crypto/ctr';
  import { i18n, type Lang } from './lib/i18n/store.svelte';
  import EcbLab from './modules/EcbLab.svelte';
  import NonceLab from './modules/NonceLab.svelte';

  const languages: { code: Lang; label: string; name: string }[] = [
    { code: 'id', label: 'ID', name: 'Bahasa Indonesia' },
    { code: 'en', label: 'EN', name: 'English' },
  ];
  const ready = hasWebCrypto();

  $effect(() => {
    document.documentElement.lang = i18n.lang;
    document.title = `Miscipher: ${i18n.t.hero.title.join(' ')}`;
  });
</script>

<header>
  <a class="wordmark" href="#top">Miscipher</a>
  <nav aria-label={i18n.t.languageLabel}>
    {#each languages as { code, label, name } (code)}
      <button
        type="button"
        lang={code}
        aria-label={name}
        aria-pressed={i18n.lang === code}
        onclick={() => i18n.set(code)}>{label}</button
      >
    {/each}
  </nav>
</header>

<main id="top">
  <Hero />
  {#if ready}
    <EcbLab />
    <NonceLab />
  {:else}
    <p class="blocked" role="alert">{i18n.t.noWebCrypto}</p>
  {/if}
</main>

<footer>
  <p>{i18n.t.footer.warning}</p>
  <p>{i18n.t.footer.privacy}</p>
</footer>

<style>
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.75rem var(--gutter);
  }
  .wordmark {
    font-size: 1.375rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
    text-decoration: none;
  }
  nav {
    display: flex;
    gap: 0.25rem;
  }
  nav button {
    min-width: 2.75rem;
    min-height: 2.75rem;
    border: 0;
    background: none;
    color: var(--muted);
    font-weight: 600;
    cursor: pointer;
  }
  nav button[aria-pressed='true'] {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-thickness: 3px;
    text-underline-offset: 6px;
  }
  .blocked {
    max-width: 60ch;
    margin: 4rem var(--gutter);
    color: var(--leak);
    font-weight: 600;
  }
  footer {
    padding: 2.5rem var(--gutter) 3.5rem;
    background: var(--tint);
    color: #fff;
  }
  footer p {
    max-width: 70ch;
    margin: 0 0 0.5rem;
  }
</style>
