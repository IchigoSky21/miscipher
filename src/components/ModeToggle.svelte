<script lang="ts" module>
  export type Mode = 'wrong' | 'right';
</script>

<script lang="ts">
  import { i18n } from '../lib/i18n/store.svelte';

  let { mode = $bindable(), name, details }: { mode: Mode; name: string; details: Record<Mode, string> } =
    $props();
  const options: Mode[] = ['wrong', 'right'];
</script>

<fieldset>
  <legend class="visually-hidden">{i18n.t.mode.legend}</legend>
  {#each options as option (option)}
    <label class={option}>
      <input type="radio" {name} value={option} bind:group={mode} />
      <strong>{i18n.t.mode[option]}</strong>
      <span>{details[option]}</span>
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    position: relative;
    display: inline-grid;
    grid-template-columns: 1fr 1fr;
    max-width: 100%;
    margin: 0 0 2rem;
    padding: 4px;
    border: 0;
    border-radius: 12px;
    background: var(--pale);
  }
  /* The knob */
  fieldset::before {
    content: '';
    position: absolute;
    inset: 4px 50% 4px 4px;
    border-radius: 9px;
    background: var(--leak-fill);
    transition:
      transform 0.32s cubic-bezier(0.3, 1.3, 0.5, 1),
      background-color 0.2s;
  }
  fieldset:has(.right :checked)::before {
    background: var(--fill);
    transform: translateX(100%);
  }
  label {
    position: relative;
    display: block;
    min-width: 0;
    padding: 0.6rem 1.25rem;
    border-radius: 9px;
    line-height: 1.3;
    cursor: pointer;
    transition: color 0.2s;
  }
  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  strong {
    display: block;
    font-size: 1.125rem;
  }
  span {
    font-size: 0.9375rem;
  }
  label:has(:checked) {
    color: #fff;
  }
  label:has(:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
</style>
