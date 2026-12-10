# DEPLOY — LOY4LTY by TAKATAK (`WX0Y6313JX1TY`)

État historique : le journal Drive du 2026-11-10 confirme la soumission Clover de l'app WX0Y6313JX1TY avec la vidéo fonctionnelle E5v720EGbYQ et le statut PENDING / UNDER REVIEW ; la note Clover du 2026-11-13 confirme encore PENDING. Ce statut n'a pas été revérifié dans le portail le 2026-12-05. Les cases de la section 1 ci-dessous sont la checklist préparatoire d'avant soumission : ne pas les rejouer ni modifier une fiche déjà soumise. Vérifier le statut actuel dans Clover avant toute action. Aucune soumission, modification de fiche ou réponse au réviseur sans approbation explicite de Matt pour l'élément concerné.

## 1. Developer Dashboard (portail développeur Clover, compte 9KJ25ATT15TTW)

- [ ] Ouvrir l'app `WX0Y6313JX1TY` → vérifier nom, pays (Canada), type d'app.
- [ ] **Permissions** à demander : Customers R/W · Orders R/W · Payments R · Merchant R (justifications dans `docs/listing/` quand un package existe).
- [ ] **OAuth** : régler l'URL de redirection à `{APP_BASE_URL}/api/clover/connect/callback`.
- [ ] **Webhooks** : régler l'URL à `{APP_BASE_URL}/api/clover/webhooks`, abonner les événements : O, P, C, A ; coller le `verificationCode` reçu au premier POST ; noter le code d'auth du webhook → variable `CLOVER_WEBHOOK_AUTH` (coffre/serveur, jamais ici).
- [ ] **Facturation App Market** : créer les 3 plans d'abonnement — **Base 50 $/mois · Premium 100 $/mois · VIP 150 $/mois** (CAD) et y associer les fonctionnalités du README.
- [ ] **Fiche marketplace** : téléverser description FR/EN + légaux depuis `docs/listing/` ; icône, couverture et captures (voir la liste de contrôle du package ; couvertures premium dans `~/workspace/clover-apps/assets-premium/` quand elles existent) ; vidéo de démo à tourner depuis le prototype.

## 2. Variables d'environnement (serveur de l'app — noms seulement)

`CLOVER_APP_ID` (= `WX0Y6313JX1TY`) · `CLOVER_CLIENT_ID` · `CLOVER_CLIENT_SECRET` · `CLOVER_WEBHOOK_AUTH` · `CLOVER_API_BASE` · `APP_BASE_URL` · `DATABASE_URL`

## 3. Acceptation de production — LIVE seulement

Aucune validation de production ne doit être faite sur un marchand sandbox ou un marchand protégé.

- [ ] Installer l'app sur un marchand Clover de production explicitement autorisé par le propriétaire.
- [ ] Ouvrir l'app depuis Clover et confirmer le flux OAuth de production.
- [ ] Confirmer la réception des webhooks authentifiés par `X-Clover-Auth` après la configuration propriétaire.
- [ ] Confirmer un paiement réel autorisé, le crédit de points unique et la persistance PostgreSQL.
- [ ] Confirmer un remboursement réel autorisé, partiel puis complet si le marchand le permet, et la réconciliation des points.
- [ ] Confirmer l'échange de points sur une commande autorisée et l'absence de double échange.
- [ ] Confirmer la survie des soldes après redémarrage du service.
- [ ] Confirmer le pont Food Hub signé uniquement avec un marchand actif autorisé.
- [ ] Ne jamais écrire sur `RNVTBYMCKXEJ1` (marchand dormant protégé, lecture seule).

## 4. Soumission

- [ ] Soumettre pour révision seulement quand la fiche, les plans et les tests ci-dessus sont verts.

## 5. Mise en ligne de l’app (Coolify) — ajouté 2026-10-28

