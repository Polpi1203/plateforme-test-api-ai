# Labo API · la tournée des clients romands

**Neuf clients ont branché une IA, et rien ne marche.** Vous êtes l’équipe IA d’une agence de Lausanne. Votre camionnette fait la tournée, de Bulle à Genève, sur une carte 3D de la Suisse romande. Chez chaque client, une vraie requête à l’API d’OpenAI est cassée ou trop chère : vous la réparez, vous l’envoyez, les voyants passent au vert, les étoiles tombent, et le classement de la classe s’affiche en direct.

Vous apprenez en réparant : la requête, la clé, les codes d’erreur, le modèle sans mémoire, les jetons et le prix, l’extraction de factures, la décision avec un seuil, les outils, la boucle d’un agent, la recherche dans les documents. Le nom de la notion arrive **après** la réussite.

Brevet fédéral en intelligence artificielle (BFIA) · Module 2.

---

## Démarrer en 2 minutes (sans rien installer)

[![Ouvrir dans GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Polpi1203/plateforme-test-api-ai?quickstart=1)

1. Connectez-vous à votre compte GitHub (créez-en un sur [github.com](https://github.com/signup) si besoin, c’est gratuit).
2. Cliquez sur le bouton **Open in GitHub Codespaces** ci-dessus, puis sur **Create codespace**.
3. Attendez une à deux minutes : un éditeur de code s’ouvre dans votre navigateur, et le labo se lance tout seul dans le terminal du bas.
4. Le labo s’ouvre dans un nouvel onglet. S’il ne s’ouvre pas : en bas, onglet **PORTS**, ligne **Labo (3000)**, cliquez sur l’icône du globe.
5. Dans le labo, cliquez sur **Clé API** (en haut à droite) et collez la clé donnée par l’enseignant.

C’est tout. Choisissez un nom de joueur, et cliquez sur **Y aller**.

> Un Codespace, c’est un ordinateur prêté par GitHub, dans le navigateur. Le compte gratuit en offre largement assez pour ce labo. Quand vous avez fini : menu ☰ en haut à gauche → **Codespaces** → **Stop Current Codespace**.

## Ou sur votre ordinateur

Il faut seulement [Node.js](https://nodejs.org) (version 20 ou plus : prenez la version « LTS »).

```bash
git clone https://github.com/Polpi1203/plateforme-test-api-ai.git
cd plateforme-test-api-ai
npm start
```

Puis ouvrez [http://localhost:3000](http://localhost:3000).

Pas de Git ? Bouton vert **Code** → **Download ZIP** sur cette page, dézippez, ouvrez un terminal dans le dossier et tapez `npm start`.

Aucune autre installation : le labo n’utilise aucune bibliothèque externe.

---

## La clé API

La clé prouve à OpenAI qui paie l’appel. Deux façons de la donner au labo :

- **Dans le labo** (le plus simple) : bouton **Clé API** en haut à droite. Elle reste dans votre navigateur.
- **Dans un fichier `.env`** : copiez `.env.exemple` en `.env` et collez la clé après `OPENAI_API_KEY=`. Les petits programmes du dossier `exemples/` la lisent là.

**Une clé ne va jamais dans le code, ni sur GitHub.** Le fichier `.env` est dans `.gitignore` : Git l’ignore, il ne part jamais. Une clé publiée par erreur est trouvée et utilisée par des robots en quelques minutes.

---

## Le jeu

| | Où, chez qui | Panne | Ce que vous réparez | Ce que vous apprenez |
|---|---|---|---|---|
| 1 | Bulle, Garage des Alpes | **Allô ?** | Une requête écrite à la main, avec trois erreurs | Verbe, adresse, clé, corps ; lire un message d’erreur |
| 2 | Gruyères, Auberge du Château | **Le mot de passe** | Le wifi : le modèle doit répondre un texte exact, 3 fois de suite | Un modèle ne répond pas toujours pareil ; la consigne |
| 3 | Montreux, cabinet dentaire | **L’amnésique** | L’assistant a oublié le rendez-vous de la patiente | Le modèle ne se souvient de rien : on renvoie toute la conversation |
| 4 | Vevey, chocolaterie | **Le radin** | Une petite question qui coûte beaucoup trop cher | Jetons, réflexion, taille du modèle : ce qui fait le prix |
| 5 | Fribourg, fiduciaire | **La facture** | Extraire 6 champs d’une facture PDF, juste, 3 fois | Le format imposé (schéma JSON) |
| 6 | Fribourg, fiduciaire | **Le piège** | Une facture sans IBAN, et le modèle en invente un | Autoriser « vide » plutôt que l’invention |
| 7 | Auvernier, domaine viticole | **Le trieur** | Trier 10 e-mails de la cave sans erreur automatique | Décision avec une probabilité, seuil, ce qui passe à l’humain |
| 8 | Yverdon, salon de coiffure | **L’outil** | Le modèle ne sait pas lire l’agenda du salon | Le modèle écrit, le programme agit (appel d’outil) |
| 9 | Yverdon, salon de coiffure | **Vous êtes le programme** | Rendre au modèle le résultat de l’outil, à la main | La boucle : appel, résultat, réponse |
| 10 | Nyon, régie immobilière | **Les documents** | Répondre juste avec le moins de texte possible | Chercher avant de répondre (RAG), par le sens (embeddings) |
| BOSS | Genève, magasin de vélos | **L’agent** | Un agent qui doit préparer un avoir… sans tout casser | Agent = modèle + outils + boucle ; l’humain valide |

**Trois étoiles par panne** : réparée, bonus (un défi en plus), sans aide. Chaque réussite donne un code à recopier.

**Marcel, le dépanneur de l’agence,** apparaît quand ça bloque : il traduit les erreurs, donne un indice, ou demande à l’IA de lire votre requête. **ChatGPT, Claude ou Copilot sont permis**, comme au travail : le bouton « Copier pour ChatGPT / Claude » prépare tout. Mais l’étoile « sans aide » est perdue.

Les entreprises, clients, factures et e-mails sont **inventés** : aucun des neuf clients n’existe. N’envoyez pas de données réelles ou personnelles : tout ce que vous envoyez part chez OpenAI.

## Le bac à sable

Sept ateliers libres, sans juge ni étoiles, pour explorer à votre rythme (onglet **Bac à sable**) :

| | Atelier | Ce que vous faites |
|---|---|---|
| 0 | **Premier appel** | Envoyer une question, puis écrire la requête à la main et la casser |
| 1 | **La discussion** | Discuter avec un assistant, changer sa consigne, couper la mémoire |
| 2 | **L’extraction** | Transformer une facture PDF en champs rangés, 5 fois de suite |
| 3 | **Décider** | Trier une boîte de 10 e-mails, avec un seuil de confiance |
| 4 | **Les outils** | Jouer le programme : exécuter vous-même ce que le modèle demande |
| 5 | **L’agent** | Donner un objectif et regarder la boucle travailler, valider à la fin |
| 6 | **Vos documents** | Répondre sans documents, avec tous, avec les bons passages |
| → | **Aller plus loin** | Ouvrir le code, ajouter un outil, un champ, un document, une panne |

---

## Le coffre · six ateliers pour sécuriser une API

Une vraie petite API, celle (inventée) de la **Cave du Lavaux SA**, protégée de six façons. Pas besoin de clé OpenAI.

```bash
npm run coffre
```

Puis ouvrez le port **3001** (onglet **PORTS**, ligne **Le coffre**, icône du globe). Dans un deuxième terminal si le labo tourne déjà : bouton **+** du terminal.

| | Atelier | Ce que vous essayez |
|---|---|---|
| 1 | **Le vieux logiciel** | Un mot de passe « codé » dans un en-tête : le retrouver en clair |
| 2 | **Deux clés, deux droits** | Une clé qui lit, une qui écrit : 401, 403, 201 |
| 3 | **Le billet de cinéma** | Un jeton qui expire (JWT), puis le falsifier |
| 4 | **Doucement** | La limite d’appels : 429 et `Retry-After` |
| 5 | **Le cachet de cire** | Un webhook signé (HMAC) : changé ou trop vieux, il est refusé |
| 6 | **La clé du voiturier** | OAuth : un accès limité, sans mot de passe, qu’on peut retirer |

La page a un guichet d’essai (pas besoin du terminal), une boîte à outils et le journal du coffre. Chaque étape se coche toute seule.

## L’exercice final · la boîte de la comptable

30 documents d’une menuiserie : trier avec l’API de décision, extraire les factures, les ranger dans une base de données, en suivant les règles de la comptable. Tout est dans [pipeline/MISSION.md](pipeline/MISSION.md).

```bash
npm run pipeline     # votre programme (pipeline/pipeline.mjs)
npm run verifier     # la note sur 100 et les remarques de la comptable
```

## GitHub en 5 minutes

| Mot | Ce que c’est |
|---|---|
| **Dépôt** (*repository*) | Un dossier de projet, avec tout son historique. Celui-ci s’appelle `plateforme-test-api-ai`. |
| **Commit** | Une photo du dossier à un moment donné, avec un message qui dit ce qui a changé. On peut toujours revenir à une photo précédente. |
| **Branche** | Une version parallèle du projet, pour essayer sans toucher à la version principale (`main`). |
| **Cloner** | Copier un dépôt sur son ordinateur (`git clone …`). |
| **Fork** | Copier le dépôt de quelqu’un d’autre **dans son propre compte GitHub**, pour pouvoir y écrire. |
| **Push / Pull** | Envoyer ses commits sur GitHub / récupérer ceux des autres. |
| **Public / privé** | Un dépôt public se lit par tout le monde, sur Internet. Rien de secret dedans, jamais. |
| **`.gitignore`** | La liste des fichiers que Git ne doit jamais prendre. Ici : le fichier `.env` qui contient la clé. |
| **Codespace** | Un ordinateur dans le navigateur, prêté par GitHub, déjà prêt pour ce dépôt. |

**Garder vos changements.** Vous ne pouvez pas écrire dans le dépôt de l’enseignant. Dans l’éditeur, onglet **Source Control** : écrivez un message, **Commit**, puis **Sync** ou **Publish** : GitHub propose de créer un **fork**. Acceptez, et vos commits partent dans votre propre compte.

---

## Aller plus loin dans le code

Tout se règle dans des fichiers lisibles, avec des commentaires en français. Après un changement : enregistrez, rechargez la page.

```
public/jeu/niveaux.js   les 10 pannes et le boss : ticket, requête de départ, indices, juge  ← lisez un juge
public/jeu/tournee.js   les clients de la tournée et leurs données (e-mails, agenda, documents)
public/jeu/        le reste du jeu : carte 3D, scènes, robot, sons, Marcel, étoiles et codes, éditeur
ateliers/          les réglages de chaque atelier : consignes, documents, questions, outils, données  ← commencez ici
  config.js        les modèles proposés et leurs prix
donnees/           les factures PDF et les documents du garage
exemples/          deux programmes sans interface : un appel, et un agent complet en moins de 100 lignes
public/vues/       l'écran et la logique de chaque atelier
public/js/api.js   le seul endroit qui appelle l'API (journal, jetons, prix)
serveur.js         le petit serveur : il sert les pages et transmet vos appels à OpenAI, avec la clé
classement.js      le tableau de la classe, à projeter
```

Dans le terminal (avec la clé dans `.env`) :

```bash
node exemples/1-premier-appel.mjs "Bonjour, tu es qui ?"
node exemples/2-agent-minimal.mjs
```

La page **Aller plus loin** du labo donne sept recettes pas à pas (une consigne, un champ, une question, un outil, un document, une panne de plus, votre projet).

---

## Pour l’enseignant

### Le classement en direct

Dans votre propre Codespace (ou sur votre ordinateur), dans un **deuxième terminal** :

```bash
npm run classement
```

1. Onglet **PORTS** : sur la ligne **4000**, clic droit → **Port Visibility** → **Public**. Sinon les scores des étudiants n’arrivent pas.
2. Copiez l’adresse de la ligne 4000 (elle finit par `-4000.app.github.dev`) et donnez-la à la classe : chacun la colle dans **Le classement de la classe**, sur la carte du jeu, puis **Rejoindre**.
3. Ouvrez cette adresse dans un onglet et projetez-la : le tableau se met à jour tout seul (étoiles, puis pannes réparées, puis temps).

Les scores sont gardés dans `classement.json` (ignoré par Git). Pour repartir de zéro : `npm run classement -- --zero`. Un Codespace s’arrête tout seul après 30 minutes sans activité dans l’éditeur, et le tableau avec : avant le cours, allongez ce délai dans GitHub → **Settings** → **Codespaces** → **Default idle timeout** (jusqu’à 240 minutes).

### La clé et les coûts

- Créez une clé **dédiée au cours**, dans un projet OpenAI à part, avec un **plafond de dépenses** (*Limits* du projet). Révoquez-la après le cours.
- Avec le modèle par défaut (`gpt-6-luna`), un passage complet du jeu coûte quelques centimes par personne ; les modèles plus grands coûtent 10 à 20 fois plus (le niveau 4 part exprès de `gpt-6.2-sol`). Le compteur en haut du labo montre la dépense de la session.
- Avant le cours, jouez au moins les niveaux 5 (facture PDF) et 7 (API *Decisions*, `POST /v1/decisions`, qui doit être ouverte sur la clé).
- Les codes de réussite dépendent du nom du joueur : on ne peut pas recopier celui du voisin. Pour revoir un code, rouvrez le niveau réussi : il est affiché à côté du chrono.
- Les modèles, prix et efforts de réflexion se changent dans `ateliers/config.js`.
- Le labo n’appelle que quatre adresses de l’API (`/v1/responses`, `/v1/decisions`, `/v1/embeddings`, `/v1/models`) : la liste est dans `serveur.js`.
