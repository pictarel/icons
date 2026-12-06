# Framework distributions

How Pictarel reaches applications: one generator pipeline in `@pictarel/core`, one package per framework, all generated from the same normalized drawings. This page covers the architecture, the shared API conventions, the verification and the measured costs.

## Packages

| Package | Status | Ships | Peer |
|---|---|---|---|
| `@pictarel/svg` | implemented, tested | SVG files, sprite, `icons.json`, `nodes.json` | none |
| `@pictarel/react` | implemented, tested | one ES module per icon, `.d.ts` | `react` 18.2+ / 19 |
| `@pictarel/vue` | implemented, tested | one ES module per icon, `.d.ts` | `vue` 3.3+ |
| `@pictarel/svelte` | implemented, tested | one `.svelte` component per icon, `.svelte.d.ts` | `svelte` 5 |
| Angular, Solid, Astro, React Native, vanilla JS | prepared (see below) | | |

Next.js uses `@pictarel/react`, Nuxt uses `@pictarel/vue`, SvelteKit uses `@pictarel/svelte`: no framework-specific package is needed, and the consumer suite checks each of them.

There is deliberately **no umbrella `@pictarel/icons` package** for now. It would either bundle every framework (four peer dependencies, most unused, larger installs) or duplicate one of them; neither helps a developer. The name stays available for a later role, for example a metadata and search package or a CLI.

## Pipeline

```text
collections/<id>/svg/*.svg ─ normalize (contract) ─> nodes ─┬─> @pictarel/svg     (SVG, sprite, nodes.json, icons.json)
                                                           ├─> @pictarel/react   (targets/react.mjs)
                                                           ├─> @pictarel/vue     (targets/vue.mjs)
                                                           └─> @pictarel/svelte  (targets/svelte.mjs)
```

- Every target reads the same nodes (`collectionIcons`), encodes each layer as `[d, flags]` (fill, accent, even-odd) and inlines it in the icon module. No package depends on another at runtime; no geometry is written by hand.
- The painting and accessibility logic lives once in `packages/core/src/targets/shared.mjs` and is embedded in each runtime with `Function#toString`: the unit-tested code is the shipped code.
- Outputs are deterministic (sorted, no clock, no environment). Each package has a committed fingerprint file, `packages/<pkg>/dist.sha256`; `pictarel check` rebuilds everything twice and compares with it, so any generator change shows up as a reviewed diff.
- `pictarel check` also verifies each `package.json`: name, `private`, `UNLICENSED`, ESM, `sideEffects: false`, `files: ["dist"]`, no runtime dependency, the framework as the only peer, a shared version, and that every export resolves to a generated file.
- A new master enters through `pictarel import`; `npm run manifest` then updates every lock. Nothing else is needed for the four packages to carry it.

## Shared API conventions

| Concept | Convention, every framework |
|---|---|
| Name | icon name in PascalCase + `Icon` (`arrow-right` -> `ArrowRightIcon`); one name only, no alias |
| Imports | root (default collection), `/<collection>` barrel, `/<collection>/<icon-name>` single module |
| `size` | number or string, default 24, sets width and height |
| `color` | sets the SVG `color`; layers paint with `currentColor`, so the icon follows the text color by default |
| `accent` | color of the layers marked `data-kz-tone="accent"`; ignored on icons without accent layers |
| `bold` | heavier stroke (2.25) on glyphs the collection allows (4 generated bold glyphs, 6 signal variants); typed only there, ignored and never rendered elsewhere |
| `title` | accessible name |
| Other attributes | passed to the root `<svg>` with each framework's idiom (`className` and `ref` in React, fallthrough attributes in Vue, rest props in Svelte) |
| Extra content | React children, Vue default slot, Svelte `children` snippet, rendered after the layers |

Drawn variants are distinct components (`StatusSuccessFilledIcon`), as they are distinct drawings; generated mirrors too (`RedoIcon`). The accent and the bold weight are props, because they are renderings of the same drawing.

### Accessibility

- Decorative by default: `aria-hidden="true"`, no role.
- `title` or `aria-label`: `role="img"` and `aria-label`; `aria-labelledby`: `role="img"`.
- Explicit attributes from the caller win. No `<title>` element and no generated id, which keeps server and client output identical.

