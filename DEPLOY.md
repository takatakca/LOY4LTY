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


## 8. Reprise de finalisation — 2026-12-09 (instantané historique, remplacé par § 10)

La branche existante `taktak/loy4lty-refund-reconciliation-20261206` est conservée. Les modifications de cette passe ajoutent :

- Réconciliation des remboursements partiels/complets avec filtrage des refunds `FAIL`, `PENDING` et `voided`.
- Renversement idempotent des points lorsque le paiement Clover est `VOIDED` ou qu'un événement `P DELETE` est reçu.
- Événements `O UPDATE` ignorés avant tout appel Clover si aucune écriture de points LOY4LTY ne référence la commande.
- Tests de régression associés et libellé distinct « Annulé / Voided » dans le registre d'activité.
- Politique de confidentialité FR/EN : cookies strictement nécessaires uniquement, pas de traceurs non essentiels chargés par l'application, et Pierre Lévesque nommé responsable de la protection des renseignements personnels. Les textes restent des brouillons, pas une approbation juridique.

**Instantané au 2026-12-09 :** à cette date, ces changements n'étaient pas encore fusionnés/déployés. Ils ont depuis été fusionnés via PR #7 le 2026-12-10 ; voir la section 10 pour le dernier état et les gates encore ouverts.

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



## 9. Lot parité Loyalzoo — QR, paliers et cartes à tampons (instantané du 2026-12-09)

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

Au 2026-12-09, ces fonctions étaient uniquement dans la branche PR #7. PR #7 a depuis été fusionnée le 2026-12-10 ; la CI main #44 est verte et le déploiement de fusion a été historiquement vérifié. L'acceptation du QR imprimé et des parcours Clover réels reste requise sur un marchand LIVE autorisé. Voir § 10. Le marchand dormant protégé reste strictement en lecture seule.


## 10. Reprise de finalisation — état vérifié au 2026-12-13

Cette section prévaut sur les instantanés historiques des sections précédentes.

### Code et CI
- PR #7 est **fusionnée** le 2026-12-10 ; commit de fusion/main : `da617241399cf0c703255742df10181e4a1f877e`.
- GitHub Actions run #44 (ID `48487669425`) sur ce SHA : SUCCESS. Étapes vérifiées : Node.js 22, installation des dépendances verrouillées, Typecheck, Unit regressions, Production build.
- PR #8 (documentation/comparatif) et PR #9 (correctif du verrou par membre) sont ouvertes et non fusionnées ; issue #5 reste le registre des gates de release. CI PR #8 run #49 et PR #9 run #52 sont SUCCESS sur leurs HEAD respectifs ; aucune de ces PR n'est déployée par cette preuve.

### Déploiement — dernière preuve positive, pas une preuve du 2026-12-13
- Note Drive et commentaire GitHub du 2026-12-10 ~02:06 HNE : déploiements Coolify auto `fel946db` et manuel `thfjjmm` terminés ; page publique HTTP 200 ; `/api/health` = `ok: true`, `storageMode: postgres`, `storage: ok`, commit servi `da617241399cf0c703255742df10181e4a1f877e`, Next.js 16.4.6.
- À ce moment : `missing: ["CLOVER_WEBHOOK_AUTH"]`, Food Hub `suite: off`, endpoint webhook `verification: null`.
- Recontrôle du 2026-12-13 vers 20:07 HNE : aucun code HTTP obtenu. DNS local : `curl (6) Could not resolve host`; tentative sur l'IP historique vps1 `31.220.96.134` : `curl (7) Could not connect to server`. Le lecteur web et le navigateur connecté n'ont pas pu fournir la page. Ces erreurs de chemin d'accès ne prouvent pas une panne de l'application ; l'état LIVE actuel demeure **non revalidé**.

### Gates non levés — aucune valeur inventée ou opération sensible
1. **Webhook Clover :** Matt doit compléter le flux de vérification dans Developer Dashboard pour l'app `WX0Y6313JX1TY`, puis poser le code d'auth généré par Clover dans Coolify sous `CLOVER_WEBHOOK_AUTH`. Ne pas régénérer, révéler ou copier ce secret dans GitHub/Drive/chat.
2. **Marchand de production :** obtenir/consigner l'autorisation explicite pour un marchand LIVE non protégé (historique de configuration : `YJ4W5OYPJQSQ1`) et tester OAuth, webhooks, paiement, remboursement partiel/complet, void, échange, idempotence et persistance après redémarrage. Ne jamais écrire sur `RNVTBYMCKXEJ1`.
3. **Clover App Market :** l'état actuel de `WX0Y6313JX1TY` n'a pas été vérifié au portail ; dernier état historique disponible : PENDING / UNDER REVIEW au 2026-11-13. Pas de réponse au réviseur, modification de fiche ni resoumission sans approbation spécifique de Matt.
4. **Loi 25 :** confirmer la raison sociale exacte et faire approuver les textes FR/EN avant publication.
5. **Parcours appareil :** tester la saisie du téléphone au paiement sur un appareil Clover/T4CTILE réellement pris en charge. Le QR est généré et révocable, mais l'injection automatique au reçu/impression Clover n'est pas implémentée ni certifiée.
6. **Suite TAKATAK :** bridge Food Hub désactivé (`suite: off`) ; nécessite URL/secret dédiés et table d'association autorisée sur les deux serveurs. Aucun secret ne doit être inventé ou exposé.
7. **Kit partagé :** sélecteur FR/EN/ES et bulle d'aide relèvent du kit identique des neuf dépôts ; aucune modification isolée dans LOY4LTY.

### Voie QR et téléphone — documentation Clover vérifiée