Le code est maintenant une vraie application Next.js 16 (OAuth Clover, webhooks, base de données, tableau de bord).
Adresse proposée : `https://loy4lty.on2go.ca` (à créer dans le DNS ; toute autre adresse https fonctionne).

### 5.1 Coolify (propriétaire)

1. Coolify → **New resource → Public/Private repository** → `takatakca/LOY4LTY` → branche `main`
   (après fusion de la PR) → **Build pack : Dockerfile** → port **3000** → domaine `https://loy4lty.on2go.ca`.
2. Base de données : Coolify → **New resource → PostgreSQL 16** (une par app, ou une base partagée avec un utilisateur
   par app) → copier l'URL interne dans `DATABASE_URL`. Les tables se créent seules au premier appel.
3. Variables d'environnement (Runtime) — **noms seulement ici, valeurs dans Coolify** :

| Variable | Valeur |
|---|---|
| `CLOVER_APP_ID` | `WX0Y6313JX1TY` |
| `CLOVER_CLIENT_SECRET` | App Secret (Developer Dashboard → app `WX0Y6313JX1TY` → App Settings) |
| `CLOVER_WEBHOOK_AUTH` | code d'auth du webhook (après la vérification, étape 5.2) |
| `CLOVER_API_BASE` | `https://api.clover.com` (sandbox : `https://apisandbox.dev.clover.com`) |
| `APP_BASE_URL` | `https://loy4lty.on2go.ca` |
| `DATABASE_URL` | URL PostgreSQL de Coolify |
| `TOKEN_ENCRYPTION_KEY` | `openssl rand -hex 32` (scelle les jetons Clover des marchands — ne jamais la changer après) |
| `SESSION_SECRET` | `openssl rand -hex 32` |
| `ADMIN_TOKEN` | `openssl rand -hex 24` |
| `OWN_MERCHANTS` | `YJ4W50YPJQSQ1` (On2GO.CA) et nos autres marchands : forfait VIP, jamais facturés |
| `NEVER_WRITE_MERCHANTS` | `RNVTBYMCKXEJ1` (On2GO.ca dormant — lecture seule) |
| `FOODHUB_URL` / `FOODHUB_SUITE_SECRET` | facultatif — lien Suite TAKATAK (voir 5.3) |

4. Deploy. Vérifier `https://loy4lty.on2go.ca/api/health` → `"ok": true`, `"storageMode": "postgres"`, `"missing": []`.
5. Tâche planifiée Coolify (toutes les 5 min) : `curl -fsS -H "Authorization: Bearer $ADMIN_TOKEN" https://loy4lty.on2go.ca/api/cron`.

### 5.2 Developer Dashboard Clover (app `WX0Y6313JX1TY`)

- **App Settings → Site URL** : `https://loy4lty.on2go.ca` · **Alternate Launch Path** : `/api/clover/connect/callback`
- **REST Configuration → Default OAuth Response** : `Code`
- **Webhooks → URL** : `https://loy4lty.on2go.ca/api/clover/webhooks` → Clover envoie un `verificationCode` : il apparaît dans les
  journaux Coolify (`[loy4lty] Clover webhook verification code: …`) et ici :
  `curl -H "Authorization: Bearer $ADMIN_TOKEN" https://loy4lty.on2go.ca/api/clover/webhooks` → le coller dans le Dashboard →
  copier le code d'auth affiché dans `CLOVER_WEBHOOK_AUTH` → redeploy.
