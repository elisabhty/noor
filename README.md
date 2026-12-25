# Noor — Coran Widgets

App iPhone (React, Tailwind, Capacitor) avec des widgets natifs, la Dynamic Island, Siri et un réveil de Fajr.
Mascotte : Noor, une petite lanterne dont la lumière suit la journée.

Version web de démonstration : https://elisabhty.github.io/noor/

## Ce que Noor sait faire

- **Plusieurs lieux, plusieurs fuseaux.** 28 000 villes. Chaque heure s'affiche dans le fuseau de son lieu. Quand le téléphone
  change de fuseau, Noor et ses widgets suivent. Carte du jour et de la nuit, bon moment pour appeler un proche, prières en vol.
- **Le bon geste au bon moment.** Une trentaine de règles (`src/data/moments.json`), avec leur source : prière en cours, iftar,
  souhour, Al-Kahf, jours blancs, dix dernières nuits, jeûnes à rattraper… Ce que tu masques s'efface, ce que tu utilises remonte.
- **Demande à Noor.** Une question en français ou en anglais : une heure, une ville, une date, ou un ressenti. Noor calcule, ou
  montre un passage du Coran ; elle n'écrit jamais de texte religieux. Une phrase qui dit un danger ouvre une ligne d'écoute.
- **Apprendre à prier.** « Ma première prière » en sept étapes, ablutions au lavabo, prière guidée geste par geste (debout ou assis,
  selon ton école, en voyage), qui avance toute seule. Un compteur de rak'at qui sent les prosternations avec le capteur de l'iPhone.
- **Le mot de ta prière.** Un mot à écouter dans la prochaine prière, dans l'app et en widget. Il revient à la prière suivante, puis
  de plus en plus tard. Noor calcule la part de tes cinq prières que tu comprends (`src/lib/salah.js`) : dix mots en font plus de la moitié.
- **La voix des miens.** Un proche récite, et c'est sa voix qu'on entend en apprenant. Un fichier à envoyer, aucun serveur.
- **J'ai un doute.** Treize réponses courtes, avec leur source et ce qui change selon les écoles. Pour un avis religieux, Noor renvoie à
  un imam et garde la question.
- **Des heures justes.** Méthode choisie selon le pays parmi 24, et « Caler sur ma mosquée » qui retrouve l'angle suivi.
- **Tout reste sur le téléphone.** Aucun compte, aucun serveur.

## Où trouver quoi

