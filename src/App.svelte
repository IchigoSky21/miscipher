<script lang="ts">
  import Hero from './components/Hero.svelte';
  import ToTop from './components/ToTop.svelte';
  import ThemeToggle from './components/ThemeToggle.svelte';
  import { hasWebCrypto } from './lib/crypto/ctr';
  import { i18n, type Lang } from './lib/i18n/store.svelte';
  import Challenge from './modules/Challenge.svelte';
  import EcbLab from './modules/EcbLab.svelte';
  import ForgeLab from './modules/ForgeLab.svelte';
  import Intro from './modules/Intro.svelte';
  import NonceLab from './modules/NonceLab.svelte';

  const languages: { code: Lang; label: string; name: string }[] = [
    { code: 'id', label: 'ID', name: 'Bahasa Indonesia' },
    { code: 'en', label: 'EN', name: 'English' },
  ];
  const sections = ['intro', 'ecb', 'nonce', 'forge', 'challenge'] as const;
  const ready = hasWebCrypto();

  $effect(() => {
    document.documentElement.lang = i18n.lang;
    document.title = `Miscipher: ${i18n.t.hero.title.join(' ')}`;
  });
</script>

<header>
  <a class="wordmark" href="#top">Miscipher</a>
  <nav aria-label={i18n.t.sectionsLabel}>
    {#each sections as id (id)}<a href="#{id}">{i18n.t.sections[id]}</a>{/each}
  </nav>
  <div class="languages" role="group" aria-label={i18n.t.languageLabel}>
    {#each languages as { code, label, name } (code)}
      <button
        type="button"
        lang={code}
        aria-label={name}
        aria-pressed={i18n.lang === code}
        onclick={() => i18n.set(code)}>{label}</button
      >
    {/each}
  </div>
  <ThemeToggle />
</header>

<main id="top">
  <Hero />
  {#if ready}
    <Intro />
    <EcbLab />
    <NonceLab />
    <ForgeLab />
    <Challenge />
  {:else}
    <p class="blocked" role="alert">{i18n.t.noWebCrypto}</p>
  {/if}
</main>

<footer>
  <p>{i18n.t.footer.warning}</p>
  <p>{i18n.t.footer.privacy}</p>
</footer>
<ToTop />

<style>
  header {
    display: flex;
    position: sticky;
    z-index: 5;
    top: 0;
    align-items: center;
    gap: 0.5rem;
    height: var(--header);
    padding: 0 var(--gutter);
    border-bottom: 1px solid var(--pale);
    background: var(--paper);
  }
  .wordmark {
    margin-right: auto;
    font-size: 1.375rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
    text-decoration: none;
  }
  nav {
    display: flex;
    gap: 1.5rem;
    margin-right: 1.5rem;
  }
  nav a {
    padding: 0.6rem 0;
    color: var(--ink);
    font-weight: 600;
    text-decoration: none;
  }
  nav a:hover {
    text-decoration: underline;
    text-underline-offset: 6px;
  }
  .languages {
    display: flex;
  }
  .languages button {
    min-width: 2.75rem;
    min-height: 2.75rem;
    border: 0;
    background: none;
    color: var(--muted);
    font-weight: 600;
    cursor: pointer;
  }
  .languages button[aria-pressed='true'] {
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
    background: var(--footer);
    color: #fff;
  }
  footer p {
    max-width: 70ch;
    margin: 0 0 0.5rem;
  }
  @media (max-width: 56rem) {
    nav {
      display: none; /* the opening page lists the same links */
    }
  }
</style>