- Événements : O, P, C, A.
- Plans de facturation : les noms doivent contenir **Base**, **Premium** ou **VIP** (l'app lit le palier depuis le nom du plan).
- Légaux : `https://loy4lty.on2go.ca/legal/privacy`, `/legal/terms`, `/legal/confidentialite`, `/legal/conditions` (si présents dans `docs/legal/`).

### 5.3 Suite TAKATAK (facultatif, avec Food Hub)

Food Hub (Coolify) : `FOODHUB_SUITE_LOY4LTY_URL=https://loy4lty.on2go.ca/api/suite/events` et
`FOODHUB_SUITE_LOY4LTY_SECRET=<openssl rand -hex 32>` ; ici : `FOODHUB_URL=https://foodhub.on2go.ca` et
`FOODHUB_SUITE_SECRET=<la même valeur>`. Contrat : `takatakca/foodhubca` → `docs/TAKATAK_SUITE.md`.

### 5.4 Acceptation sur un marchand LIVE autorisé

Le flux OAuth, les paiements, les remboursements et les webhooks doivent être acceptés sur un marchand Clover de production explicitement autorisé. Aucun marchand sandbox ou dormant protégé ne constitue une preuve de mise en service. Vérifier le statut de connexion, la réception authentifiée des événements et la persistance PostgreSQL sans exposer les jetons.

### 5.5 Ce qui reste (code)

Voir `README.md` › « État du code ».

## 6. Tableau de bord premium, rôles et suite — ajouté 2026-10-29

1. **Clover Developer Dashboard → l'app → Permissions : cocher « Employees : Read »** (si ce n'est pas déjà fait). Sans
   elle, Clover ne dit pas le rôle de la personne qui ouvre l'app : tout le monde est traité comme propriétaire (bannière
   dans Compte → Actions autorisées). Après le changement, rouvrir l'app depuis Clover.
2. Rien d'autre à régler pour le menu, le compte, les actions autorisées et le journal : tout est dans l'app.
3. Optionnel : `SUPPORT_URL` (adresse https de la page de soutien TAKATAK) ajoute le bouton « Écrire au soutien » dans
   Aide.
