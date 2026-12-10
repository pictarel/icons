# English catalog: review notes

The catalog is bilingual. Every concept carries `labels`, `meaning`, `usage`, `keywords`
and `synonyms` in English and French; `pictarel check` refuses a concept that misses one
locale (`packages/core/src/verify.mjs`). French texts were written first and are the
reference: they were never replaced or reworded. English labels, meanings and usages were
written from the French text, in US English, in the same imperative register.

`usage` repeats `meaning` in both languages today. The two fields stay separate so that a
later review can give usage notes their own wording.

## Conventions

- US spelling (color, center, favorite, theater). Concept identifiers are permanent and keep
  their historical spelling (`theatre-masks`, `cheque`).
- Labels name the object or the action as an interface would show it; meanings start with a
  verb, like the French.
- Acronyms keep their usual case: API, DNS, USB, QR code, AC/DC, IV, AND/OR/XOR gates.

## Points for a human review

Terms below are correct translations of the French, but the English word carries a nuance
that a domain reviewer should confirm. None of them changes the meaning of a drawing.

| Concept | English label | Question |
|---|---|---|
| `cheque` | Cheque | British spelling kept on purpose: "Check" would collide with the `check` (confirm) label. |
| `football` | Soccer ball | US label for association football; British readers expect "Football". |
| `rail-sleeper` | Railroad tie | US term; "Sleeper" is the British term used by the identifier. |
| `credit-card` | Bank card | French "carte bancaire" covers debit and credit cards; the identifier says credit. |
| `deposit` | Down payment | French "acompte" (advance on an order), not a bank deposit. |
| `depreciation` | Depreciation | French "amortissement" also covers amortization of intangible assets. |
| `payment` | Payment received | French "encaissement": the receiving side of a payment. |
| `review-scale` | Arbitration | French "arbitrage": a decision between options, not legal arbitration. |
| `signature-hmac` | HMAC signature | **Resolved (phase 4)**: "Cryptographic signature", then "Integrity signature", both read as a public-key signature. "HMAC signature" is the term used by webhook providers and names the shared-key mechanism; the English meaning says it is not a public-key digital signature. **Open for the owners**: the French label "Signature cryptographique" has the same ambiguity; proposed "Signature HMAC" (French labels are only changed by an owner decision). |
| `single-sign-on` | Single sign-on | French label says "connexion fédérée"; federation and SSO overlap but are not identical. |
| `session-closed-door` | Account closure | The meaning covers both a closed account and an ended session. |
| `hash-reference` | Identifier | Generic label for a readable object identifier (short hash). |
| `flag-golive` | Milestone flag | Distinct from `milestone` (Project milestone); both mark milestones. **Phase 4.1**: the English usage now says "Go-live" for a launch and points to Project milestone for calendar events; the two concepts are linked as a comparison. **Open for the owners**: French "Mise en service" for a launch (label kept as "Jalon" until the existing uses are checked). |
| `tap-and-die` | Thread tapping | French "taraudage" names internal threading only. |
| `caliper` | Vernier caliper | French "pied à coulisse" also covers dial and digital calipers. |
| `hydropower` | Hydroelectric dam | **Resolved (phase 4)**: was "Dam". The drawing shows a dam wall, the water and two penstocks (accent); "Hydroelectric dam" names both the drawing and the concept. French "Barrage" unchanged. |
| `fire` | Flame | French label "flamme"; the meaning is a fire on an incident map. |
| `iv-drip` | IV bag | Medical term to confirm with a clinical reviewer (bag vs drip set). |
| `audio-crossfade`, `cross-dissolve` | Audio crossfade, Video cross-dissolve | Both are "fondu enchaîné" in French (acknowledged homonym). **Phase 4.1**: the English label names the medium ("Video cross-dissolve"), each usage points to the other, and they are linked as a comparison. **Open for the owners**: French labels "Fondu enchaîné audio" and "Fondu enchaîné vidéo", keeping "fondu enchaîné" as a search term for both. |

## Phase 4.1 review (art review of 2026-12-10)

English text only; every French field is unchanged. Changes follow the editorial recommendations of the art review, approved in principle by the owners.

