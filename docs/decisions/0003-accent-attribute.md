# 0003. Keep the `data-kz-tone` accent attribute

Status: accepted (phase 1, December 2026)

## Context

Every Registre master that carries an accent marks it with `data-kz-tone="accent"`, a name inherited from the earlier library. Renaming it would change the bytes, and therefore the fingerprints, of 1 057 masters, and break existing integrations that style `[data-kz-tone="accent"]`.

## Decision

Masters keep `data-kz-tone`. The attribute name is a parameter of the collection contract (`contract.toneAttribute`), so a future collection may use another name, and framework packages may expose the accent through their own API.

## Consequences

- Fingerprints and provenance of existing masters stay valid.
- If a neutral name is wanted later, it should be introduced at the distribution level (generated outputs) in a major version, with the masters unchanged.
