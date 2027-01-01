# 東京 1:1 — Asakusa & Skytree (WebXR, Meta Quest 3)

Un morceau de Tokyo à l'échelle 1:1, environ 2,4 × 1,4 km, à parcourir à pied, en métro et en taxi.

## Jouer sur le Quest 3

La VR dans le navigateur exige une adresse **HTTPS**. Aucun APK ni mode développeur n'est nécessaire.

1. **Avec Vercel** : importer ce dépôt (`vercel.json` est déjà réglé), puis ouvrir l'adresse obtenue dans *Meta Quest Browser*.
2. **Autre hébergeur** : construire le jeu, déposer le dossier `dist/` sur un hébergeur statique HTTPS et ouvrir l'adresse obtenue.
3. **En local par câble USB** (mode développeur et `adb` requis) :
   `npm i && node build.mjs --serve`, puis `adb reverse tcp:8080 tcp:8080`, et ouvrir `http://localhost:8080` dans le casque.

Appuyer sur **Entrer en VR**. Jouer debout ou assis.

## Commandes

| | Quest (Touch) | Ordinateur |
|---|---|---|
| Marcher / courir | stick gauche / clic du stick | ZQSD ou WASD / Maj |
| Tourner | stick droit gauche-droite | souris |
| Se téléporter | stick droit vers l'avant, relâcher | – |
| Utiliser | viser + gâchette | E |
| Attraper / lâcher | grip | F |
| Boire, manger | porter à la bouche | C |
| Téléphone (taxi, destinations, heure, confort) | X ou Y | P ou Tab |

Mains nues : pincer pour utiliser ou attraper, maintenir le pincement pour viser une téléportation.

Options d'adresse : `?t=day|gold|night` (heure), `?fb=0.8` (résolution VR réduite si l'image saccade), `?q=0|1|2` (qualité du rendu).

## Qualité du rendu

| `?q=` | Nom | Contenu |
|---|---|---|
| 0 | fluide | sans relief ni lumière volumétrique |
| 1 | casque (par défaut sur Quest et mobile) | matières avec relief, lumière volumétrique légère, reflets |
| 2 | ultra (par défaut sur ordinateur) | relief plus fin, volumétrie plus précise, et hors VR : HDR, occlusion ambiante, halo lumineux, grain |

Aussi réglable dans Téléphone → Confort → Rendu. En VR, les effets plein écran du mode ultra sont toujours désactivés.

## Ce qui est exact, ce qui ne l'est pas

- **Exact (données cartographiques)** : position et emprise des bâtiments, rues, Sumida, konbini, Don Quijote, temple, Skytree.
- **Dimensions publiées** : Kaminarimon, Hōzōmon, pagode, Hondō, Skytree (634 m ; ponts à 350 et 450 m).
- **Inventé** : façades, enseignes, intérieurs et rayonnages. Une partie des hauteurs est estimée.
- **Simplifié** : le métro va directement d'Asakusa (A18) à Oshiage (A20) sans desservir Honjo-azumabashi (A19) ; le quai d'Oshiage est décalé d'environ 90 m ; le train Tobu est décoratif ; Solamachi n'a que sa galerie, son grand escalier et le 4F.
- **Non testé sur un casque physique** : seulement avec un émulateur WebXR de Quest 3.

## Construire

`npm i && node build.mjs` génère `dist/`. Les scripts de `pipeline/` refont les données et les polices ; `people.sh`, `6_textures.py` et `7_statue*` refont les personnages, les matières et les statues à partir des sources citées plus bas ; relancer `4_fonts.py` si de nouveaux caractères japonais sont ajoutés.

## Crédits

Cartographie © contributeurs OpenStreetMap et Overture Maps Foundation (ODbL). Polices sous licence OFL. three.js (MIT). Personnages et statues : dérivés de MakeHuman (CC0), via le paquet npm `ara3d-data`. Matières : photos Poly Haven et ambientCG (CC0) et synthèse maison. Bâtiments, objets et sons sont générés par le code. Les noms commerciaux appartiennent à leurs propriétaires ; projet non officiel, pour un usage personnel.
