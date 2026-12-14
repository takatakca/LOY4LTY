# Analyse du concurrent direct — Loyalzoo Digital Loyalty (Clover)

**Revue publique actualisée :** 2026-12-13, 21:59 HNE  
**Périmètre :** pages publiques Loyalzoo, page d'intégration Clover et tarification. Aucun compte, essai, abonnement, contact fournisseur ou achat utilisé.

## Concurrent retenu

**Loyalzoo Digital Loyalty** — concurrent direct de LOY4LTY pour la fidélité client sur Clover POS.

Sources publiques vérifiées :
- [Intégration Clover de Loyalzoo](https://loyalzoo.com/integrations/clover/)
- [Tarification Loyalzoo](https://loyalzoo.com/pricing/)
- [Fiche Clover App Market — Digital Loyalty](https://www.clover.com/appmarket/apps/2VKM3WHYNBTYJ) — le résultat public affiche la note, le prix Grow, la version gratuite, les appareils et les fonctions ; l'ouverture directe du tableau de bord ne fournit pas de texte lisible.
- [Inscription par reçu Clover](https://help.loyalzoo.com/en/articles/9083846-sign-up-customers-using-receipts-clover-godaddy-poynt-and-mx-pos)
- [Points automatiques sur Clover](https://help.loyalzoo.com/en/articles/5311903-automatic-loyalty-points-on-clover)
- [Comparaison des plans](https://help.loyalzoo.com/en/articles/17297185-loyalzoo-plan-comparison)
- [Tarification et démarrage — centre d'aide Loyalzoo (2026-11-04)](https://help.loyalzoo.com/en/articles/7136333-pricing-how-to-get-started)

## Prix et signal public

La fiche **Digital Loyalty** du Clover App Market (ID 2VKM3WHYNBTYJ), dont le résultat public a été relu le 2026-12-13, affiche :
- **Note : 4,71/5 sur 145 avis**
- **Free Version Available**
- **Grow : 77 $/mois**
- Modèle Pay-per-Action affiché ; le détail exact des frais doit être vérifié dans le portail avant comparaison.

La page de tarification standard de Loyalzoo affiche également Grow à **77 $/mois**, Smart à **167 $/mois**, Multi sur devis et un essai de 7 jours. Toutefois, le centre d'aide Loyalzoo (article du 2026-11-04) indique explicitement aux clients Clover de consulter le Clover App Market pour leur tarification. Le prix Smart du site standard ne doit donc pas être attribué à l'intégration Clover sans preuve.

Le symbole « $ » est affiché sans devise canadienne explicite ; ne pas présenter les montants comme CAD. La page d'intégration Clover de Loyalzoo affiche séparément une note de **4,65**, différente de la note de la fiche App Market (4,71/145). Pour le produit Clover, retenir la fiche App Market comme source de rating et signaler l'écart entre les deux pages.

## Capacités publiques vérifiées

1. **Intégration au comptoir Clover :** inscription rapide depuis Clover Register ou Sales.
2. **Fidélité transactionnelle :** attribution automatique des points et échange des récompenses.
3. **Reconnaissance du client :** la carte de paiement peut servir de carte fidélité ; les clients gérés par Loyalzoo sont synchronisés avec les contacts Clover.
4. **Multi-emplacements :** partage des points entre plusieurs magasins.
5. **Points et tampons :** Grow comprend les programmes basés sur les points ou les tampons.
6. **Marketing :** outils de base SMS, courriel et push dans Grow ; Smart ajoute promotions/récompenses ciblées, personnalisation et crédits de messagerie annoncés.
7. **Wallet et canaux client :** la comparaison des plans présente les cartes Apple Wallet/Google Wallet, une PWA de marque, l'import de clients, les notifications et promotions selon le plan.
8. **Segmentation :** groupes clients avancés, étiquettes, campagnes et récompenses ciblées ; les fonctionnalités varient selon le plan.
9. **Abonnements :** offres de membership et paiements récurrents présentés dans l'offre.
10. **Import et matériel :** la fiche App Market indique l'import de clients et de points depuis plusieurs programmes tiers ; elle liste Station Duo et Station Duo (2nd Generation) parmi les appareils pris en charge.

La page Clover confirme explicitement l'inscription Register/Sales, l'attribution et l'échange automatiques, la reconnaissance par carte de paiement, la synchronisation des contacts Clover et le partage de points multi-sites. Les fonctions de plan proviennent de la page de prix et de sa grille de comparaison ; ne pas les attribuer indistinctement à chaque plan.

## Signal communautaire Clover — indicatif, non statistique

Quelques discussions publiques de commerçants Clover mettent en évidence des frictions concrètes autour des programmes de fidélité :
- Migration des clients et des soldes existants : un commerçant demande comment transférer les membres et les points depuis Clover Rewards ; des réponses citent l'import CSV ou des fournisseurs qui accompagnent la migration. [Discussion r/CloverPOS — migration des points](https://www.reddit.com/r/CloverPOS/comments/1hrmsn6).
- Simplicité du comptoir et capture des coordonnées : des commerçants demandent une saisie rapide du téléphone, du courriel et d'autres champs au checkout ; une réponse souligne l'utilité du terminal client face au commerçant. [Discussion r/CloverPOS — programme Clover Rewards](https://www.reddit.com/r/CloverPOS/comments/1ll8n4w) · [Discussion r/CloverPOS — capture téléphone et marketing](https://www.reddit.com/r/CloverPOS/comments/1sgv2e3).
- Multi-sites : une discussion cherche un partage de récompenses entre emplacements et mentionne des apps tierces comme Loyalzoo. [Discussion r/CloverPOS — multi-location rewards](https://www.reddit.com/r/CloverPOS/comments/1o7kutr).

Ces échanges sont anecdotiques et de faible volume ; ils ne constituent ni une mesure de satisfaction, ni une preuve de qualité de Loyalzoo. Ils corroborent néanmoins trois priorités produit : migration/export contrôlés, saisie téléphone rapide et multi-sites avec propriété vérifiée.

## Comparaison avec LOY4LTY — code ≠ acceptation LIVE

| Capacité | LOY4LTY vérifié | Écart face à Loyalzoo |
|---|---|---|
| Identité client téléphone E.164 | Registre par téléphone dans main | Différenciateur potentiel ; capture directe du téléphone au paiement non acceptée sur appareil |
| Attribution de points | Webhooks Clover et écritures idempotentes dans le code | Pas de preuve fraîche de webhook authentifié ; dernière preuve LIVE indiquait CLOVER_WEBHOOK_AUTH manquant |
| Remboursements/voids | Réconciliation partielle/complète, plafonnement et idempotence fusionnés via PR #7 | Code dans main, acceptation métier sur transactions LIVE autorisées encore requise |
| Échange sur commande | Fonction du code de base | Acceptation réelle sur marchand autorisé non documentée |
| Groupes intelligents VIP | Nouveaux, actifs, à risque, inactifs, top 10 %, lecture seule | Présents dans main ; campagnes ciblées non intégrées |
| Paliers client | Configurables selon points gagnés à vie | Palier descriptif ; avantage/remise automatique non implémenté |
| Cartes à tampons | Tampon idempotent par paiement ; bonus à complétion ; retrait sur remboursement intégral/void | Code présent ; archivage et cycle de vie de campagne avancé absents |
| Inscription QR | Jeton révocable, hash stocké, formulaire téléphone + consentement au programme, SVG local | Pas d'injection automatique au reçu Clover ni de preuve d'impression sur appareil |
| Check-in client autonome | Pas d'écran client autonome vérifié | Écart |
| Wallet Apple/Google | Non implémenté | Écart |
| Import de clients | Non implémenté | Écart |
| Campagnes email/SMS/push | Non implémentées | Écart ; aucun envoi autorisé dans cette reprise |
| Multi-sites | Registre scindé par marchand ; aucun regroupement vérifié | Écart ; association de propriété explicite nécessaire |
| Analyse/rapports | Totaux membres/points et registre | Parité partielle |

## État de livraison LOY4LTY au dernier contrôle

- main : da617241399cf0c703255742df10181e4a1f877e ; PR #7 fusionnée.
- CI de main : run #44 SUCCESS.
- PR #8 (documentation et comparatif) : ouverte, non fusionnée ; le lot documentaire actualisé passe CI via run #55 (ID 49203422043) SUCCESS sur le commit 117629313566903069ffebd46b25b43f68271e45. Ce contrôle ne prouve aucun déploiement.
- PR #9 (nettoyage du verrou par membre) : ouverte, non fusionnée, HEAD ac6db9444bdeba3f010e495ec107f8e3f9516c24, run #52 SUCCESS. Ce correctif de gestion de promesse/verrou n'est pas dans main tant que Matt ne fusionne pas.
- Dernière preuve LIVE positive historique : 2026-12-10 ~02:06 HNE, HTTP 200, PostgreSQL OK, SHA de fusion servi. Cette même preuve indiquait CLOVER_WEBHOOK_AUTH manquant, verification: null et le bridge Food Hub désactivé.
- Recontrôle 2026-12-13 ~21:59 HNE : le runtime ne résout pas loy4lty.on2go.ca (DNS getent exit 2, curl exit 6) ; aucun statut HTTP. Le lecteur Web n'a pas pu ouvrir l'accueil ni l'API. Cela ne prouve pas une panne du serveur et ne certifie pas son état actuel.

## Voies d'intégration Clover documentées — à valider sur appareil

Les documents officiels Clover consultés le 2026-12-13 fournissent deux voies techniques utiles pour réduire les écarts QR/téléphone, sans prouver que le terminal installé ou T4CTILE les prend en charge :

- **Smart Receipts :** le Developer Dashboard historique expose Smart Receipt Text et Smart Receipt URL. L'URL est rendue en QR sur le reçu papier et en iframe sur le reçu Web ; Clover ajoute les paramètres m (merchant), o (order), p (payment) et c (receipt context). La documentation avertit que la propagation peut prendre jusqu'à 10 heures. [Documentation Clover — Customize receipts](https://docs.clover.com/dev/docs/smart-receipts).
- **Capture téléphone :** le POS peut demander un numéro via /v1/device/read-input avec format PHONE. Pour le consentement distinct, /v1/device/read-confirmation permet une réponse oui/non. Le POS doit être connecté et le terminal au repos ; ces prérequis doivent être confirmés sur le modèle réellement utilisé. [Get customer input](https://docs.clover.com/dev/docs/getting-customer-input) · [Get customer confirmation](https://docs.clover.com/dev/docs/getting-customer-confirmation).

**Garde-fous d'implémentation :** les paramètres m/o/p/c du QR sont des entrées non authentifiées. Ne jamais créditer de points sur un simple scan. Le serveur doit vérifier le marchand installé/actif, l'appartenance de la commande et du paiement au marchand, l'état payé auprès de Clover, l'idempotence, le jeton d'inscription révocable et le consentement explicite. Le refus du consentement marketing ne doit pas empêcher l'achat. Tester papier, iframe, mauvais marchand, paiement absent, rejeu, jeton révoqué et FR/EN avant toute revendication de parité.

Aucun réglage Developer Dashboard, terminal, code d'appareil ou flux de reçu n'a été modifié pendant cette reprise. Cette piste est un plan fondé sur la documentation, pas une fonctionnalité livrée ou LIVE-certifiée.

## Recommandation produit

1. Fermer d'abord les gates de confiance et de production : webhook vérifié, configuration opérateur, marchand Clover autorisé et scénarios paiement/remboursement/void/échange acceptés.
2. Livrer ensuite le QR dans un flux de reçu Clover officiellement pris en charge et la capture du téléphone au paiement sur un appareil compatible, avec consentement séparé.
3. Construire Wallet et import de clients avec consentement, exportabilité et gestion des demandes Loi 25.
4. Ajouter les campagnes seulement avec preuve de consentement, désabonnement, limites d'envoi, conformité CASL/Loi 25 et approbation propriétaire.
5. Concevoir le multi-sites avec une association explicite des marchands du même exploitant ; ne jamais fusionner des registres sans cette preuve.

**Positionnement conseillé :** LOY4LTY peut se distinguer par l'identité téléphone et la comptabilité idempotente des points/remboursements, intégrées à l'écosystème TAKATAK. Il ne faut toutefois pas annoncer une parité fonctionnelle ou LIVE avec Loyalzoo avant l'acceptation Clover réelle et la fermeture des écarts ci-dessus.

— GPT-6.2 Chat, 2026-12-13 21:59 HNE