| Partie | Où |
| --- | --- |
| Écrans et feuilles | `src/screens/`, `src/sheets/` |
| Le cerveau (heures, fuseaux, moments, versets, questions) | `src/lib/` |
| Règles, méthodes, couleurs du ciel, versets | `src/data/` |
| Le même cerveau en Swift | `ios/App/Shared/` |
| Widgets, Dynamic Island, Centre de contrôle | `ios/App/NoorWidgets/`, `ios/App/Common/` |
| Rappels, réveil, Siri, boussole, pont avec la page | `ios/App/App/` |
| Contrôles sur simulateur (hors de l'app) | `ios/Checks/`, `scripts/ios-check.sh` |

L'app et les widgets lisent les mêmes fichiers de `src/data/` et font les mêmes calculs, l'une en JavaScript, les autres en Swift.
`tests/parity` compare les deux sur des milliers de lieux et de dates.

## Lancer

```bash
npm install
npm run dev                # dans le navigateur
npm run ios && npm run open   # données, textes, page web, puis Xcode
```

Dans Xcode, une seule fois : choisis ton équipe dans *Signing & Capabilities* pour les cibles **App** et **NoorWidgets**. Les deux
doivent garder la capacité **App Groups** avec `group.com.hormend.noor`. Il faut Xcode 27 ; l'app marche à partir d'iOS 17
(Centre de contrôle : iOS 18, réveil : iOS 26, widget pleine page : iOS 27).

Pour essayer une date, un fuseau ou une taille de texte dans le navigateur : `?t=2027-02-18T16:40&tz=Africa/Casablanca&text=1.5`,
et `#world`, `#ask`, `#place/…` pour ouvrir une feuille.

## Vérifier

```bash
npm test            # heures publiées, fuseaux, moments, questions, reprise des données de la version 1
npm run test:swift  # app et widgets répondent pareil (demande Swift)
```

À la demande, GitHub (onglet *Actions*, « iOS ») compile l'app avec Xcode 27, dessine tous les widgets, puis fait l'accueil
et pose de vrais widgets sur des iPhone simulés (iOS 18 et iOS 26). Les images sont dans les pièces jointes `galerie`, `essai-18` et `essai-26`.

## TestFlight

Onglet Actions > TestFlight > Run workflow. Secrets du dépôt : `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (les mêmes que NIDOO).
L'appli doit exister dans App Store Connect avec l'identifiant `com.hormend.noor`. Le premier envoi crée cet identifiant chez Apple.
Chaque envoi révoque les anciens certificats de développement « Created via API » : ne pas lancer Noor, Pom et NIDOO en même temps.
Depuis un Mac : `npm run testflight`.

## Changer les données

- `npm run data` : versets (`scripts/build-data.mjs`), carte (`scripts/build-map.mjs`).
- `scripts/build-salah.mjs` (inclus dans `npm run data`) : la prière mot à mot, le lexique, les ablutions, les doutes et leurs sources.
- **Une voix livrée avec l'app** : enregistre un récitant dans « La voix des miens », envoie le fichier, pose-le dans `public/voix.json` et
  passe `BUILT_IN` à `true` dans `src/lib/voices.js`.
- `python3 scripts/xcode-add.py Shared/Fichier.swift app widgets` : ajoute un fichier au projet Xcode sans l'ouvrir.
- `npm run strings` : textes natifs en français et en anglais (`scripts/build-strings.mjs`) ; échoue si un texte n'est pas traduit.
- `python3 scripts/build-cities.py DOSSIER` : villes et fuseaux, à partir des fichiers de GeoNames.
- `npm run assets` : images de la mascotte, à partir de `assets/mascot/`.
- `src/data/zonefixes.json` : changements de fuseau plus récents que les téléphones (Maroc, septembre 2026).

## Paywall

`src/lib/paywall.js` : `live` est à `false`, rien n'est encaissé ni réservé aux abonnés. Prier ne se paie pas : heures, qibla, Coran,
apprentissage et réponses restent gratuits. Noor+ ouvre les proches au-delà du premier, les mots au-delà du dixième et les autres parcours. Avant de l'activer, brancher RevenueCat
et mettre les prix d'App Store Connect.

## Sources et droits

- **La prière, les ablutions et les doutes doivent être relus par un imam avant l'App Store.** Les textes viennent des sources citées dans
  l'app (recoupées avec sunnah.com), les réponses courtes et le lexique sont écrits pour Noor.
- Texte arabe (Uthmani) : Noble Qur'an Encyclopedia (quranenc.com), via le paquet `quran-json`. Les tanwin « ouverts » y sont codés à
  l'ancienne ; `scripts/build-data.mjs` les convertit en codes Unicode officiels, sans rien changer d'autre.
- Traductions : Muhammad Hamidullah (français), Saheeh International (anglais), via `quran-json`. **À régler avant l'App Store :** ce
  paquet signale qu'il n'a pas les droits de redistribution. quranenc.com publie la traduction de Hamidullah, corrigée, avec des conditions de reprise claires (texte inchangé, source et version citées).
- Heures de prière : algorithme de la bibliothèque `adhan` (MIT). Villes et fuseaux : GeoNames (CC BY 4.0). Carte : Natural Earth.
- Police arabe : Amiri Quran (SIL Open Font License). Icônes : Lucide (ISC).
