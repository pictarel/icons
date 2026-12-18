# @pictarel/svelte

Pictarel icons as Svelte 5 components, generated from the canonical masters. Shipped as `.svelte` sources, as Svelte packages are: your compiler builds them with your settings.

> Version 0.x, MIT license. The API below may still change before 1.0; every break is listed in the changelog.

## Install

```sh
npm install @pictarel/svelte
```

Svelte 5 is a peer dependency. No dependency of its own; each component has a `.svelte.d.ts` declaration.

## Use

```svelte
<script lang="ts">
  import { ShareIcon, CheckIcon } from '@pictarel/svelte'
</script>

<ShareIcon />                                <!-- decorative -->
<ShareIcon title="Share" />                  <!-- informative: role="img", accessible name -->
<CheckIcon size={20} color="#15803d" bold />
```

Imports:

| Import | Resolves to |
|---|---|
| `import { CheckIcon } from '@pictarel/svelte'` | the default collection (Registre) |
| `import { CheckIcon } from '@pictarel/svelte/registre'` | Registre explicitly |
| `import CheckIcon from '@pictarel/svelte/registre/check'` | one component |

Production builds tree-shake named imports from the root: one icon costs about 1 KB gzipped either way. **Prefer deep imports** in large apps: with a root import, the build still compiles the `.svelte` files the barrel names, measured at 1.6 to 2.8 s for one icon against 25 to 65 ms with a deep import (see `docs/frameworks.md`).

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `size` | `number \| string` | `24` | width and height |
| `color` | `string` | `currentColor` | sets the `color` attribute |
| `accent` | `string` | same as `color` | color of the accent layers |
| `bold` | `boolean` | `false` | heavier weight (2.25), typed only on glyphs that allow it |
| `title` | `string` | | accessible name |
| `children` | `Snippet` | | rendered after the icon layers |

Other attributes (`class`, `style`, `aria-*`, `data-*`, event handlers such as `onclick`) are spread on the `<svg>`.

## Accessibility, accent, SSR

Decorative (`aria-hidden="true"`) unless `title`, `aria-label` or `aria-labelledby` is given; `accent` paints only the layers marked `data-kz-tone="accent"`; no state or generated id, so server output hydrates without mismatch.

## Compatibility

Verified on the packed package: Svelte 5.60, Vite 8, svelte-check 4.7, SvelteKit 3.5 with adapter-static (prerender).
