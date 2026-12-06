<script setup lang="ts">
import { CheckIcon, ShareIcon } from '@pictarel/vue'
import RedoIcon from '@pictarel/vue/registre/redo'
import StatusSuccessFilledIcon from '@pictarel/vue/registre/status-success--filled'
</script>

<template>
  <main>
    <ShareIcon id="share" accent="#e11d48" title="Share" />
    <CheckIcon id="check" bold />
    <RedoIcon id="redo" class="flip" />
    <StatusSuccessFilledIcon id="status" color="#15803d" aria-label="Valid" />
  </main>
</template>
