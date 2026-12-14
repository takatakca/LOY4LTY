# LOY4LTY by TAKATAK

**App ID Clover (production) :** `WX0Y6313JX1TY`
**Développeur :** TAKATAK (compte développeur Clover 9KJ25ATT15TTW)
**État Clover documenté :** soumis le 2026-11-10 ; PENDING / UNDER REVIEW confirmé dans les notes jusqu’au 2026-11-13. Statut actuel à revérifier au portail (aucune confirmation en direct le 2026-12-06).
**Dépôt :** takatakca/LOY4LTY

## État de finalisation vérifié — 2026-12-13 21:59 HNE

### Actualisation GitHub et LIVE — 2026-12-13 21:59 HNE
- PR #7 reste fusionnée ; main demeure da617241399cf0c703255742df10181e4a1f877e.
- PR #8 (documentation/comparatif) reste ouverte, non fusionnée ; le lot documentaire actualisé passe CI run #55 (49203422043) SUCCESS sur le commit 117629313566903069ffebd46b25b43f68271e45. Aucun déploiement n'en découle.
- PR #9 (correctif de nettoyage du verrou par membre) reste ouverte, non fusionnée ; HEAD ac6db9444bdeba3f010e495ec107f8e3f9516c24 ; CI run #52 SUCCESS sur ce HEAD. Étapes : Node 22, npm ci, typecheck, unit regressions et production build.
- Nouvelle vérification du domaine depuis le runtime : DNS non résolu (getent exit 2, curl exit 6), aucun statut HTTP. Le navigateur Web ne peut pas ouvrir l'accueil ni /api/health. Cela ne prouve pas une panne du serveur ; LIVE actuel non revalidé.
- Dernière preuve positive toujours historique au 2026-12-10 ~02:06 HNE : HTTP 200, PostgreSQL OK, SHA da617241 ; CLOVER_WEBHOOK_AUTH manquant, webhook verification null, Food Hub suite off.
- Le comparatif Loyalzoo a été actualisé à partir des sources publiques : Clover App Market Digital Loyalty affiche 4,71/5 sur 145 avis, version gratuite et Grow 77 $/mois ; le site standard affiche Grow 77 $, Smart 167 $, Multi sur devis, mais Loyalzoo renvoie les clients Clover vers le prix App Market. Devise CAD non confirmée ; la page d'intégration Loyalzoo affiche séparément 4,65. Voir docs/COMPETITOR-LOYALZOO.md.
- Matt seul fusionne PR #8 et PR #9. Les gates Clover/Coolify/marchand/Loi 25/appareil restent ouverts. (prioritaire sur les snapshots historiques ci-dessous)

- **Git :** PR #7 fusionnée le 2026-12-10 dans `main`, commit `da617241399cf0c703255742df10181e4a1f877e`.
- **CI :** GitHub Actions run #44 (ID `48487669425`) SUCCESS sur ce SHA : Node.js 22, dépendances verrouillées, typecheck, tests unitaires et build de production.
- **Déploiement historique :** Coolify a terminé les déploiements auto `fel946db` et manuel `thfjjmm`. Le contrôle du 2026-12-10 vers 02:06 HNE a renvoyé HTTP 200 sur la page et `/api/health`, `ok: true`, `storageMode: postgres`, SHA servi `da617241`.
- **Limites LIVE :** ce contrôle signalait `CLOVER_WEBHOOK_AUTH` manquant et le pont Food Hub `off`. Le webhook renvoyait `verification: null`.
- **Recontrôle 2026-12-13 :** aucun statut HTTP n'a pu être obtenu depuis l'environnement de vérification (DNS `curl (6)`, puis connexion directe `curl (7)`). Cela ne prouve pas une panne du service et ne constitue pas une certification LIVE actuelle.
- **Gates restants :** authentification webhook créée par le flux Clover puis configurée par le propriétaire dans Coolify ; acceptation sur un marchand de production autorisé ; état actuel App Market ; approbation de l'entité et des textes Loi 25 ; impression QR et saisie téléphone sur appareil pris en charge ; configuration du pont Food Hub si activé. `RNVTBYMCKXEJ1` reste strictement en lecture seule.

## Ce que fait l'app

