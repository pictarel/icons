---
title: Svelte et SvelteKit
description: Les icônes Pictarel en composants Svelte 5, prérendus par SvelteKit.
order: 4
---

> **Version 0.x.** Sur npm, sous licence MIT. L’API peut encore évoluer avant la version 1.0 ; chaque rupture figure dans le [journal des versions](../../changelog/).

```sh
npm install @pictarel/svelte
```

Dépendance pair : `svelte` 5. Le paquet livre des sources `.svelte` compilées par votre application.

## Utilisation

```svelte
<script>
  import ShareIcon from '@pictarel/svelte/registre/share'
  import CheckIcon from '@pictarel/svelte/registre/check'
</script>

<ShareIcon />                                <!-- décorative -->
<ShareIcon title="Partager" />               <!-- informative : role="img", nom accessible -->
<CheckIcon size={20} color="#15803d" bold />
```

## Imports

| Import | Donne |
|---|---|
| `import CheckIcon from '@pictarel/svelte/registre/check'` | un composant (recommandé) |
| `import { CheckIcon } from '@pictarel/svelte'` | la collection par défaut (Registre) |
| `import { CheckIcon } from '@pictarel/svelte/registre'` | Registre explicitement |

**Préférez les imports profonds.** Le résultat de production est le même, environ 1 Ko gzip pour une icône, mais avec un import racine la compilation traite chaque fichier `.svelte` cité par le barrel : mesuré entre 1,6 et 2,8 s pour une icône, contre 25 à 65 ms avec un import profond.

## Propriétés

`size` (24 par défaut), `color`, `accent`, `bold`, `title`. Les autres propriétés vont au `<svg>` racine ; un snippet `children` est rendu après les calques.
