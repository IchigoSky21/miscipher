<script lang="ts">
  import { i18n } from '../lib/i18n/store.svelte';
  import type { Mode } from './ModeToggle.svelte';

  let { mode, code }: { mode: Mode; code: Record<Mode, string> } = $props();
</script>

<figure class={mode}>
  <figcaption>{i18n.t.code[mode]}</figcaption>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <pre tabindex="0"><code>{code[mode]}</code></pre>
</figure>

<style>
  figure {
    min-width: 0;
    margin: 0;
  }
  figcaption {
    margin-bottom: 0.5rem;
    color: var(--accent);
    font-weight: 700;
  }
  .wrong figcaption {
    color: var(--leak);
  }
  pre {
    margin: 0;
    padding: 1.25rem;
    overflow-x: auto;
    border-radius: 6px;
    background: var(--pale);
    font-family: var(--mono);
    font-size: 0.75rem;
    font-stretch: 87.5%;
    line-height: 1.75;
  }
  code {
    font: inherit;
  }
</style>
