<script lang="ts">
  import { i18n } from '../lib/i18n/store.svelte';

  let { content, href }: { content: { year: string; title: string; body: string; source: string }; href: string } =
    $props();
</script>

<aside>
  <p class="year">{content.year}</p>
  <div>
    <h3>{content.title}</h3>
    <p>{content.body}</p>
    <p><a {href} target="_blank" rel="noopener noreferrer">{i18n.t.readSource}: {content.source}</a></p>
  </div>
</aside>

<style>
  aside {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.5rem 2.5rem;
    margin-top: 2.5rem;
    padding-top: 2rem;
    border-top: 1.5px solid var(--pale);
  }
  .year {
    margin: 0;
    color: var(--accent);
    font-size: clamp(3rem, 8vw, 5.5rem);
    font-weight: 800;
    line-height: 0.85;
    letter-spacing: -0.05em;
  }
  div p {
    max-width: 62ch;
    margin: 0 0 0.5rem;
  }
  a {
    display: inline-block;
    padding: 0.4rem 0;
    color: var(--accent);
    font-weight: 600;
    text-underline-offset: 4px;
  }
  @media (max-width: 48rem) {
    aside {
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
    }
  }
</style>
