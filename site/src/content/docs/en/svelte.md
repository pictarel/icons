---
title: Svelte and SvelteKit
description: Pictarel icons as Svelte 5 components, prerendered by SvelteKit.
order: 4
---

> **Version 0.x.** On npm, under the MIT license. The API may still change before 1.0; every break is listed in the [changelog](../../changelog/).

```sh
npm install @pictarel/svelte
```

Peer dependency: `svelte` 5. The package ships `.svelte` sources compiled by your app.

## Use

```svelte
<script>
  import ShareIcon from '@pictarel/svelte/registre/share'
  import CheckIcon from '@pictarel/svelte/registre/check'
</script>

<ShareIcon />                                <!-- decorative -->
<ShareIcon title="Share" />                  <!-- informative: role="img", accessible name -->
<CheckIcon size={20} color="#15803d" bold />
```

## Imports

| Import | Gives |
|---|---|
| `import CheckIcon from '@pictarel/svelte/registre/check'` | one component (recommended) |
| `import { CheckIcon } from '@pictarel/svelte'` | the default collection (Registre) |
| `import { CheckIcon } from '@pictarel/svelte/registre'` | Registre explicitly |

**Prefer deep imports.** Production output is the same, about 1 KB gzipped for one icon, but with a root import the build still compiles every `.svelte` file the barrel names: measured at 1.6 to 2.8 s for one icon, against 25 to 65 ms with a deep import.

## Props

`size` (default 24), `color`, `accent`, `bold`, `title`. Rest props go to the root `<svg>`; a `children` snippet renders after the layers.
