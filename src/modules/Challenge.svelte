<script lang="ts">
  import { tick } from 'svelte';
  import Seam from '../components/Seam.svelte';
  import { QUESTIONS, shuffled } from '../lib/challenge';
  import { i18n } from '../lib/i18n/store.svelte';

  const t = $derived(i18n.t.challenge);
  let round = $state(0);
  let questions = $state.raw(shuffled(QUESTIONS));
  let answers = $state<boolean[]>([]); // true where the visitor was right
  let index = $state(0);
  let heading = $state<HTMLHeadingElement>();

  const finished = $derived(index >= questions.length);
  const question = $derived(questions[Math.min(index, questions.length - 1)]);
  const answered = $derived(answers.length > index);
  const score = $derived(answers.filter(Boolean).length);

  function answer(safe: boolean) {
    if (!answered) answers.push(safe === question.safe);
  }

  // The button just pressed disappears, so move focus to what replaced it.
  async function refocus() {
    await tick();
    heading?.focus({ preventScroll: true });
  }

  function next() {
    index++;
    void refocus();
  }

  function restart() {
    round++;
    questions = shuffled(QUESTIONS);
    answers = [];
    index = 0;
    void refocus();
  }
</script>

<section class="lab" id="challenge" aria-labelledby="challenge-title">
  <Seam />
  <div class="lab-head">
    <h2 id="challenge-title">{t.title}</h2>
    <p class="lead">{t.lead}</p>
  </div>

  <ol class="progress" aria-hidden="true">
    {#each questions as { id }, i (id)}
      <li class={{ current: i === index, right: answers[i] === true, wrong: answers[i] === false }}></li>
    {/each}
  </ol>

  <div class="card">
    {#if finished}
      <h3 bind:this={heading} tabindex="-1">{t.score(score, questions.length)}</h3>
      <p>{score === questions.length ? t.results.perfect : score >= 5 ? t.results.good : t.results.retry}</p>
      <button type="button" class="button" onclick={restart}>{t.restart}</button>
    {:else}
      {#key `${round}-${index}`}
        <div class="question">
          <h3 bind:this={heading} tabindex="-1">{t.question(index + 1, questions.length)}</h3>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <pre tabindex="0"><code>{question.code}</code></pre>
          {#if !answered}
            <div class="choices">
              <button type="button" class="button" onclick={() => answer(true)}>{t.safe}</button>
              <button type="button" class="button" onclick={() => answer(false)}>{t.unsafe}</button>
            </div>
          {/if}
          <div class="answer" aria-live="polite">
            {#if answered}
              <p class={['verdict', { missed: !answers[index] }]}>
                {answers[index] ? t.correct : t.incorrect}
                {question.safe ? t.isSafe : t.isUnsafe}
              </p>
              <p>{t.why[question.id]}</p>
              <button type="button" class="button" onclick={next}
                >{index + 1 === questions.length ? t.seeScore : t.next}</button
              >
            {/if}
          </div>
        </div>
      {/key}
    {/if}
  </div>
</section>

<style>
  .progress {
    display: flex;
    gap: 6px;
    max-width: 46rem;
    margin: 0 0 1.5rem;
    padding: 0;
    list-style: none;
  }
  .progress li {
    flex: 1;
    height: 8px;
    border-radius: 4px;
    background: var(--pale);
    transition: background-color 0.3s;
  }
  .progress .current {
    background: var(--line);
  }
  .progress .right {
    background: var(--accent);
  }
  .progress .wrong {
    background: var(--leak);
  }
  .card {
    max-width: 46rem;
    min-height: 27rem;
  }
  h3:focus {
    outline: none;
  }
  pre {
    margin: 0 0 1.25rem;
    padding: 1.25rem;
    overflow-x: auto;
    border-radius: 6px;
    background: var(--pale);
    font-family: var(--mono);
    font-size: 0.8125rem;
    font-stretch: 87.5%;
    line-height: 1.8;
  }
  code {
    font: inherit;
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  .choices .button {
    min-height: 3.5rem;
    font-size: 1.125rem;
  }
  .answer p {
    max-width: 62ch;
    margin: 0 0 1rem;
  }
  .answer .verdict {
    margin-bottom: 0.4rem;
    color: var(--accent);
    font-size: 1.375rem;
    font-weight: 700;
    line-height: 1.25;
  }
  .answer .missed {
    color: var(--leak);
  }
  @media (prefers-reduced-motion: no-preference) {
    .question {
      animation: deal 0.35s cubic-bezier(0.2, 0.7, 0.3, 1) backwards;
    }
  }
  @keyframes deal {
    from {
      transform: translateX(2.5rem);
      opacity: 0;
    }
  }
</style>
