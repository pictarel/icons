---
title: Documentation développeur
description: Utiliser les icônes Pictarel en fichiers SVG ou en composants React, Vue et Svelte.
order: 0
nav: Vue d’ensemble
---

Pictarel livre un dessin par icône et plusieurs façons de l’utiliser. Chaque paquet est généré à partir des mêmes maîtres normalisés : une icône s’affiche à l’identique en HTML, React, Vue et Svelte.

> **Version 0.x.** Sur npm, sous licence MIT. L’API peut encore évoluer avant la version 1.0 ; chaque rupture figure dans le [journal des versions](../changelog/).

## Choisir une distribution

| Vous travaillez avec | Utilisez | Page |
|---|---|---|
| HTML, CSS, tout langage de gabarit, outils de design | `@pictarel/svg` | [SVG](../docs/svg/) |
| React, Next.js | `@pictarel/react` | [React](../docs/react/) |
| Vue, Nuxt | `@pictarel/vue` | [Vue](../docs/vue/) |
| Svelte 5, SvelteKit | `@pictarel/svelte` | [Svelte](../docs/svelte/) |
| Solid, JS natif, Astro, Angular, React Native | pas encore disponible | [Feuille de route](../docs/roadmap/) |

## La même API partout

| Propriété | Par défaut | Effet |
|---|---|---|
| `size` | `24` | largeur et hauteur |
| `color` | couleur du texte | définit `color` sur le SVG ; les calques peignent en `currentColor` |
| `accent` | `color` | couleur des calques marqués `data-kz-tone="accent"` ; ignorée sur les icônes sans accent |
| `bold` | `false` | trait plus épais (2,25) sur les 10 icônes dessinées pour cela ; ignorée ailleurs |
| `title` | aucun | nom accessible : l’icône reçoit `role="img"` |

Le nom du composant est le nom de l’icône en PascalCase suivi de `Icon` : `git-branch` devient `GitBranchIcon`. Chaque fiche du catalogue donne les lignes d’import exactes.

## Accessibilité

Les icônes sont décoratives par défaut (`aria-hidden="true"`). Donnez un `title` quand l’icône porte seule le sens, par exemple un bouton sans texte visible.

## Noms, sens et stabilité

Les noms d’icônes sont des identifiants permanents issus du catalogue sémantique. Chaque concept a un libellé anglais et un libellé français, un sens, une note d’usage, des mots-clés et des concepts voisins ; la recherche du portail les utilise tous.