- Smart Receipts : dans Clover Developer Dashboard → App Settings → Receipt Customizations, Smart Receipt Text et Smart Receipt URL peuvent afficher un QR sur les reçus papier et une iframe sur les reçus Web. Clover ajoute m (merchant), o (order), p (payment), c (receipt context) ; la propagation peut prendre jusqu'à 10 h. Référence : https://docs.clover.com/dev/docs/smart-receipts.
- Téléphone : l'endpoint /v1/device/read-input avec format PHONE collecte le numéro ; /v1/device/read-confirmation sert à obtenir un oui/non distinct pour le consentement. Le POS doit être connecté et le terminal idle. Références : https://docs.clover.com/dev/docs/getting-customer-input et https://docs.clover.com/dev/docs/getting-customer-confirmation.
- Sécurité obligatoire : les paramètres m/o/p/c reçus dans l'URL sont non authentifiés. Vérifier côté serveur l'installation/activité du marchand, l'association commande/paiement au marchand, l'état payé auprès de Clover, le jeton révocable, le consentement et l'idempotence. Un scan QR seul ne crédite jamais de points.
- Avant toute activation : Matt confirme la compatibilité de la région/appareil, approuve les réglages du Developer Dashboard et autorise les essais. Vérifier reçu papier + iframe, mauvais marchand, paiement absent, rejeu, QR révoqué, refus de consentement et langue FR/EN. La documentation ne prouve pas la compatibilité du terminal/T4CTILE actuel.

### Concurrent
La comparaison actualisée avec Loyalzoo est dans `docs/COMPETITOR-LOYALZOO.md` (relevé public 2026-12-13). Les fonctions présentes dans le code ne doivent pas être présentées comme acceptées en production avant les tests Clover réels.

### Contraintes appliquées pendant cette reprise
Aucun courriel, achat, paiement, envoi fournisseur, secret, changement Coolify, redémarrage, déconnexion, transaction, fusion ou déploiement n'a été effectué. Écritures limitées aux notes de suivi demandées. — GPT-6 Chat, 2026-12-13


## 11. Recontrôle de reprise — 2026-12-13 21:59 HNE

### GitHub
- main reste da617241399cf0c703255742df10181e4a1f877e ; PR #7 fusionnée.
- PR #8 documentation/comparatif : OPEN / MERGEABLE / NOT MERGED ; le lot documentaire actualisé passe run #55 (49203422043) SUCCESS sur 117629313566903069ffebd46b25b43f68271e45. Aucun déploiement n'en découle.
- PR #9 correctif du verrou membre : OPEN / MERGEABLE / NOT MERGED ; HEAD ac6db9444bdeba3f010e495ec107f8e3f9516c24 ; nouveau run #52 SUCCESS sur ce HEAD. Node 22, npm ci, Typecheck, Unit regressions et Production build SUCCESS. Le dernier commit ac6db944 ne modifie que WORKLOG.md ; le code et les tests sont ceux déjà contrôlés par le run #52.
- La branche PR #8 contient l'actualisation de l'analyse Loyalzoo et le présent état documentaire. Ne pas fusionner ; Matt seul fusionne main.

### Site public
- Runtime : getent DNS exit 2 ; curl GET https://loy4lty.on2go.ca/api/health exit 6, aucun HTTP.
- Lecteur Web : accueil et API inaccessibles.
- Conclusion : résolution DNS indisponible depuis cet environnement ; ni panne serveur certaine ni état LIVE sain démontré. Dernière preuve positive historique du 2026-12-10 ~02:06 HNE : HTTP 200, PostgreSQL OK, SHA da617241, mais CLOVER_WEBHOOK_AUTH manquant, webhook verification null et Food Hub suite off.
- Aucun accès Coolify ni Clover Developer Dashboard disponible ; aucun changement opérateur.

### Gates encore ouverts
1. Matt vérifie le webhook dans Clover Developer Dashboard et configure dans Coolify le CLOVER_WEBHOOK_AUTH généré par Clover ; aucun secret à copier, révéler ou régénérer.
2. Matt autorise un marchand Clover LIVE non protégé et les opérations précises de recette ; OAuth, webhook authentifié, paiement/points, échange, remboursement partiel/complet, void, rejeu/idempotence, persistance et restauration isolée.
3. Vérifier le statut App Market actuel de WX0Y6313JX1TY ; dernier statut documenté PENDING / UNDER REVIEW au 2026-11-13.
4. Confirmer la raison sociale et approuver les textes Loi 25 FR/EN.
5. Valider Smart Receipt QR et saisie téléphone/consentement sur un terminal Clover/T4CTILE réellement pris en charge ; le code QR local n'est pas une preuve d'impression automatique.
6. Food Hub bridge off ; configurer les deux côtés et le mapping seulement si Matt le souhaite et l'autorise.
7. Kit partagé FR/EN/ES + bulle d'aide : livraison coordonnée dans les neuf dépôts, jamais isolément.

### Concurrent
Voir docs/COMPETITOR-LOYALZOO.md. La fiche Clover App Market Digital Loyalty affiche 4,71/5 sur 145 avis, version gratuite et Grow à 77 $/mois ; le site standard affiche Grow 77 $, Smart 167 $, Multi sur devis, mais le centre d'aide renvoie les clients Clover vers le prix App Market. Devise CAD non confirmée ; la page d'intégration Loyalzoo affiche séparément 4,65. La fiche App Market annonce QR reçu, check-in, import clients/points, Wallet et appareils Station Duo. Aucun prix ou appareil ne doit être transposé sans validation du portail régional.

### Contraintes
Aucun email, achat, paiement, envoi fournisseur, secret, changement DNS/Coolify, redémarrage, déconnexion, transaction, reset, fusion ou déploiement. Aucun write sur le marchand protégé.
