---
title: Developer documentation
description: Use Pictarel icons as SVG files or as React, Vue and Svelte components.
order: 0
nav: Overview
---

Pictarel ships one drawing per icon and several ways to use it. Every package is generated from the same normalized masters, so an icon renders identically in plain HTML, React, Vue and Svelte.

> **Pre-release.** The packages are private and not published to npm yet. The install commands on these pages show the future names; until the release decision, use the packages from the repository or the SVG files of this portal.

## Pick a distribution

| You build with | Use | Page |
|---|---|---|
| HTML, CSS, any template language, design tools | `@pictarel/svg` | [SVG](../docs/svg/) |
| React, Next.js | `@pictarel/react` | [React](../docs/react/) |
| Vue, Nuxt | `@pictarel/vue` | [Vue](../docs/vue/) |
| Svelte 5, SvelteKit | `@pictarel/svelte` | [Svelte](../docs/svelte/) |
| Solid, vanilla JS, Astro, Angular, React Native | not available yet | [Roadmap](../docs/roadmap/) |

## The same API everywhere

| Prop | Default | Effect |
|---|---|---|
| `size` | `24` | width and height |
| `color` | text color | sets the SVG `color`; layers paint with `currentColor` |
| `accent` | `color` | color of the layers marked `data-kz-tone="accent"`; ignored on icons without accent layers |
| `bold` | `false` | heavier stroke (2.25) on the 10 icons drawn for it; ignored elsewhere |
| `title` | none | accessible name: the icon gets `role="img"` |

Component names are the icon name in PascalCase followed by `Icon`: `git-branch` becomes `GitBranchIcon`. Each icon page of the catalog gives the exact import lines.

## Accessibility

Icons are decorative by default (`aria-hidden="true"`). Give a `title` when the icon carries meaning on its own, for example an icon-only button without visible text.

## Names, meaning and stability

Icon names are permanent identifiers from the semantic catalog. Each concept has an English and a French label, a meaning, a usage note, keywords and related concepts; search on this portal uses all of them.
