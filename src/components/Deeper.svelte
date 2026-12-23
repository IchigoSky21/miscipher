<script lang="ts">
  import { i18n } from '../lib/i18n/store.svelte';

  let { formula, terms }: { formula: string; terms: { term: string; meaning: string }[] } = $props();
</script>

<details>
  <summary>{i18n.t.deeper}</summary>
  <div class="inside">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <pre tabindex="0">{formula}</pre>
    <dl>
      {#each terms as { term, meaning } (term)}
        <div>
          <dt>{term}</dt>
          <dd>{meaning}</dd>
        </div>
      {/each}
    </dl>
  </div>
</details>

<style>
  details {
    margin-top: 2rem;
    interpolate-size: allow-keywords;
  }
  summary {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
    color: var(--accent);
    font-weight: 700;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::before {
    content: '';
    width: 0.55rem;
    height: 0.55rem;
    border: solid currentColor;
    border-width: 0 2.5px 2.5px 0;
    transform: rotate(-45deg);
    transition: transform 0.25s;
  }
  details[open] summary::before {
    transform: translateY(-2px) rotate(45deg);
  }
  /* Browsers without ::details-content simply open at once. */
  details::details-content {
    height: 0;
    overflow: clip;
    transition:
      height 0.32s cubic-bezier(0.3, 0, 0.2, 1),
      content-visibility 0.32s allow-discrete;
  }
  details[open]::details-content {
    height: auto;
  }
  .inside {
    display: grid;
    grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
    gap: 1.5rem 3rem;
    padding-top: 0.75rem;
  }
  pre {
    align-self: start;
    margin: 0;
    padding: 1.25rem;
    overflow-x: auto;
    border-radius: 6px;
    background: var(--pale);
    font-family: var(--mono);
    font-size: 0.75rem;
    font-stretch: 87.5%;
    line-height: 1.9;
  }
  dl {
    margin: 0;
  }
  dt {
    font-weight: 700;
  }
  dd {
    margin: 0 0 0.75rem;
  }
  @media (max-width: 48rem) {
    .inside {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
