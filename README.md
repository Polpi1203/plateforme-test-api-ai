# Labo API · jouer avec l’API d’OpenAI

Un petit programme pour **voir de ses propres yeux** ce qu’on peut faire avec l’API d’un modèle de langage : discuter, extraire les champs d’une facture, décider, donner des outils au modèle, le laisser travailler en agent, chercher dans ses documents.

À chaque appel, un panneau montre **ce qui part vraiment** : la requête envoyée, la réponse reçue, les jetons, le prix et le temps.

Brevet fédéral en intelligence artificielle (BFIA) · Module 2.

---

## Démarrer en 2 minutes (sans rien installer)

[![Ouvrir dans GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Polpi1203/plateforme-test-api-ai?quickstart=1)

1. Connectez-vous à votre compte GitHub (créez-en un sur [github.com](https://github.com/signup) si besoin, c’est gratuit).
2. Cliquez sur le bouton **Open in GitHub Codespaces** ci-dessus, puis sur **Create codespace**.
3. Attendez une à deux minutes : un éditeur de code s’ouvre dans votre navigateur, et le labo se lance tout seul dans le terminal du bas.
4. Le labo s’ouvre dans un nouvel onglet. S’il ne s’ouvre pas : en bas, onglet **PORTS**, ligne **Labo (3000)**, cliquez sur l’icône du globe.
5. Dans le labo, cliquez sur **Clé API** (en haut à droite) et collez la clé donnée par l’enseignant.

C’est tout. Commencez par l’atelier 0.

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

## Les ateliers

| | Atelier | Ce que vous faites | Ce que vous comprenez |
|---|---|---|---|
| 0 | **Premier appel** | Envoyer une question, puis écrire la requête à la main et la casser | Un appel = un verbe, une adresse, une clé, un corps ; on paie des jetons |
| 1 | **La discussion** | Discuter avec un assistant, changer sa consigne, couper la mémoire | Le modèle ne se souvient de rien : le programme renvoie tout, à chaque message |
| 2 | **L’extraction** | Transformer une facture PDF en champs rangés, 5 fois de suite | Le format imposé, l’erreur qu’on mesure, le piège du champ absent |
| 3 | **Décider** | Trier une boîte de 10 e-mails, avec un seuil de confiance | Une décision avec une probabilité mesurée ; ce qui passe à l’humain |
| 4 | **Les outils** | Jouer le programme : exécuter vous-même ce que le modèle demande | Le modèle écrit, le programme agit |
| 5 | **L’agent** | Donner un objectif et regarder la boucle travailler, valider à la fin | Agent = modèle + outils + boucle ; l’humain valide avant d’envoyer |
| 6 | **Vos documents** | Répondre sans documents, avec tous, avec les bons passages | Chercher avant de répondre (RAG), et ce que ça change au prix |
| → | **Aller plus loin** | Ouvrir le code, ajouter un outil, un champ, un document | Le labo n’a rien de magique : ce sont quelques fichiers de texte |

Les entreprises, clients, factures et e-mails sont **inventés** (le Garage des Alpes SA, à Bulle, n’existe pas). N’envoyez pas de données réelles ou personnelles : tout ce que vous envoyez part chez OpenAI.

---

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
ateliers/          les réglages de chaque atelier : consignes, documents, questions, outils, données  ← commencez ici
  config.js        les modèles proposés et leurs prix
donnees/           les factures PDF et les documents du garage
exemples/          deux programmes sans interface : un appel, et un agent complet en moins de 100 lignes
public/vues/       l'écran et la logique de chaque atelier
public/js/api.js   le seul endroit qui appelle l'API (journal, jetons, prix)
serveur.js         le petit serveur : il sert les pages et transmet vos appels à OpenAI, avec la clé
```

Dans le terminal (avec la clé dans `.env`) :

```bash
node exemples/1-premier-appel.mjs "Bonjour, tu es qui ?"
node exemples/2-agent-minimal.mjs
```

La page **Aller plus loin** du labo donne six recettes pas à pas (une consigne, un champ, une question, un outil, un document, votre projet).

---

## Pour l’enseignant

- Créez une clé **dédiée au cours**, dans un projet OpenAI à part, avec un **plafond de dépenses** (*Limits* du projet). Révoquez-la après le cours.
- Avec le modèle par défaut (`gpt-6-luna`), un passage complet par les ateliers coûte quelques centimes par personne ; les modèles plus grands coûtent 10 à 20 fois plus. Le compteur en haut du labo montre la dépense de la session.
- Avant le cours, testez l’atelier 3 : il utilise l’API *Decisions* (`POST /v1/decisions`), qui doit être ouverte sur la clé.
- Les modèles, prix et efforts de réflexion se changent dans `ateliers/config.js`.
- Le labo n’appelle que quatre adresses de l’API (`/v1/responses`, `/v1/decisions`, `/v1/embeddings`, `/v1/models`) : la liste est dans `serveur.js`.
