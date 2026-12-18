# Mystèria — Atelier de Coloriages Mystères

**Mystèria** est une application web au design **Material Expressive 3** qui transforme vos photos (prises à la caméra ou importées), images et dessins en véritables **coloriages mystères** prêts à imprimer ou à colorier directement à l'écran.

> **Application Web Installable (PWA · GitHub Pages)** : [https://jordan64-labs.github.io/mysteria-coloriages-mysteres/](https://jordan64-labs.github.io/mysteria-coloriages-mysteres/)
>
> **Installation sur téléphone & ordinateur (hors-ligne inclus)** :
> - **Android / Chrome / Edge** : ouvrez le lien puis cliquez sur le bouton **Installer** dans l'en-tête (ou le menu du navigateur → *Installer l'application*).
> - **iPhone / iPad (Safari)** : ouvrez le lien, touchez **Partager** puis **Sur l'écran d'accueil**.

## Fonctionnalités

- **Sources flexibles (100 % privé en local)** :
  - Prise de photo en direct via la caméra (caméra avant/arrière + appareil photo natif mobile)
  - Importation par glisser-déposer, sélecteur de fichiers (`JPG`, `PNG`, `WEBP`, `SVG`) ou `Ctrl+V`
  - Optimisation *Photo réelle* vs *Dessin / Illustration*
  - 4 illustrations modèles intégrées pour tester immédiatement
- **Difficulté adaptée à chaque public (avant génération)** :
  - **Tout-petit** *(3–5 ans)* — très grandes zones simples, contours épais, chiffres seuls
  - **Enfant** *(6–9 ans)* — zones claires et fluides
  - **Junior** *(10–14 ans)* — détails équilibrés et léger camouflage mystère
  - **Adulte** *(style Hachette)* — nuances riches, traits fins et découpage camouflage organique
  - **Expert** *(Maître)* — micro-zones détaillées et effet mystère maximal
- **Choix libre du nombre de couleurs (3 à 36)** :
  - Quantification perceptuelle en espace **CIE Lab** (K-Means++)
  - Tri chromatique de la légende et noms de couleurs en français
  - Codes alphanumériques sans lettres ambiguës (style Hachette) ou chiffres seuls
- **4 styles de découpage** :
  - **Organique** (contours vectoriels lissés Chaikin + courbes de camouflage)
  - **Hexagones** (mosaïque nid d'abeilles)
  - **Vitrail** (polygones Voronoi)
  - **Pixel** (grille carrée)
- **Design Material Expressive 3** :
  - Thème dynamique extrait automatiquement de la couleur principale de votre photo + 4 palettes manuelles
  - Mode clair / sombre, formes expressives, morphing des boutons et barre de progression ondulée
- **Coloriage interactif & Exports HD** :
  - Mode **Page Mystère**, mode **Colorier** (guidé ou libre, indice, gomme, annuler, progression) et mode **Comparer** par rideau glissant
  - Export **Imprimer / PDF A4**, **PNG HD (300 DPI)**, **SVG vectoriel** et **Solution PNG**

## Utilisation en local

Nécessite Node.js 20+.

```bash
npm start
```

Puis ouvrez `http://localhost:8080`.

### Lancer les tests du moteur

```bash
npm test
```
