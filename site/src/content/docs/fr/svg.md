---
title: SVG
description: Un fichier SVG par icône, un sprite de symboles et des métadonnées JSON, pour HTML, CSS et toute chaîne d’outils.
order: 1
---

`@pictarel/svg` est la distribution native : les maîtres canoniques à l’octet près, un sprite et les métadonnées dont sont générés les paquets de frameworks et ce portail.

> **Préversion, pas sur npm.** Téléchargez les fichiers depuis le catalogue (« Télécharger le maître ») ou construisez le paquet depuis le dépôt avec `npm run build`.

```sh
# commande future, pas encore disponible
npm install @pictarel/svg
```

## Contenu

| Export | Contenu |
|---|---|
| `@pictarel/svg/registre/<name>.svg` | un SVG par icône : 1 250 maîtres et 2 miroirs générés |
| `@pictarel/svg/registre/sprite.svg` | chaque icône en `<symbol id="pictarel-registre-<name>">` |
| `@pictarel/svg/registre/icons.json` | noms, familles, libellés anglais et français, sens, usage, mots-clés, concepts voisins, indicateurs d’accent et de graisse, SHA-256 |
| `@pictarel/svg/registre/nodes.json` | calques normalisés et contrat de rendu |
| `@pictarel/svg/families.json`, `index.json` | familles et collections |

## En HTML

```html
<!-- en image : couleurs figées, la page ne peut pas les modifier -->
<img src="/icons/share.svg" alt="Partager" width="24" height="24">

<!-- depuis le sprite : suit la couleur du texte -->
<svg width="24" height="24" aria-hidden="true"><use href="/icons/sprite.svg#pictarel-registre-share"/></svg>
```

Le SVG en ligne et le sprite héritent de la couleur du texte. Un `<img>` non : réservez-le aux cas où le rendu par défaut convient.

## Calques d’accent

Les calques marqués `data-kz-tone="accent"` portent l’accent fonctionnel d’un dessin. Ils peignent en `currentColor` comme le reste ; recolorez-les en CSS quand le SVG est en ligne ou vient du sprite :

```css
.toolbar [data-kz-tone="accent"] { color: var(--brand, currentColor); }
```

## Format des maîtres

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">
  <path data-kz-tone="accent" d="…" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round"/>
</svg>
```

Les maîtres ne contiennent que des éléments `svg` et `path`, une géométrie numérique et une peinture `currentColor` : aucun script, aucun style, aucune référence externe, aucune image matricielle. Les [conventions graphiques](../../guide/) donnent le contrat complet.

## SVG personnalisé

Le terrain d’essai de chaque fiche exporte un SVG personnalisé (taille, couleurs, graisse). Il est généré à partir des mêmes calques mais **ce n’est pas le maître** : gardez le maître comme source de vérité et régénérez vos fichiers personnalisés quand la collection évolue.
