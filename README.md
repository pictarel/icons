<picture>
  <source media="(max-width: 600px)" srcset="docs/art/cover-narrow.svg">
  <img src="docs/art/cover.svg" width="100%" alt="Icons drawn in two inks. A fingerprint printed in black and white on an emerald field, next to strips of cobalt, violet, raspberry, vermilion and black.">
</picture>

# Pictarel

**1,252 open-source icons for product interfaces, named in English and in French.** The first ink draws. In 1,058 icons, a second one marks the part that acts, in the color you choose. For React, Vue, Svelte and plain SVG, under the MIT license.

[Install](#install) &nbsp;·&nbsp; [Two inks](#two-inks-one-prop) &nbsp;·&nbsp; [Find an icon](#find-an-icon) &nbsp;·&nbsp; [Documentation](#documentation) &nbsp;·&nbsp; [Contribute](#contribute) &nbsp;·&nbsp; [npm](https://www.npmjs.com/org/pictarel)

<br>

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/art/wall-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/art/wall-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/art/wall-dark.svg">
  <img src="docs/art/wall-light.svg" width="100%" alt="A sample of the library, one ink per row: commerce and interface in emerald, development in cobalt, science and media in violet, health and daily life in raspberry, transport and outdoors in vermilion, and a last row printed in a single ink.">
</picture>

<br>

## Install

```sh
npm install @pictarel/react
```

```tsx
import { GitBranchIcon } from '@pictarel/react'

<GitBranchIcon />                          // one ink: the color of the text around it
<GitBranchIcon accent="#00a06a" />         // two inks
<GitBranchIcon size={20} title="Branch" /> // announced by screen readers
```

| Package | Made for | Guide |
|---|---|---|
| `@pictarel/react` | React 18.2+ and 19, Next.js, server components | [React](packages/react/README.md) |
| `@pictarel/vue` | Vue 3.3+, Nuxt | [Vue](packages/vue/README.md) |
| `@pictarel/svelte` | Svelte 5, SvelteKit | [Svelte](packages/svelte/README.md) |
| `@pictarel/svg` | SVG files, a sprite, and the metadata in JSON | [SVG](packages/svg/README.md) |

You ship only the icons you import: ten of them weigh less than 2 KB in a React or Vue bundle, minified and gzipped ([measurements](docs/frameworks.md)).

## Two inks, one prop

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/art/plates-dark.svg">
  <img src="docs/art/plates-light.svg" width="100%" alt="Three plates of the Git branch icon: the branch in the first ink, the new commit alone in the second ink, and both printed together.">
</picture>

An icon is built like a two-color print. One plate holds the drawing; the other holds only the part that acts: the new branch, the clasp, the signal. Set its color with `accent`, or once for a whole interface:

```css
[data-kz-tone="accent"] { color: #00a06a; }
```

Set nothing, and the icon prints whole in the color of the text.

## Find an icon

Every icon has a permanent identifier, a meaning, and keywords in both languages: *lock* and *verrou* lead to the same padlock.

| | Identifier | English | Français | Also found with |
|:-:|---|---|---|---|
| <img src="docs/art/icon-wallet.svg" width="40" height="40" alt=""> | `wallet` | Wallet | Portefeuille | balance, solde |
| <img src="docs/art/icon-git-branch.svg" width="40" height="40" alt=""> | `git-branch` | Git branch | Branche Git | fork, bifurquer |
| <img src="docs/art/icon-stethoscope.svg" width="40" height="40" alt=""> | `stethoscope` | Stethoscope | Stéthoscope | clinical exam, auscultation |
| <img src="docs/art/icon-fingerprint.svg" width="40" height="40" alt=""> | `fingerprint` | Fingerprint | Empreinte digitale | biometrics, biométrie |
| <img src="docs/art/icon-database.svg" width="40" height="40" alt=""> | `database` | Database | Base de données | storage, stockage |

Browse and search the 37 families on the portal, linked in the **About** section of this repository. The same metadata ships as JSON in `@pictarel/svg/registre/icons.json`.

## What you can rely on

- **One hand.** A 24-unit grid, a 1.75 stroke, square caps and round joins. A [strict contract](docs/svg-contract.md) is checked by machine on every drawing.
- **Accessible by default.** An icon is hidden from screen readers until you give it a `title`; then it is an image with a name.
- **Nothing extra.** No dependency, no hook, no generated id. Icons render the same on the server and in the browser.
- **Traceable.** Every drawing has a [provenance record](docs/provenance.md) and a fingerprint, every package is generated from the same masters, and npm releases carry signed provenance.

Before 1.0, the API may still change: every break is announced in the [changelog](CHANGELOG.md), and [the policy](docs/policies.md) says what each version protects.

## Documentation

| Use the icons | Understand the library | Take part |
|---|---|---|
| [Frameworks](docs/frameworks.md) | [Architecture](docs/architecture.md) | [Contributing](CONTRIBUTING.md) |
| [Consuming Pictarel](docs/consumers.md) | [Catalog and metadata](docs/catalog.md) | [Creating icons](docs/icon-guide.md) |
| [Compatibility policy](docs/policies.md) | [SVG contract](docs/svg-contract.md) | [Security](SECURITY.md) |
| [Changelog](CHANGELOG.md) | [Portal](docs/portal.md) | [Code of conduct](CODE_OF_CONDUCT.md) |

## Contribute

Missing an icon? [Request a concept](https://github.com/pictarel/icons/issues/new/choose): describe the need, not the drawing. To propose a drawing, a translation or a fix, start with [CONTRIBUTING.md](CONTRIBUTING.md).

The toolchain has no dependency. With Node.js 22 or later, from a clone:

```sh
npm run check    # catalog, drawings, provenance and packages, as in CI
npm test         # unit, property and pipeline tests
```

## License

[MIT](LICENSE) for the code, the drawings and the metadata. The name and the logo follow [TRADEMARKS.md](TRADEMARKS.md).
