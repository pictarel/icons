---
title: React and Next.js
description: Pictarel icons as React components, for React 18 and 19, Next.js server and client components.
order: 2
---

> **Version 0.x.** On npm, under the MIT license. The API may still change before 1.0; every break is listed in the [changelog](../../changelog/).

```sh
npm install @pictarel/react
```

Peer dependency: `react` 18.2+ or 19. ES modules only, TypeScript declarations included.

## Use

```jsx
import { ShareIcon, CheckIcon } from '@pictarel/react'

export function Toolbar() {
  return (
    <>
      <ShareIcon />                               {/* decorative, hidden from assistive technologies */}
      <ShareIcon title="Share" />                 {/* informative: role="img", accessible name */}
      <CheckIcon size={20} color="#15803d" bold />
    </>
  )
}
```

## Imports

| Import | Gives |
|---|---|
| `import { CheckIcon } from '@pictarel/react'` | the default collection (Registre) |
| `import { CheckIcon } from '@pictarel/react/registre'` | Registre explicitly |
| `import CheckIcon from '@pictarel/react/registre/check'` | one icon module |

All three give the same component and the same bytes after tree-shaking: one icon costs about 0.7 to 0.9 KB gzipped, each additional icon about 100 bytes. Deep imports avoid reading the barrel and are faster for dev servers and tests.

## Props

`size` (default 24), `color`, `accent` (only on icons with accent layers), `bold` (typed only on the icons drawn for it), `title`. Other attributes, `className` and `ref` go to the root `<svg>`; children render after the layers.

```jsx
<ShareIcon accent="#e11d48" />
<CloseXIcon className="dismiss" aria-label="Close" />
```

## Next.js

Components have no client state: they render in server components and client components alike, and prerender to the same HTML as the master SVG. No `"use client"` is needed to display an icon.
