---
title: Planned integrations
description: Frameworks prepared in the architecture but not available yet.
order: 5
status: planned
nav: Roadmap
---

None of the integrations below exists today. There is no package, no command and no snippet to use: this page describes what the architecture is prepared for, so that nobody mistakes a plan for a release.

| Integration | Status | Expected approach | Cost |
|---|---|---|---|
| Solid | planned | same shape as React (JSX runtime, `splitProps`) | low |
| Vanilla JS | planned | one module per icon with a `toSvg(props)` string function and a `createElement` helper | low |
| Astro | planned | `.astro` components or an `<Icon name>` component over the SVG package | low |
| Angular | planned | standalone components built with the Angular compiler (ng-packagr) | medium |
| React Native | planned | rendering through `react-native-svg` (`Svg`, `Path`) | medium |

Until then, the [SVG distribution](../svg/) works with any of these stacks: inline the SVG files or use the sprite.

Every new target is generated from the same normalized layers by `@pictarel/core`, verified in a real consumer project, and documented here before it is announced.
