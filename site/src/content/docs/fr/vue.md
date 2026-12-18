---
title: Vue et Nuxt
description: Les icônes Pictarel en composants Vue 3, rendus côté serveur par Nuxt.
order: 3
---

> **Version 0.x.** Sur npm, sous licence MIT. L’API peut encore évoluer avant la version 1.0 ; chaque rupture figure dans le [journal des versions](../../changelog/).

```sh
npm install @pictarel/vue
```

Dépendance pair : `vue` 3.3+. Modules ES uniquement, déclarations TypeScript incluses.

## Utilisation

```vue
<script setup lang="ts">
import { ShareIcon, CheckIcon } from '@pictarel/vue'
</script>

<template>
  <ShareIcon />                                <!-- décorative -->
  <ShareIcon title="Partager" />               <!-- informative : role="img", nom accessible -->
  <CheckIcon :size="20" color="#15803d" bold />
</template>
```

Nuxt : importez les composants là où vous les utilisez, comme ci-dessus. Ils sont rendus côté serveur par `nuxt build` et `nuxt generate`.

## Imports

| Import | Donne |
|---|---|
| `import { CheckIcon } from '@pictarel/vue'` | la collection par défaut (Registre) |
| `import { CheckIcon } from '@pictarel/vue/registre'` | Registre explicitement |
| `import CheckIcon from '@pictarel/vue/registre/check'` | le module d’une seule icône |

## Propriétés

`size` (24 par défaut), `color`, `accent`, `bold`, `title`. Les autres attributs passent au `<svg>` racine ; le slot par défaut est rendu après les calques.

Avec `vue-tsc` et `strictTemplates`, liez les attributs `data-*` sous forme d’objet :

```vue
<CloseXIcon v-bind="{ 'data-testid': 'close' }" />
```
