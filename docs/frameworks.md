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

## Measurements

From the consumer suite on GitHub Actions (Node 24, 2026-12-06); byte counts are identical on the dev VPS, times vary by machine. The framework runtime (react, vue, svelte) is external: sizes are Pictarel code only, runtime included, minified. "Icons" counts the icons whose full geometry is present in the output; every case matched its expectation (1, 10 or 1 252).

| Package | Case | Vite 8 (Rolldown) | esbuild 0.28 | Rollup 4.70 | webpack 5.113 |
|---|---|---|---|---|---|
| react | 1 icon, root import | 915 B gz | 744 B gz | 720 B gz | 741 B gz |
| react | 10 icons, root import | 1.8 KB gz | 1.7 KB gz | 1.6 KB gz | 1.6 KB gz |
| react | all 1 252 icons | 94.7 KB gz | 92.4 KB gz | 91.5 KB gz | 93.2 KB gz |
| vue | 1 icon, root import | 911 B gz | 727 B gz | 704 B gz | 731 B gz |
| vue | 10 icons, root import | 1.8 KB gz | 1.6 KB gz | 1.6 KB gz | 1.6 KB gz |
| vue | all 1 252 icons | 94.7 KB gz | 92.4 KB gz | 91.5 KB gz | 93.2 KB gz |
| svelte | 1 icon, root import | 1.2 KB gz | | 960 B gz | |
| svelte | 10 icons, root import | 2.3 KB gz | | 2.0 KB gz | |
| svelte | all 1 252 icons | 118 KB gz | | 105 KB gz | |

A root import and a deep import of one icon give the same bytes with every bundler: the barrel is fully tree-shaken. Each additional icon costs about 100 bytes gzipped.

Build time of the one-icon case (Actions runner):

| Package | Root import | Deep import |
|---|---|---|
| react, vue (Vite, esbuild) | 0.1 to 0.2 s | 4 to 22 ms |
| react, vue (Rollup) | 1.5 to 1.9 s | 12 to 24 ms |
| svelte (Vite, Rollup) | 1.6 to 2.8 s | 25 to 65 ms |

The root barrel names 1 252 modules; bundlers drop the unused ones but still read them, and Svelte compiles every `.svelte` file it reaches. Deep imports are recommended for Svelte apps and for large codebases where build time matters; root imports stay convenient and produce the same output.

Packed sizes (npm pack): `@pictarel/react` 187 KB (917 KB unpacked, 2 513 files), `@pictarel/vue` 187 KB (916 KB), `@pictarel/svelte` 177 KB (1.0 MB), `@pictarel/svg` 443 KB (2.7 MB). Packing twice gives byte-identical tarballs.

## Supported versions

| Package | Verified | Declared peer |
|---|---|---|
| `@pictarel/react` | React 19.3.1 and 18.3.1, Next.js 16.5.0, Vite 8.4.1, TypeScript 6.0.3 | `react ^18.2.0 \|\| ^19.0.0` |
| `@pictarel/vue` | Vue 3.5.47, Nuxt 4.7.1, Vite 8.4.1, vue-tsc 3.4.0, TypeScript 6.0.3 | `vue ^3.3.0` |
| `@pictarel/svelte` | Svelte 5.60.2, SvelteKit 3.5.0, Vite 8.4.1, svelte-check 4.7.9, TypeScript 6.0.3 | `svelte ^5.0.0` |

Lower bounds inside the declared ranges (React 18.2, Vue 3.3, early Svelte 5) are declared from the APIs used, not tested. TypeScript 7.0 (native port) was not tested: svelte-check 4.7 and SvelteKit 3.5 require TypeScript 6 or 7.1+.

## Limitations

- ES modules only, no CommonJS build.
- Vue with `strictTemplates`: `vue-tsc` checks attributes on components in camelCase, so `data-*` attributes are rejected on any component that does not declare them. Bind them as an object: `<CloseXIcon v-bind="{ 'data-testid': 'close' }" />`. `aria-*`, `class` and `style` work directly.
- The accent can be set per icon (`accent`) or with CSS on `[data-kz-tone="accent"]`; there is no global theme provider.
- The `pulse` animation of the collection rules is not exposed by the components yet.
- Svelte components are compiled by the consumer: the package follows the app's Svelte version and settings, and root imports cost build time (see above).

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

## Portal

The portal (`site/`, see [portal.md](portal.md)) reads only generated data:

- `@pictarel/svg/registre/icons.json` for search: name, concept, family, English and French labels, keywords, synonyms, related (semantic neighbours), lookalikes (icons that only look alike), accent, bold, fingerprint;
- `@pictarel/svg/families.json` and `index.json` for navigation;
- the component name is derived, never stored: `componentName(name)` from `@pictarel/core`;
- per icon, the page shows the SVG, the import line for each package (`import { XIcon } from '@pictarel/react'`), the deep import path, accent and bold availability, and the close pairs from `catalog/policy.json`;
- meanings and usage notes are bilingual for the 1 240 concepts; the portal shows the page language first and the other language beside it, never drops one.
