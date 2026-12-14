# Analyse du concurrent direct — Loyalzoo Digital Loyalty (Clover)

**Revue publique :** 2026-12-13  
**Périmètre :** pages publiques Loyalzoo, Clover App Market et centre d'aide. Aucun compte, essai, abonnement, contact fournisseur ou achat utilisé.

## Concurrent retenu

**Loyalzoo Digital Loyalty** — intégration Clover POS.  
Fiche App Market consultée : https://www.clover.com/appmarket/apps/2VKM3WHYNBTYJ

Le résultat public App Market consulté affiche une note de **4,71/5 sur 145 avis** et le plan Grow à **77 $/mois**. La page de tarification Loyalzoo affiche également Grow à **77 $/mois** et Smart à **167 $/mois**, avec essai de 7 jours. Le symbole monétaire est celui de la page consultée : ne pas supposer qu'il s'agit de CAD ni transposer ces prix à la tarification canadienne Clover sans vérifier le portail régional.

Sources :
- https://www.clover.com/appmarket/apps/2VKM3WHYNBTYJ
- https://loyalzoo.com/integrations/clover/
- https://loyalzoo.com/pricing/
- https://help.loyalzoo.com/en/articles/9083846-sign-up-customers-using-receipts-clover-godaddy-poynt-and-mx-pos
- https://help.loyalzoo.com/en/articles/5311903-automatic-loyalty-points-on-clover
- https://help.loyalzoo.com/en/articles/17297185-loyalzoo-plan-comparison

## Capacités publiques vérifiées

1. **Points et cartes à tampons :** règles personnalisables sur les achats/visites, récompenses par paliers.
2. **Intégration Clover au comptoir :** bouton Loyalzoo dans les flux Register/Sales/Orders ; le client peut être associé à la commande par sélection au comptoir, check-in client, saisie téléphone/courriel pour le reçu ou reconnaissance d'une carte de paiement déjà utilisée.
3. **Inscription par QR sur reçu :** QR imprimé sur le reçu Clover pour inscription ou attribution de points post-achat ; réglage activable/désactivable.
4. **Groupes intelligents et campagnes ciblées :** segments par comportement/étapes, promotions ciblées, messages automatiques ou manuels par SMS, courriel et push.
5. **Wallet et import :** cartes Apple Wallet et Google Wallet personnalisées, PWA client et import de clients existants.
6. **Multi-sites et rapports :** reconnaissance de clients entre succursales, tableaux de bord et rapports.

Le Clover App Market décrit également des récompenses spécifiques aux groupes et des fonctions de marketing ciblé. Les détails peuvent varier selon le plan et le marché.

## Comparaison avec LOY4LTY — état réel, sans confondre code et acceptation LIVE

| Capacité | LOY4LTY au 2026-12-13 | Écart face à Loyalzoo |
|---|---|---|
| Identité client téléphone E.164 | Registre par téléphone dans le code fusionné | Différenciateur potentiel ; parcours de capture au paiement encore à valider |
| Attribution de points | Webhooks Clover et écriture idempotente dans le code | Pas de preuve fraîche de réception webhook authentifiée ; `CLOVER_WEBHOOK_AUTH` manquant dans la dernière preuve |
| Remboursements/voids | Réconciliation partielle/complète, plafonnement et idempotence fusionnés via PR #7 | Parité de code ; acceptation sur transactions LIVE autorisées requise |
| Échange sur commande | Fonction du code de base | Acceptation réelle sur marchand autorisé non documentée |
| Groupes intelligents VIP | Nouveaux, actifs, à risque, inactifs, top 10 % ; lecture seule | Fonction présente dans main ; campagne ciblée non intégrée |
| Paliers client | Configurables selon points gagnés à vie | Palier descriptif ; avantage/remise automatique non implémenté |
| Cartes à tampons | Tampon idempotent par paiement ; bonus à complétion ; retrait sur remboursement intégral/void | Fonction dans main ; cycle de vie/archivage de campagne avancé absent |
| Inscription QR | Jeton révocable, hash stocké, formulaire téléphone + consentement au programme, SVG local | Pas d'injection automatique au reçu Clover ni de preuve d'impression sur appareil |
| Check-in client autonome | Pas d'écran client autonome vérifié | Écart |
| Wallet Apple/Google | Non implémenté | Écart |
| Import de clients | Non implémenté | Écart |
| Campagnes email/SMS/push | Non implémentées | Écart ; aucun envoi autorisé dans cette reprise |
| Multi-sites | Registre scindé par marchand ; aucun regroupement multi-sites vérifié | Écart de parité ; nécessite cartographie de propriété explicite |
| Analyse/rapports | Totaux membres/points et registre | Parité partielle |

## État de livraison LOY4LTY

- PR #7 fusionnée le 2026-12-10 ; main `da617241399cf0c703255742df10181e4a1f877e`.
- CI GitHub Actions run #44 SUCCESS : Node 22, typecheck, tests et build.
- Déploiement Coolify historiquement confirmé le 2026-12-10 à ~02:06 HNE : HTTP 200, PostgreSQL OK, SHA de fusion servi.
- La même preuve LIVE indiquait `CLOVER_WEBHOOK_AUTH` manquant, `verification: null` et bridge Food Hub `off`.
- Contrôle du 2026-12-13 non concluant : DNS/réseau du vérificateur n'a pas permis d'obtenir une réponse HTTP. Aucune affirmation de disponibilité ou de panne actuelle.

## Recommandation produit

1. Fermer d'abord les gates de confiance et de production : webhook vérifié, configuration Coolify, marchand Clover autorisé et scénarios paiement/remboursement/void/échange acceptés.
2. Livrer ensuite l'intégration QR au reçu sur un modèle Clover réellement pris en charge et une capture téléphone dans le parcours de paiement.
3. Construire le portefeuille client (Wallet) et l'import avec consentement et exportabilité claire.
4. Ajouter les campagnes seulement avec preuve de consentement, désabonnement, limites d'envoi, règles CASL/Loi 25 et approbation propriétaire.
5. Concevoir le multi-sites avec une association explicite des marchands appartenant au même exploitant ; ne jamais fusionner des registres de marchands sans cette preuve.

**Positionnement conseillé :** LOY4LTY peut se distinguer par l'identité téléphone et la comptabilité points/remboursements idempotente, intégrées à l'écosystème TAKATAK. Il ne faut toutefois pas annoncer une parité fonctionnelle ou LIVE avec Loyalzoo avant l'acceptation Clover réelle et la fermeture des écarts ci-dessus.

— GPT-6 Chat, 2026-12-13
