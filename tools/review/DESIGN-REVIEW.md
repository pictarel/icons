# Pictarel Registre : dossier de revue artistique avant publication

Dossier préparé pour la direction artistique (Astra). Il réunit tout ce qu'il faut pour juger, hors du dépôt, les 44 maîtres qui dépassent l'aire optique, les ressemblances relevées avec d'autres bibliothèques et les ambiguïtés qui demandent un regard sur les dessins.

**Ce dossier n'autorise aucun redessin automatique.** Les maîtres du dépôt restent inchangés. Un dessin ne change que par une nouvelle remise, validée par le contrat (`pictarel validate --strict`) puis importée (`pictarel import`) ; son historique est conservé dans la provenance.

## Contenu

| Élément | Rôle |
|---|---|
| `svg/` | les 44 maîtres, octet pour octet, et `SHA256SUMS` (empreintes identiques à celles du dépôt) |
| `contract/` | `optical-area.json` (suivi des 44 cas), le contrat SVG, le guide de dessin, le profil du Registre (`registre-contract.json` : grille 24, trait 1,75, extrémités carrées, jonctions arrondies, aire vivante 2..22, aire optique 1..23) |
| `measurements.json`, `measurements.md` | les dépassements mesurés côté par côté, la symétrie, la part de courbes du tracé, une première lecture |
| `proofs/` | une épreuve par icône et par thème : 16, 20, 24 et 32 px à l'échelle 1 (pixels réels), plus la vue 24 px agrandie x8 avec l'aire optique (orange) et l'aire vivante |
| `neighbours/` | chaque icône avec ses concepts liés et sa famille, à 16, 24 et 32 px |
| `overview--light.png`, `overview--dark.png` | planche des 44 à 24 px |
| `resemblance/`, `resemblance.json` | les cas de ressemblance retenus, côte à côte avec les icônes tierces les plus proches, et les licences de ces bibliothèques |
| `ambiguities/` | paires proches, homonymes, sens qui se recouvrent, miroirs générés : à comparer visuellement |

## Comment lire les dépassements

L'aire optique (1..23) est une limite de confort, pas une faute : le contrat refuse seulement un tracé qui sort de la grille. Les 44 avertissements sont conservés tels quels en attendant votre décision. Pour chaque cas, `measurements.md` propose une première lecture automatique, à confirmer à l'œil :

- **Compensation optique probable** : forme ronde ou à pointe, dépassement symétrique et faible (jusqu'à 0,25). Un cercle doit déborder légèrement pour paraître de même taille qu'un carré ; c'est une exception justifiée.
- **Dépassement d'un seul côté** : souvent un décentrage. À comparer avec les voisins dans `neighbours/`.
- **Dépassement marqué** (0,5 ou plus) : risque de bord rogné ou d'aplat collé au cadre à 16 px. Regarder l'épreuve 16 px en clair et en sombre.
- **Forme droite, symétrique** : la question est le gabarit. Si l'icône paraît plus grande que ses voisines dans `neighbours/`, c'est un défaut ; si elle tient la même masse visuelle, c'est une exception.

Pour trancher entre défaut et exception, trois questions suffisent généralement :

1. À 24 px, à côté de ses voisines, l'icône paraît-elle de la même taille ?
2. À 16 px, un trait touche-t-il le bord ou se fond-il avec l'anticrénelage ?
3. Le dépassement sert-il la lecture (pointe de flèche, cercle) ou résulte-t-il d'un placement ?

Décision attendue par cas, à reporter dans `optical-area.json` (champ `status`) : `accepted-optical-exception`, `redraw` (avec la raison), ou `keep-pending`.

## Ressemblances

La mesure compare des pixels : une icône du Registre est rendue comme chaque icône de neuf bibliothèques ouvertes (Lucide, Tabler, Phosphor, Heroicons, Feather, Remix Icon, Bootstrap Icons, Iconoir, Material Symbols), puis les recouvrements sont mesurés. Méthode et seuils : `resemblance.json`.

- **Convention partagée** : plusieurs bibliothèques dessinent la même forme (plus, coche, flèches, loupe). Rien à faire : c'est le symbole.
- **Ressemblance marquée** : une seule source très proche, sur une forme qui n'est pas une convention. À examiner : si le dessin a été fait d'après cette source, il faut le redessiner.

Un score faible ne prouve pas l'originalité, un score élevé ne prouve pas la copie : la décision vous revient, avec un avis juridique pour les cas de marque (logos, moyens de paiement, réseaux sociaux).

## Ambiguïtés

`ambiguities/` regroupe les cas où le sens est clair dans le catalogue mais où les dessins peuvent se confondre : `book-docs` et `book-open`, `shipment` et `truck`, `audio-crossfade` et `cross-dissolve`, `flag-golive` et `milestone`, et les deux miroirs générés (`redo`, `refresh-sync-ccw`), qui ont reçu des libellés propres en attente de validation.

## Retour

Pour chaque icône à redessiner : l'identifiant, la raison, et la nouvelle remise sous forme de lot (fichiers `<id>.svg` conformes au contrat). La remise passe par la validation stricte puis l'import ; elle remplace le maître et l'ancienne version reste dans `revisions[]` de la provenance.
