<script lang="ts">
  import { CheckIcon, ShareIcon, StatusSuccessFilledIcon } from '@pictarel/svelte'
  import CloseXIcon from '@pictarel/svelte/registre/close-x'
  import { RedoIcon } from '@pictarel/svelte/registre'

  let { accent = undefined }: { accent?: string } = $props()
</script>

<main>
  <ShareIcon class="a" {accent} title="Share" />
  <CheckIcon bold size={20} />
  <StatusSuccessFilledIcon color="#15803d" />
  <RedoIcon aria-label="Redo" />
  <CloseXIcon data-testid="close" size="1.5em" />
</main>
