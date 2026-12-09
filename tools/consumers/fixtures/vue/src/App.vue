<script setup lang="ts">
import { ref } from 'vue'
import { CheckIcon, ShareIcon, StatusSuccessFilledIcon } from '@pictarel/vue'
import CloseXIcon from '@pictarel/vue/registre/close-x'
import { RedoIcon } from '@pictarel/vue/registre'

const accent = ref<string | undefined>('#e11d48')
</script>

<template>
  <main>
    <ShareIcon class="icon" :accent="accent" title="Share" @click="accent = undefined" />
    <CheckIcon bold :size="20" aria-label="Done" />
    <StatusSuccessFilledIcon color="#15803d" size="1.5em" />
    <!-- strictTemplates rejects data-* attributes on components; bind them as an object -->
    <CloseXIcon v-bind="{ 'data-testid': 'close' }" />
    <RedoIcon :size="16" />
    <!-- @vue-expect-error bold is not available on ShareIcon -->
    <ShareIcon bold />
    <!-- @vue-expect-error size is a number or a string -->
    <ShareIcon :size="true" />
  </main>
</template>