Fidélité par numéro de téléphone : points crédités après paiement Clover confirmé (défaut : 1 point par dollar), échange en rabais sur la commande et registre détenu par TAKATAK, clé = téléphone. Le parcours courant exige que le client Clover attaché à la commande ait un numéro de téléphone. La réconciliation des remboursements complets et partiels, des paiements annulés/voidés et des remboursements échoués, en attente ou annulés a été fusionnée dans `main` via PR #7 le 2026-12-10. Le code et la CI sont vérifiés ; son comportement métier reste à accepter sur un marchand Clover LIVE autorisé.

## Paliers (doctrine de prix de Matt, 2026-10-28)

Chaque app a SES propres paliers. Base = le nécessaire essentiel · Premium = plus d'avantages · VIP = le full kit, tout ce que Clover offre pour la catégorie.

- **Base 50 $/mois** — inscription par téléphone ; accumulation automatique sur paiement confirmé (webhooks) ; solde consultable par téléphone ; échange en rabais appliqué à la commande avant paiement.
- **Premium 100 $/mois** — + saisie du téléphone pendant le paiement à l'appareil et à la borne T4CTILE ; règles avancées (seuil, valeur du point, expiration optionnelle) ; rapports membres/points ; solde partagé entre succursales.
- **VIP 150 $/mois** — full kit : groupes intelligents de membres (nouveaux, actifs, à risque, inactifs et top 10 %) ; campagnes de points avec M4RKETING ; reconnaissance du même client sur tous les canaux ; paliers de membres ; arrimage REW4RDS. Les groupes intelligents sont ajoutés dans la branche de finalisation du 2026-12-06 ; campagnes et arrimage restent à intégrer.

Prix affichés selon les paliers du Clover App Market. L’existence, les montants et l’état d’approbation des plans doivent être relus au portail avant toute déclaration commerciale.

## Permissions Clover visées

Customers R/W · Orders R/W · Payments R · Merchant R

## Structure

- `docs/listing/` — fiche marketplace (description FR/EN) et textes légaux, depuis le package de soumission local (`~/workspace/clover-apps/`)
- `app/api/clover/` — points d'entrée webhook + OAuth (scaffold, même patron que Food Hub)
- `lib/clover/config.ts` — configuration par variables d'environnement (aucun secret dans le code)
- `config/app.config.json` — identité de l'app et paliers
- `DEPLOY.md` — ce qui reste à faire, étape par étape, pour la vague portail

## Le système unique TAKATAK

Cette application fait partie de la suite TAKATAK sur Clover : toutes les apps partagent le même dos d'événements (webhooks Clover), le même **client unique reconnu par son numéro de téléphone** (+ courriel), et les mêmes commandes et paiements Clover. Aucune app ne vit en silo : les données qu'elle produit alimentent les autres apps de la suite (voir « Clover API — Main Stuff — Robot Notepad », section 3, déposé au Drive Opérations et dans `~/workspace/clover-apps/`).


## État du code (mise à jour 2026-12-13 — PR #7 fusionnée dans main)

Application Next.js 16 qui fonctionne (tests verts, build OK). Mise en ligne : `DEPLOY.md` § 5.

**Ce qui marche :**
- **Commun (kit Suite TAKATAK, identique dans les 9 apps)** : connexion Clover OAuth v2 (jetons scellés, rafraîchis
  seuls, supprimés à la désinstallation) · webhook Clover (vérification, X-Clover-Auth, chaque événement une fois) ·
  base PostgreSQL (ou mémoire en dev) · session marchand · paliers Base / Premium / VIP lus depuis la facturation
  Clover (`OWN_MERCHANTS` = VIP) · marchand `RNVTBYMCKXEJ1` en lecture seule · lien Suite TAKATAK avec Food Hub ·
  page d'accueil FR/EN, tableau de bord `/app`, pages légales `/legal/*`, `/api/health`, `/api/cron`, clés d'appareils.
- **Tableau de bord premium (2026-10-29, kit commun)** : menu latéral avec sous-menus (les écrans de cette app,
  Suite TAKATAK, Mon compte, Aide) · Mon compte → Profil, Forfait et facturation, Actions autorisées, Appareils,
  Paiements et dépôts, Sécurité et données (export JSON), Journal d'activité · rôle Clover de la personne (propriétaire,
  administrateur, gérant, employé) vérifié par le serveur pour chaque action sensible, et noté au journal · sélecteur
  des 9 apps de la suite (annuaire Food Hub) · version mobile. Comment tout s'emboîte : `docs/SUITE_KIT.md`.
