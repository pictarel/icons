# @pictarel/react

Pictarel icons as React components. One ES module per icon, generated from the canonical masters: no geometry is maintained by hand.

> Version 0.x, MIT license. The API below may still change before 1.0; every break is listed in the changelog.

## Install

```sh
npm install @pictarel/react
```

React 18.2+ or 19 is a peer dependency. The package has no dependency of its own and ships ES modules with TypeScript declarations.

## Use

```tsx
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

Component names are the icon name in PascalCase plus `Icon`: `arrow-right` is `ArrowRightIcon`, `status-success--filled` is `StatusSuccessFilledIcon`. The full list, with labels and keywords, is in `@pictarel/svg/registre/icons.json`.

Imports:

| Import | Resolves to |
|---|---|
| `import { CheckIcon } from '@pictarel/react'` | the default collection (Registre) |
| `import { CheckIcon } from '@pictarel/react/registre'` | Registre explicitly (future collections get their own subpath) |
| `import CheckIcon from '@pictarel/react/registre/check'` | one icon module, by icon name |

All three give the same component. Named imports from the root are tree-shaken by Vite, Next.js, esbuild, Rollup and webpack; deep imports avoid even reading the barrel and are the fastest for dev servers and tests.

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `size` | `number \| string` | `24` | width and height |
| `color` | `string` | `currentColor` | sets the `color` attribute; without it the icon follows the text color |
| `accent` | `string` | same as `color` | color of the accent layers, on icons that have some |
| `bold` | `boolean` | `false` | heavier weight (2.25); typed and applied only on glyphs that allow it |
| `title` | `string` | | accessible name |
| `ref` | `Ref<SVGSVGElement>` | | forwarded to the `<svg>` |
| other SVG props | | | `className`, `style`, `aria-*`, `data-*`, event handlers go to the `<svg>` |

Children are rendered after the icon layers.

## Accessibility

- Without `title`, `aria-label` or `aria-labelledby`, the icon is decorative: `aria-hidden="true"`.
- With `title` or `aria-label`, it gets `role="img"` and that accessible name; with `aria-labelledby`, `role="img"`.
- An explicit `aria-hidden`, `role` or `aria-label` prop always wins.
- An icon inside a labelled button should stay decorative: label the button, not the icon.

## Accent

```tsx
<ShareIcon accent="#e11d48" />
```

Accent layers carry `data-kz-tone="accent"`; you can also style them from CSS (`.toolbar [data-kz-tone="accent"] { color: var(--brand) }`). Without an accent, icons are monochrome and stay legible.

## Server rendering

No hook, no state, no generated id: icons render identically on the server and the client, work in React Server Components without `"use client"`, and hydrate without mismatch.

## Compatibility

Verified by the consumer suite (`tools/consumers`) on the packed package: React 19.3 and 18.3, Next.js 16.5 (App Router, server and client components), Vite 8, TypeScript 6.0 strict. ES modules only: CommonJS projects can load it with `require()` on Node.js 20.19+ or through their bundler.