- `book-docs` / `book-open`: the drawings now differ (closed manual with a bookmark, open book). English usage gives the command wording "Read the documentation" and "Read the chapter".
- `shipment` / `truck`: the shipment drawing is now a parcel on its way. English usage gives "Track delivery" and "Road freight"; "Truck" stays for vehicle inventories. Linked as a comparison.
- `redo` (generated mirror): help wording "Restore the edit that was undone"; the keyword "repeat" is removed, because a repeat command is a different action. Identifier and generated status unchanged.
- `refresh-sync-ccw` (generated mirror): catalog label kept; interface text "Refresh"; "reverse sync" is reserved for products that really reverse the data flow.
- Sensitive families (refund, payment-cancel, payout-withdraw, passkey, api-key, authenticator-app, biometric-iris, face-scan, heart-organ, test-tube, backup, replication, server-region): English usage notes now say the moment, the beneficiary or the neighbouring concept to use instead.
- Relations: 750 concepts already typed a graphic neighbour as `visual-neighbour`; a target typed only that way is now published under `lookalikes` in `icons.json` and shown under "Graphically close" on the portal, never as a related concept. Retyped in this pass: blood-drop/test-tube (a software test is not a laboratory neighbour; blood-drop is now related to specimen-slide), shipment/sdk-package, authenticator-app/mobile-money (now related to passkey), flag-golive/settings, audio-crossfade/mail-envelope, cross-dissolve/unsubscribe.
- Proposed French wording, for an owner decision (not applied): "Consulter la documentation" / "Lire le chapitre", "Suivre la livraison" / "Transport routier", "Rembourser le payeur", "Annuler avant paiement", "Reverser au bénéficiaire", "Biométrie iris" where an eye show/hide control is nearby.
- Legal code vs book-docs: the art review asks to compare the two manuals; no change, kept for the next catalog review.

## French wording decided by the owners (0.1.0-rc.3)

Proposed after the 2026-12-10 art review, **decided and applied in 0.1.0-rc.3**. The owners chose, where the table offered a choice or where they adjusted it: flag-golive "Mise en service"; signature-hmac "Code d'authentification HMAC", with the exact English term "Message authentication code (HMAC)"; biometric-iris "Reconnaissance de l'iris"; redo "Rétablir"; refresh-sync-ccw: interface text "Actualiser". Every other row was approved as proposed. Labels, descriptions (`meaning`) and usage recommendations stay distinct: a usage text gives the recommendation, not the description again.

The refresh-sync-ccw catalog label stays "Actualiser, sens antihoraire", like the English "Refresh, counterclockwise": a mirror never shows its source's label as its own, and the decision is carried by its usage text ("Libellé d'interface : « Actualiser »").

Table as proposed (current French = before rc.3):

