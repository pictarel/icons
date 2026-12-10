---
title: Intégrations prévues
description: Frameworks préparés dans l’architecture mais pas encore disponibles.
order: 5
status: planned
nav: Feuille de route
---

Aucune des intégrations ci-dessous n’existe aujourd’hui. Il n’y a ni paquet, ni commande, ni extrait à utiliser : cette page décrit ce à quoi l’architecture est préparée, pour qu’aucun plan ne soit pris pour une version publiée.

| Intégration | Statut | Approche prévue | Coût |
|---|---|---|---|
| Solid | prévu | même forme que React (runtime JSX, `splitProps`) | faible |
| JS natif | prévu | un module par icône avec une fonction `toSvg(props)` et un utilitaire `createElement` | faible |
| Astro | prévu | composants `.astro` ou composant `<Icon name>` sur le paquet SVG | faible |
| Angular | prévu | composants autonomes compilés par le compilateur Angular (ng-packagr) | moyen |
| React Native | prévu | rendu via `react-native-svg` (`Svg`, `Path`) | moyen |

En attendant, la [distribution SVG](../svg/) fonctionne avec chacune de ces piles : intégrez les fichiers SVG en ligne ou utilisez le sprite.

Chaque nouvelle cible est générée à partir des mêmes calques normalisés par `@pictarel/core`, vérifiée dans un vrai projet consommateur et documentée ici avant d’être annoncée.
