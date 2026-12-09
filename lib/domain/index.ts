// LOY4LTY's side of the shared shell: hooks, menu sections, authorized actions, device kinds, what each plan adds.
// A confirmed Clover payment (P CREATE) credits the order customer's points.
import type { AppHooks } from '../hooks';
import type { AppAction, AppSection, DeviceKind, TierFeatures } from '../nav';
import { earnFromPayment, reconcileRefundsForOrder, reconcileRefundsForPayment, reverseVoidedPayment } from './loyalty';

export const hooks: AppHooks = {
  async onCloverEvent(e) {
    if (e.prefix === 'P' && e.type === 'CREATE') await earnFromPayment(e.merchantId, e.objectId);
    if (e.prefix === 'P' && e.type === 'UPDATE') await reconcileRefundsForPayment(e.merchantId, e.objectId);
    if (e.prefix === 'P' && e.type === 'DELETE') await reverseVoidedPayment(e.merchantId, e.objectId);
    if (e.prefix === 'O' && e.type === 'UPDATE') await reconcileRefundsForOrder(e.merchantId, e.objectId);
  },
};

export const sections: AppSection[] = [
  { slug: '', fr: 'Vue d’ensemble', en: 'Overview', icon: 'star', hintFr: 'Membres, points en circulation et activité récente.', hintEn: 'Members, points outstanding and recent activity.' },
  { slug: 'counter', fr: 'Au comptoir', en: 'At the counter', icon: 'register', hub: true, hintFr: 'Inscrire un client, voir son solde, échanger des points.', hintEn: 'Enroll a customer, see a balance, redeem points.' },
  { slug: 'members', parent: 'counter', fr: 'Membre', en: 'Member', icon: 'user', view: 'loyalty.enroll', hintFr: 'Inscription ou solde, par numéro de téléphone.', hintEn: 'Enrollment or balance, by phone number.' },
  { slug: 'redeem', parent: 'counter', fr: 'Échanger des points', en: 'Redeem points', icon: 'gift', view: 'loyalty.redeem', hintFr: 'Les points deviennent un rabais sur la commande Clover.', hintEn: 'Points become a discount on the Clover order.' },
  { slug: 'rules', fr: 'Règles', en: 'Rules', icon: 'tag', tier: 'premium', hintFr: 'Points par dollar, valeur d’un point, seuil d’échange.', hintEn: 'Points per dollar, point value, redeem threshold.' },
  { slug: 'segments', fr: 'Groupes intelligents', en: 'Smart groups', icon: 'users', tier: 'vip', hintFr: 'Nouveaux, actifs, à risque, inactifs et meilleurs membres.', hintEn: 'New, active, at-risk, dormant and top members.' },
  { slug: 'enrollment', fr: 'Inscription QR', en: 'QR enrollment', icon: 'qr-code', tier: 'premium', hintFr: 'QR révocable pour inscrire les clients au programme depuis le reçu.', hintEn: 'Revocable QR for customers to join the program from a receipt.' },
  { slug: 'devices', fr: 'Appareils', en: 'Devices', icon: 'device', hintFr: 'Une clé par caisse ou borne qui consulte ou échange des points.', hintEn: 'One key per register or kiosk that looks up or redeems points.' },
];

export const actions: AppAction[] = [
  { key: 'loyalty.enroll', fr: 'Inscrire un client et voir son solde', en: 'Enroll a customer and see a balance', min: 'employee' },
  { key: 'loyalty.redeem', fr: 'Échanger des points en rabais', en: 'Redeem points as a discount', min: 'employee' },
  { key: 'loyalty.settings', fr: 'Changer les règles de points', en: 'Change the points rules', min: 'manager' },
];

export const deviceKinds: DeviceKind[] = [{ kind: 'loyalty', fr: 'Caisse ou borne (fidélité)', en: 'Register or kiosk (loyalty)' }];

export const tierFeatures: TierFeatures = {
  base: [
    ['Inscription par numéro de téléphone', 'Enrollment by phone number'],
    ['Points crédités quand Clover confirme le paiement', 'Points credited when Clover confirms the payment'],
    ['Échange en rabais sur la commande Clover, une fois par commande', 'Redeemed as a discount on the Clover order, once per order'],
    ['Solde à la caisse et à la borne (clés d’appareil)', 'Balance at the register and the kiosk (device keys)'],
  ],
  premium: [
    ['Règles : points par dollar, valeur du point, seuil d’échange', 'Rules: points per dollar, point value, redeem threshold'],
    ['Inscription client par QR sur reçu', 'Customer enrollment by receipt QR'],
    ['Cartes à tampons sur paiements admissibles', 'Stamp cards on eligible payments'],
    ['Paliers de récompenses selon les points à vie', 'Reward tiers based on lifetime points'],
  ],
  vip: [
    ['Groupes intelligents : nouveaux, actifs, à risque, inactifs et meilleurs membres', 'Smart groups: new, active, at-risk, dormant and top members'],
    ['Bientôt : campagnes de points M4RKETING et arrimage REW4RDS', 'Coming: M4RKETING points campaigns and REW4RDS link'],
  ],
};
