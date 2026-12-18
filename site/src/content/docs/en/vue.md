---
title: Vue and Nuxt
description: Pictarel icons as Vue 3 components, server-rendered by Nuxt.
order: 3
---

> **Version 0.x.** On npm, under the MIT license. The API may still change before 1.0; every break is listed in the [changelog](../../changelog/).

```sh
npm install @pictarel/vue
```

Peer dependency: `vue` 3.3+. ES modules only, TypeScript declarations included.

## Use

```vue
<script setup lang="ts">
import { ShareIcon, CheckIcon } from '@pictarel/vue'
</script>

<template>
  <ShareIcon />                                <!-- decorative -->
  <ShareIcon title="Share" />                  <!-- informative: role="img", accessible name -->
  <CheckIcon :size="20" color="#15803d" bold />
</template>
```

Nuxt: import the components where you use them, as above. They are server-rendered by `nuxt build` and `nuxt generate`.

## Imports

| Import | Gives |
|---|---|
| `import { CheckIcon } from '@pictarel/vue'` | the default collection (Registre) |
| `import { CheckIcon } from '@pictarel/vue/registre'` | Registre explicitly |
| `import CheckIcon from '@pictarel/vue/registre/check'` | one icon module |

## Props

`size` (default 24), `color`, `accent`, `bold`, `title`. Other attributes fall through to the root `<svg>`; the default slot renders after the layers.

With `vue-tsc` and `strictTemplates`, bind `data-*` attributes as an object:

```vue
<CloseXIcon v-bind="{ 'data-testid': 'close' }" />
```