### Rendering contract

Layers render exactly as in the master: stroke layers with `stroke="currentColor"`, `stroke-width="1.75"`, square caps, round joins; filled layers with `fill="currentColor"` and `fill-rule` when the master has it. Only the stroke width of a stroke layer (bold) and the paint of accent layers (accent) can change.

## Verification

`npm run consumers` (dev VPS or CI) runs `tools/consumers/run.mjs`:

1. Stages each package, runs `npm pack` twice, and requires the tarball to contain exactly `package.json`, `README.md` and the generated `dist`, with identical bytes on both runs.
2. Lints the packed metadata with publint (strict) and, for React and Vue, Are the Types Wrong (`esm-only` profile).
3. Copies each fixture under `tools/consumers/fixtures/` outside the repository, installs the tarballs and pinned framework versions, and runs its `verify` script.

| Fixture | Checks |
|---|---|
| `react` | `tsc` strict (props, `bold` typing, invalid props refused), Vite build, SSR of all 1 252 icons compared with their master SVG, hydration in jsdom without mismatch, client update, `ref` |
| `react18` | same type check, SSR and hydration on React 18.3 |
| `next` | `next build` (type check, App Router, server and client components), prerendered HTML compared with the masters |
| `vue` | `vue-tsc` with strict templates, Vite build, SSR of all icons, hydration without warning, reactive update |
| `nuxt` | `nuxt typecheck`, `nuxt generate`, generated HTML compared with the masters |
| `svelte` | `svelte-check`, Vite build, SSR of all icons, hydration (development build) without warning |
| `sveltekit` | `svelte-check`, prerendered build with adapter-static, HTML compared with the masters |
| `bundle` | tree-shaking and size with Vite (Rolldown), esbuild, Rollup and webpack: one icon, ten icons, every icon |

The SSR scenarios are shared (`tools/consumers/shared/scenarios.mjs`), so the three frameworks are held to the same expectations.

## Adding a framework

1. Add `packages/core/src/targets/<framework>.mjs` that turns `{ groups, defaultCollection }` into a `Map` of dist files, reusing `RUNTIME_FUNCTIONS`, `contractsSource` and the per-icon `layers` and `flags`.
2. Register it in `PACKAGES` and `buildPackages`, add `packages/<framework>/package.json` and its peer in `packages.mjs`.
3. Run `npm run manifest`, add a fixture under `tools/consumers/fixtures/`, and document it.

Prepared next targets, by expected cost:

- **Solid**: same shape as React (JSX runtime, `splitProps`); low cost.
- **Vanilla JS**: one module per icon exporting a `toSvg(props)` string function and a `createElement` helper, from the same runtime functions; low cost.
- **Astro**: `.astro` components or reuse of the SVG package with an `<Icon name>` component; low cost, needs an Astro fixture.
- **Angular**: standalone components need the Angular compiler (partial compilation with ng-packagr) to ship; medium cost, its own build step.
- **React Native**: renders through `react-native-svg` (a peer), different element names (`Path`, `Svg`), no DOM attributes; medium cost.

## Collections

Framework packages are collection-aware: the runtime holds a contract per active collection (`CONTRACTS`), modules live under `dist/<collection>/`, and each collection gets a `/<collection>` subpath. Registre stays the default exported at the root. When Facette or Courant becomes active, it appears as `@pictarel/react/facette` with its own contract, without breaking Registre imports; component names stay unique within a collection, and the root keeps exporting Registre only.

## Conventions for the future portal

The portal (phase 3) reads only published data:

- `@pictarel/svg/registre/icons.json` for search: name, concept, family, English and French labels, keywords, synonyms, related, accent, bold, fingerprint;
- `@pictarel/svg/families.json` and `index.json` for navigation;
- the component name is derived, never stored: `componentName(name)` from `@pictarel/core`;
- per icon, the page shows the SVG, the import line for each package (`import { XIcon } from '@pictarel/react'`), the deep import path, accent and bold availability, and the close pairs from `catalog/policy.json`;
- English meanings and usage notes are still missing for the 1 240 concepts (French only today); the portal must show the French text until the English text exists, never drop it.