| Identifier | Field | Current French | Proposed French | Reason |
|---|---|---|---|---|
| `audio-crossfade` | label | Fondu enchaîné | Fondu enchaîné audio | Same French label as `cross-dissolve`; the English already names the medium. "fondu enchaîné" stays a keyword of both. |
| `cross-dissolve` | label | Fondu enchaîné | Fondu enchaîné vidéo | Same as above. |
| `flag-golive` | label | Jalon | Fanion de jalon (generic) or Mise en service (if every use is a launch) | "Jalon" is too close to `milestone` ("Jalon de projet"); the choice depends on how the icon is used. |
| `signature-hmac` | label | Signature cryptographique | Signature HMAC | "Signature cryptographique" reads as a public-key signature; HMAC is a shared-secret integrity check (English fixed in phase 4). |
| `signature-hmac` | usage | Identifier la signature d'intégrité d'une requête ou d'un événement. | Identifier la signature HMAC d'une requête ou d'un événement : contrôle d'intégrité et d'authenticité par clé secrète partagée, distinct d'une signature numérique à clé publique. | Same reason, in the usage text. |
| `redo` (mirror) | label | Rétablir la dernière modification | Rétablir | Short command name, as for Annuler; the long form moves to the help text. |
| `redo` (mirror) | usage | À associer à Annuler dans les éditeurs et les barres d'historique. | À associer à Annuler dans les éditeurs et les barres d'historique. Texte d'aide : « Rétablir la modification annulée ». | Keeps the meaning, avoids "Refaire" (repeat an action). |
| `refresh-sync-ccw` (mirror) | usage | À utiliser quand la rotation inverse a un sens, par exemple une synchronisation inverse ; sinon préférer Actualiser. | À utiliser quand la rotation inverse a un sens ; sinon préférer Actualiser. Libellé d'interface : « Actualiser » ; réserver « synchronisation inverse » aux produits qui inversent réellement le flux de données. | "Synchronisation inverse" promises a data-flow behaviour the icon does not carry. |
| `book-docs` | usage | Ouvrir une documentation de référence ou un manuel. | Ouvrir une documentation de référence ou un manuel. À côté de Livre ouvert, libeller la commande « Consulter la documentation ». | The two drawings now differ; the commands should too. |
| `book-open` | usage | Lire un chapitre dans la liseuse. | Lire un chapitre dans la liseuse. À côté de Documentation, libeller la commande « Lire le chapitre ». | Same pair. |
| `shipment` | usage | Consulter l'acheminement d'une commande physique. | Suivre l'acheminement d'une commande physique. Libellé opérationnel : « Suivre la livraison » ; pour le véhicule, utiliser Camion. | The drawing is now a parcel; the vehicle is `truck`. |
| `truck` | usage | Suivre un transport de fret routier. | Suivre un transport de fret routier. Libellé opérationnel : « Transport routier » ; garder « Camion » dans un inventaire de véhicules. | Same pair. |
| `refund` | usage | Restituer tout ou partie d'un paiement confirmé selon les règles du produit. | Restituer tout ou partie d'un paiement confirmé selon les règles du produit. Libellé : « Rembourser le payeur » ; avant le débit, utiliser Annulation avant paiement. | States the moment and the beneficiary. |
| `payment-cancel` | usage | Permettre au payeur de se retirer avant le débit. | Permettre au payeur de se retirer avant le débit. Libellé : « Annuler avant paiement » ; après un paiement confirmé, utiliser Remboursement. | Same. |
| `payout-withdraw` | usage | Présenter un versement sortant vers le bénéficiaire avec un libellé explicite. | Présenter un versement sortant vers le bénéficiaire. Libellé : « Reverser au bénéficiaire » ; éviter « Retirer » seul. | "Retirer" alone is ambiguous between payer and beneficiary. |
| `biometric-iris` | label | Iris biométrique | Biométrie iris | Names the modality; distinct from an eye drawn for show or hide on the same screen. |

## Phase 4 review

Re-read on 2026-12-10. Two labels were inaccurate and are corrected above (`signature-hmac`, `hydropower`), with an open French proposal for `signature-hmac`. The other rows are deliberate conventions and stay open only for a domain reviewer:

- spelling and regional terms (`cheque`, `football`, `rail-sleeper`): the catalog writes US English, except where a US term would collide with another label;
- French terms wider or narrower than the English one (`credit-card`, `deposit`, `depreciation`, `payment`, `review-scale`, `single-sign-on`, `tap-and-die`, `caliper`, `iv-drip`): the English follows the meaning written in French;
- graphic, not linguistic, ambiguities (`flag-golive` and `milestone`, the close pairs `book-docs`/`book-open` and `shipment`/`truck`, the homonym `audio-crossfade`/`cross-dissolve`) go to the art review dossier, where the drawings can be compared.

The generated mirrors `redo` and `refresh-sync-ccw` have labels of their own in both languages (`collections/registre/drawings.json`), approved in principle by the owners on 2026-12-10. They follow their source's wording ("Undo" and "Redo"; "Annuler la dernière modification" and "Rétablir la dernière modification"); the rendered direction was checked (`refresh-sync` turns clockwise, its mirror counterclockwise). Identifiers, geometry and generated status are unchanged.

## Checks

- `npm test`: every concept has non-empty English and French labels, meanings, usages,
  keywords and synonyms; no English meaning is a copy of the French one; no em dash.
- `pictarel check`: bilingual completeness, unknown locales refused, label collisions per
  locale refused unless recorded in `catalog/policy.json`.
