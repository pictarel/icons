<script lang="ts">
  import { CheckIcon, ShareIcon } from '@pictarel/svelte'
  import RedoIcon from '@pictarel/svelte/registre/redo'
  import StatusSuccessFilledIcon from '@pictarel/svelte/registre/status-success--filled'
</script>

<svelte:head><title>Pictarel SvelteKit consumer</title></svelte:head>

<main>
  <ShareIcon id="share" accent="#e11d48" title="Share" />
  <CheckIcon id="check" bold />
  <RedoIcon id="redo" class="flip" />
  <StatusSuccessFilledIcon id="status" color="#15803d" aria-label="Valid" />
</main>
