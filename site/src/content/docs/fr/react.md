---
title: React et Next.js
description: Les icônes Pictarel en composants React, pour React 18 et 19, composants serveur et client de Next.js.
order: 2
---

> **Version 0.x.** Sur npm, sous licence MIT. L’API peut encore évoluer avant la version 1.0 ; chaque rupture figure dans le [journal des versions](../../changelog/).

```sh
npm install @pictarel/react
```

Dépendance pair : `react` 18.2+ ou 19. Modules ES uniquement, déclarations TypeScript incluses.

## Utilisation

```jsx
import { ShareIcon, CheckIcon } from '@pictarel/react'

export function Toolbar() {
  return (
    <>
      <ShareIcon />                               {/* décorative, masquée aux technologies d’assistance */}
      <ShareIcon title="Partager" />              {/* informative : role="img", nom accessible */}
      <CheckIcon size={20} color="#15803d" bold />
    </>
  )
}
```

## Imports

| Import | Donne |
|---|---|
| `import { CheckIcon } from '@pictarel/react'` | la collection par défaut (Registre) |
| `import { CheckIcon } from '@pictarel/react/registre'` | Registre explicitement |
| `import CheckIcon from '@pictarel/react/registre/check'` | le module d’une seule icône |

Les trois donnent le même composant et les mêmes octets après tree-shaking : une icône coûte environ 0,7 à 0,9 Ko gzip, chaque icône supplémentaire environ 100 octets. Les imports profonds évitent de lire le barrel et accélèrent serveurs de développement et tests.

## Propriétés

`size` (24 par défaut), `color`, `accent` (seulement sur les icônes à calques d’accent), `bold` (typée seulement sur les icônes dessinées pour cela), `title`. Les autres attributs, `className` et `ref` vont sur le `<svg>` racine ; les enfants sont rendus après les calques.

```jsx
<ShareIcon accent="#e11d48" />
<CloseXIcon className="dismiss" aria-label="Fermer" />
```

## Next.js

Les composants n’ont pas d’état client : ils s’affichent aussi bien dans les composants serveur que client, et se prérendent en un HTML identique au SVG maître. Aucun `"use client"` n’est nécessaire pour afficher une icône.