- Registre de points par téléphone (E.164) ; inscription automatique depuis le client Clover de la commande
- Points crédités une seule fois par paiement Clover confirmé (webhook P), sur le montant avant taxes, pourboire exclu
- Échange : rabais posé sur la commande Clover avant paiement, une fois par commande
- Réconciliation des remboursements Clover complets et partiels via les objets refund de Payments / Orders, avec une écriture par ID de remboursement, exclusion des remboursements `FAIL`, `PENDING` ou `voided`, renversement idempotent des paiements `VOIDED` et événements `P CREATE` / `P UPDATE` / `P DELETE` / `O UPDATE` (fusionné dans main via PR #7 ; acceptation réelle Clover encore requise). Un void après un remboursement partiel ne retire que les points encore debout pour ce paiement, et un remboursement signalé après un void est ignoré. Les commandes qui ont gagné des points sont indexées (une lecture clé-valeur par `O UPDATE`, sans balayage du registre).
- Règles (points par $, valeur du point, minimum) en Premium ; événements Suite `loy4lty.points_awarded` / `points_redeemed`
- Groupes intelligents VIP calculés depuis l’activité enregistrée : nouveaux, actifs, à risque, inactifs et top 10 % des points à vie (dans main depuis la fusion PR #7 ; non LIVE-certifié fonctionnel)
- Inscription client par QR : lien HTTPS public révocable, jeton stocké sous forme de hash, formulaire téléphone + consentement au programme, sans opt-in marketing ; QR SVG généré localement et téléchargeable. L'ajout automatique du QR au gabarit/impression du reçu Clover n'est pas intégré : le marchand doit l'ajouter au flux d'impression pris en charge par sa caisse.
- Paliers de récompenses client configurables selon les points gagnés à vie ; le palier est retourné avec le profil membre et le solde courant ne modifie pas le niveau.
- Cartes à tampons configurables : un tampon par paiement confirmé unique, bonus de points lorsque l'objectif est atteint, suppression du tampon et du bonus associé après remboursement intégral/void. Les règles de campagne sont verrouillées dès le premier tampon émis pour éviter de recalculer l'historique.

**Ce qui reste :**
- Insertion automatique du QR dans les reçus Clover : le QR et le lien d'inscription sont générés dans LOY4LTY, mais l'impression automatique dans le gabarit Clover n'est pas intégrée ni vérifiée.
- Saisie du téléphone directement dans le parcours de paiement Clover / T4CTILE : nécessite une intégration d’appareil compatible et une validation réelle du parcours.
- `CLOVER_WEBHOOK_AUTH` manquant en production ; le point de santé signale cette variable manquante.
- Food Hub bridge désactivé en production (`suite: off`) ; nécessite la configuration serveur dédiée des deux côtés et un marchand installé/actif autorisé.
- CI Node 22 validée sur main `da617241` : run #44 SUCCESS (typecheck, tests et build). La fusion PR #7 est terminée ; l'acceptation métier LIVE reste ouverte.
- Installation marchand, réception de vrais événements Clover, paiement, annulation, remboursements et persistance à vérifier en production après configuration propriétaire.
- Loi 25 : textes de confidentialité FR/EN mis à jour dans la branche avec Pierre Lévesque nommé comme responsable ; ils restent des brouillons jusqu’à confirmation de la raison sociale et approbation propriétaire. Le code n’a pas de traceur analytique/publicitaire ajouté ; cookies essentiels de session et de préférence de langue seulement.
- Kit partagé : le sélecteur FR/EN/ES et la bulle d’aide mobile relèvent des fichiers communs aux neuf apps et ne doivent pas être modifiés dans ce seul dépôt. Ils restent à livrer en lot coordonné. La page publique LOY4LTY est une page d’installation marchande Clover, pas un formulaire d’inscription client ; le pop-up nouveau client n’est donc pas applicable à ce parcours. Aucun montant de rabais n’est documenté.
- Statut final Clover App Market à relire ; la dernière preuve Drive disponible indique PENDING au 2026-11-13.

**Développer :** `npm install` · `npm run dev` · `npm run typecheck` · `npm test` · `npm run build`. Règles pour
les agents : `AGENTS.md` ; journal : `WORKLOG.md`.