4. Suite TAKATAK : avec `FOODHUB_URL` + `FOODHUB_SUITE_SECRET` réglés, l'app annonce à Food Hub chaque restaurant qui
   l'installe ou la retire, et lit l'annuaire pour son sélecteur d'apps. Il faut la version de Food Hub qui a
   `/api/suite/v1/directory` (PR Food Hub #102). La tâche planifiée `/api/cron` renvoie les annonces manquées et vide le
   journal d'activité de plus de 180 jours.
5. Vérifier après déploiement : ouvrir l'app depuis Clover → le menu de gauche, Compte → Profil (votre nom et votre rôle
   « confirmé »), Compte → Actions autorisées, TAKATAK Suite (les apps installées s'affichent « Installée »).


## 2026-11-04 — Customer balance bridge

Optional server-only read access for verified Food Hub customers is implemented. Configure the existing dedicated suite URL/key and the same explicit `FOODHUB_CUSTOMER_SUITE_MERCHANTS` website-to-one-merchant map on both servers. PostgreSQL and an active installed merchant record are required in production. See `docs/CUSTOMER_BALANCE_BRIDGE.md` for the full contract, limits and local HTTP/database proof. Keys and real mappings remain in server settings, never Git. No live deployment or Clover certification is claimed.


## 7. État de production vérifié — 2026-12-06

Lecture publique en direct de `https://loy4lty.on2go.ca/api/health` :
- HTTP 200, `ok: true`.
- Application `loy4lty`, App ID `WX0Y6313JX1TY`.
- Stockage `postgres`, `storage: ok`.
- Commit réellement servi : `5623cc3cc63ad86ebef07814095122b46afb386b`.
- Configuration manquante signalée : `CLOVER_WEBHOOK_AUTH`.
- Intégration Suite : `off`.

La page publique `/` répond HTTP 200. Cette vérification ne prouve ni une installation marchande, ni la réception d'un événement Clover authentifié, ni l'approbation de l'app par Clover.

### Gestes réservés au propriétaire

1. **Clover webhook auth** — ouvrir Clover Developer Dashboard → app `WX0Y6313JX1TY` → App Settings → Webhooks ; récupérer la valeur Clover Auth Code déjà affichée après vérification du webhook et la poser dans Coolify sous `CLOVER_WEBHOOK_AUTH`. Ne pas la coller dans GitHub, Drive ou le chat. Ne pas régénérer une valeur existante.
2. **Food Hub** — configurer la même URL/clé dédiée et la même table d'association explicite `FOODHUB_CUSTOMER_SUITE_MERCHANTS` sur Food Hub et LOY4LTY. Les clés existantes sont conservées ; aucune valeur n'est inventée ici.
3. **Marchand actif** — autoriser un marchand Clover réel non protégé à installer l'app. Le marchand `RNVTBYMCKXEJ1` reste strictement en lecture seule.
4. **App Market** — vérifier le statut actuel de `WX0Y6313JX1TY` dans le portail. La dernière preuve Drive relue indique PENDING au 2026-11-13 ; ne pas répondre à Clover, modifier une fiche soumise ou relancer une soumission sans l'approbation spécifique de Matt.

Aucun de ces gestes n'a été exécuté par cette reprise.


## 8. Reprise de finalisation — 2026-12-09 (PR #7)

La branche existante `taktak/loy4lty-refund-reconciliation-20261206` est conservée. Les modifications de cette passe ajoutent :

- Réconciliation des remboursements partiels/complets avec filtrage des refunds `FAIL`, `PENDING` et `voided`.
- Renversement idempotent des points lorsque le paiement Clover est `VOIDED` ou qu'un événement `P DELETE` est reçu.
- Événements `O UPDATE` ignorés avant tout appel Clover si aucune écriture de points LOY4LTY ne référence la commande.
- Tests de régression associés et libellé distinct « Annulé / Voided » dans le registre d'activité.
- Politique de confidentialité FR/EN : cookies strictement nécessaires uniquement, pas de traceurs non essentiels chargés par l'application, et Pierre Lévesque nommé responsable de la protection des renseignements personnels. Les textes restent des brouillons, pas une approbation juridique.

**Preuve de code ≠ preuve LIVE.** Ces changements ne sont pas fusionnés ni déployés par cette passe. Les étapes de production ci-dessous restent obligatoires.

### 8.1 Garde-fous partagés

- Le sélecteur FR/EN/ES (défaut navigateur, choix mémorisé) et la bulle d'aide discrète en bas à droite appartiennent au kit partagé des neuf applications. Ne pas modifier les fichiers partagés dans LOY4LTY seul ; préparer une livraison coordonnée identique aux neuf dépôts.
- La page publique actuelle est une page d'installation/connexion marchande Clover. Elle ne propose pas d'inscription client autonome ; le pop-up d'inscription client n'est donc pas applicable à ce parcours. Aucun montant de rabais nouveau client n'est documenté dans les notes LOY4LTY.

### 8.2 Portes de production restantes

1. CI complète verte sur le dernier SHA de PR #7 : Node 22, typecheck, tests et build.
2. Revue et fusion de PR #7 par Matt ; aucun agent ne fusionne dans `main`.
3. Déploiement Coolify normal sur le commit fusionné, sans changer les clés Clover existantes.
4. Matt configure `CLOVER_WEBHOOK_AUTH` dans Coolify à partir du code déjà vérifié dans Clover ; ne pas le régénérer ni le transmettre dans GitHub/Drive/chat.
5. Vérifier `/api/health` : HTTP 200, `storageMode: postgres`, `missing: []`, SHA exact et suite Food Hub selon la configuration réellement activée.
6. Matt autorise un marchand Clover de production non protégé ; effectuer l'acceptation LIVE du paiement, de l'annulation/void, du remboursement partiel/complet, du renversement des points, de l'échange, de l'idempotence et de la persistance après redémarrage.
7. Garder `RNVTBYMCKXEJ1` strictement en lecture seule.
8. Matt vérifie le statut App Market de `WX0Y6313JX1TY`. Historique Drive : PENDING / UNDER REVIEW au 2026-11-13 seulement ; aucun statut actuel certifié. Aucune modification de fiche, réponse au réviseur ou nouvelle soumission sans son approbation explicite.
9. Confirmer la raison sociale exacte de l'exploitant et approuver les textes légaux avant publication finale.



## 9. Lot parité Loyalzoo — QR, paliers et cartes à tampons (branche PR #7)

### 9.1 Inscription par QR

- Le tableau de bord Premium → **Inscription QR** appelle `POST /api/loyalty/enrollment` (session marchande + permission `loyalty.settings`). Chaque génération crée un jeton aléatoire dont seul le hash est stocké en PostgreSQL/KV ; le QR SVG est généré localement, sans service QR tiers.
- L'URL publique est `/join/{merchantId}?token=...`. Le client saisit son téléphone et accepte explicitement le programme et la politique de confidentialité. Ce consentement n'est pas un consentement marketing.
- La page publique propose le sélecteur FR/EN/ES, choisit la langue du navigateur par défaut et mémorise la préférence dans le cookie `lang`.
- `POST /api/public/loyalty/enrollment` valide le jeton, le marchand actif et le téléphone ; la preuve de consentement (date, version et source `receipt_qr`) est conservée dans le profil membre.
- Inscription publique limitée à 20 nouveaux membres par connexion (adresse transmise par le proxy Coolify : `X-Real-IP`, sinon dernier saut `X-Forwarded-For`) et par heure ; au-delà, réponse 429. Le consentement est écrit sous le verrou du membre à partir de la fiche courante, sans écraser des points crédités entre-temps.
- Renouveler le QR invalide immédiatement les anciens exemplaires. Protéger les impressions et retirer les anciens QR après rotation.
- **Limite d'intégration :** le QR SVG est prêt à imprimer, mais l'ajout automatique au gabarit ou au flux d'impression des reçus Clover n'est pas implémenté. Le marchand doit l'insérer via un mécanisme de reçu pris en charge par son appareil/compte Clover. Aucun parcours d'impression n'est LIVE-certifié.

### 9.2 Paliers de récompenses client

- Réglage Premium → Règles : `rewardTiers` (JSON, maximum 8), chaque palier contient `id`, `name`, `minLifetimePoints` et `description` facultative.
- Le palier affiché est le plus élevé dont le seuil est inférieur ou égal aux points gagnés à vie. Les échanges et remboursements affectent le solde, mais le calcul du palier utilise `lifetimePoints`.
- Aucun palier par défaut ni avantage monétaire n'est inventé : le marchand configure les seuils et descriptions. Les bénéfices ne sont pas automatiquement appliqués comme remise Clover.

### 9.3 Cartes à tampons

- Réglage Premium → Règles : activer/désactiver, objectif (2–30 paiements), bonus en points (1–100 000) et titre.
- Un paiement Clover confirmé attribue au plus un tampon, identifié de façon idempotente par l'ID du paiement. À l'objectif, un bonus de points est ajouté une seule fois et le compteur de la carte repart à zéro.
- Un remboursement intégral ou un paiement void retire le tampon lié au paiement ; si ce retrait annule une carte complétée, le bonus est renversé dans la limite du solde de points disponible (jamais de solde négatif). Un remboursement partiel ne retire pas le tampon.
- Les règles de la carte sont verrouillées après le premier tampon émis afin d'éviter de recalculer rétroactivement les cartes existantes. Prévoir une campagne neuve/une fonction d'archivage avant d'autoriser l'édition en production.

### 9.4 État de livraison

Ces fonctions sont du code de la branche PR #7 seulement. Pas de merge, pas de déploiement, pas de configuration Coolify ni de transaction Clover LIVE dans ce lot. Les essais unitaires et la CI doivent être verts sur le dernier SHA avant la relève ; le QR imprimé et les parcours Clover réels restent à accepter par le propriétaire sur un marchand LIVE autorisé. Le marchand `RNVTBYMCKXEJ1` reste strictement en lecture seule.
