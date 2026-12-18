# @pictarel/vue

Pictarel icons as Vue 3 components. One ES module per icon, generated from the canonical masters; render functions, so no SFC compilation is needed.

> Version 0.x, MIT license. The API below may still change before 1.0; every break is listed in the changelog.

## Install

```sh
npm install @pictarel/vue
```

Vue 3.3+ is a peer dependency. No dependency of its own; ES modules with TypeScript declarations.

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

Names follow the icon name: `arrow-right` is `ArrowRightIcon`. Imports:

| Import | Resolves to |
|---|---|
| `import { CheckIcon } from '@pictarel/vue'` | the default collection (Registre) |
| `import { CheckIcon } from '@pictarel/vue/registre'` | Registre explicitly |
| `import CheckIcon from '@pictarel/vue/registre/check'` | one icon module |

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `size` | `number \| string` | `24` | width and height |
| `color` | `string` | `currentColor` | sets the `color` attribute |
| `accent` | `string` | same as `color` | color of the accent layers |
| `bold` | `boolean` | `false` | heavier weight (2.25), typed only on glyphs that allow it |
| `title` | `string` | | accessible name |

Other attributes (`class`, `style`, `aria-*`, `data-*`, listeners) fall through to the `<svg>`. The default slot is rendered after the icon layers. Types include the SVG attributes, so templates type-check with `strictTemplates`; under that option `vue-tsc` rejects `data-*` attributes on components, bind them as an object: `v-bind="{ 'data-testid': 'close' }"`.

## Accessibility, accent, SSR

Same rules as every Pictarel package: decorative (`aria-hidden="true"`) unless `title`, `aria-label` or `aria-labelledby` is given; `accent` paints only the layers marked `data-kz-tone="accent"`; no state or generated id, so SSR output hydrates without mismatch.

## Compatibility

Verified on the packed package: Vue 3.5, Vite 8, vue-tsc 3.4 with strict templates, Nuxt 4.7 (type check and static generation). ES modules only.
