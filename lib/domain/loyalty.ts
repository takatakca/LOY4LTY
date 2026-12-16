// LOY4LTY — loyalty by phone number. Clover has no points API: the points ledger lives here, key = the customer's
// phone (E.164) for each merchant.
//  - Earn: when Clover confirms a payment (webhook P), the order's Clover customer (with a phone) earns
//    floor(pre-tax amount in $ × points per $) — tips and taxes never earn. Once per payment. Customers without a phone
//    on the order earn nothing (the staff enters the phone at the counter or the kiosk to attach it).
//  - Redeem: points become a discount on the Clover order before payment (POST orders/{id}/discounts). Once per order.
//  - The other suite apps hear "loy4lty.points_awarded" / "loy4lty.points_redeemed" with a one-way customer reference.
import crypto from 'node:crypto';
import { cloverGet, cloverPost, mpath } from '../clover/api';
import { customerRef, normalizePhone } from '../core/phone';
import { getStore } from '../core/store';
import { emitSuite } from '../suite';

export interface RewardTier { id: string; name: string; minLifetimePoints: number; description?: string }
export interface StampCardSettings { enabled: boolean; stampsRequired: number; rewardPoints: number; title: string }
export interface LoyaltySettings {
  pointsPerDollar: number;
  pointValueCents: number;
  minRedeemPoints: number;
  rewardTiers: RewardTier[];
  stampCard: StampCardSettings;
}
export const DEFAULT_SETTINGS: LoyaltySettings = {
  pointsPerDollar: 1,
  pointValueCents: 5,
  minRedeemPoints: 100,
  rewardTiers: [],
  stampCard: { enabled: false, stampsRequired: 10, rewardPoints: 50, title: 'Carte fidélité' },
};
export interface Member {
  phone: string; name: string | null; points: number; lifetimePoints: number;
  cloverCustomerId: string | null; joinedAt: string; lastActivityAt: string;
  programConsentAt?: string; programConsentVersion?: string; programConsentSource?: string;
}
export interface LedgerEntry {
  phone: string; delta: number;
  reason: 'earn' | 'redeem' | 'refund' | 'void' | 'stamp_reward' | 'stamp_refund' | 'adjust';
  paymentId?: string | null; refundId?: string | null; orderId?: string | null; balanceAfter: number; by: string;
}
export interface StampCardState {
  phone: string; stamps: number; completedCards: number; stampsRequired: number;
  rewardPoints: number; title: string; updatedAt: string;
}
interface StampEvent { phone: string; paymentId: string; active: boolean; at: string }

export const MEMBERS = 'members';
export const LEDGER = 'points';
const memberId = (mid: string, phone: string) => `${mid}:${phone}`;
/** kv index: which payments of a Clover order earned points (lets O UPDATE skip orders without an award). */
const orderAwardKey = (mid: string, orderId: string) => `m:${mid}:loyalty:order-award:${orderId}`;
const voidLedgerId = (mid: string, paymentId: string) => `${mid}:void:${paymentId}`;

async function indexOrderAward(mid: string, orderId: string, paymentId: string): Promise<void> {
  const store = getStore();
  const key = orderAwardKey(mid, orderId);
  const current = await store.getKv<{ paymentIds?: unknown }>(key);
  const ids = new Set(Array.isArray(current?.paymentIds) ? current.paymentIds.filter((id): id is string => typeof id === 'string' && !!id) : []);
  if (ids.has(paymentId)) return;
  ids.add(paymentId);
  await store.setKv(key, { paymentIds: [...ids] });
}

/** Points already taken back by refund rows for one payment (used so a later void never reverses them twice). */
async function refundReversalsFor(mid: string, paymentId: string): Promise<number> {
  const rows = await getStore().list<LedgerEntry>(LEDGER, { merchantId: mid, limit: 10_000 });
  return rows
    .filter((row) => row.data.reason === 'refund' && row.data.paymentId === paymentId)
    .reduce((sum, row) => sum + Math.max(0, -row.data.delta), 0);
}
const settingsKey = (mid: string) => `m:${mid}:loyalty:settings`;

export async function getSettings(mid: string): Promise<LoyaltySettings> {
  const saved = (await getStore().getKv<Partial<LoyaltySettings>>(settingsKey(mid))) ?? {};
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    rewardTiers: Array.isArray(saved.rewardTiers) ? saved.rewardTiers : DEFAULT_SETTINGS.rewardTiers,
    stampCard: { ...DEFAULT_SETTINGS.stampCard, ...(saved.stampCard ?? {}) },
  };
}

export async function saveSettings(mid: string, s: Partial<LoyaltySettings>): Promise<{ ok: true; settings: LoyaltySettings } | { ok: false; error: string }> {
  const current = await getSettings(mid);
  const next: LoyaltySettings = {
    ...current,
    ...s,
    rewardTiers: s.rewardTiers ?? current.rewardTiers,
    stampCard: { ...current.stampCard, ...(s.stampCard ?? {}) },
  };
  if (!(next.pointsPerDollar > 0 && next.pointsPerDollar <= 100)) return { ok: false, error: 'Points per dollar: 0.01 to 100.' };
  if (!Number.isInteger(next.pointValueCents) || next.pointValueCents < 1 || next.pointValueCents > 1000) return { ok: false, error: 'Point value: 1 to 1000 cents.' };
  if (!Number.isInteger(next.minRedeemPoints) || next.minRedeemPoints < 1 || next.minRedeemPoints > 100_000) return { ok: false, error: 'Minimum to redeem: 1 to 100 000 points.' };
  if (!Array.isArray(next.rewardTiers) || next.rewardTiers.length > 8) return { ok: false, error: 'Configure at most 8 reward tiers.' };
  const ids = new Set<string>();
  const thresholds = new Set<number>();
  for (const tier of next.rewardTiers) {
    if (!/^[a-z0-9_-]{1,24}$/.test(tier.id) || ids.has(tier.id) ||
      !tier.name?.trim() || tier.name.trim().length > 30 ||
      !Number.isSafeInteger(tier.minLifetimePoints) || tier.minLifetimePoints < 0 || tier.minLifetimePoints > 10_000_000 ||
      (tier.description ?? '').length > 120 || thresholds.has(tier.minLifetimePoints)) {
      return { ok: false, error: 'Each reward tier needs a unique ID, name and lifetime-points threshold.' };
    }
    ids.add(tier.id); thresholds.add(tier.minLifetimePoints);
  }
  if (typeof next.stampCard.enabled !== 'boolean' ||
      !Number.isInteger(next.stampCard.stampsRequired) || next.stampCard.stampsRequired < 2 || next.stampCard.stampsRequired > 30 ||
      !Number.isInteger(next.stampCard.rewardPoints) || next.stampCard.rewardPoints < 1 || next.stampCard.rewardPoints > 100_000 ||
      !next.stampCard.title.trim() || next.stampCard.title.length > 40) {
    return { ok: false, error: 'Stamp card: goal 2–30, reward 1–100000 points, title up to 40 characters.' };
  }
  const stampChanged = JSON.stringify(current.stampCard) !== JSON.stringify(next.stampCard);
  if (stampChanged) {
    const events = await getStore().list<StampEvent>('stamp_events', { merchantId: mid, limit: 10_000 });
    if (events.length >= 10_000 || events.some((row) => row.data.active)) {
      return { ok: false, error: 'Stamp rules are locked after the first stamp is issued. Finish or retire the current campaign before changing them.' };
    }
  }
  await getStore().setKv(settingsKey(mid), next);
  return { ok: true, settings: next };
}

export async function getMember(mid: string, phone: string): Promise<Member | null> {
  return (await getStore().get<Member>(MEMBERS, memberId(mid, phone)))?.data ?? null;
}

export async function enroll(mid: string, rawPhone: unknown, name?: string | null, cloverCustomerId?: string | null): Promise<{ ok: true; member: Member; created: boolean } | { ok: false; error: string }> {
  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, error: 'Phone number is not valid (10 digits).' };
  const cur = await getMember(mid, phone);
  if (cur) {
    const patch = { ...cur, name: cur.name ?? (name?.trim().slice(0, 60) || null), cloverCustomerId: cur.cloverCustomerId ?? cloverCustomerId ?? null };
    if (patch.name !== cur.name || patch.cloverCustomerId !== cur.cloverCustomerId) await getStore().put(MEMBERS, memberId(mid, phone), mid, patch, cur.joinedAt);
    return { ok: true, member: patch, created: false };
  }
  const now = new Date().toISOString();
  const member: Member = { phone, name: name?.trim().slice(0, 60) || null, points: 0, lifetimePoints: 0, cloverCustomerId: cloverCustomerId ?? null, joinedAt: now, lastActivityAt: now };
  await getStore().put(MEMBERS, memberId(mid, phone), mid, member, now);
  return { ok: true, member, created: true };
}

/** Records QR program consent on the current member row, under the member lock (never from a stale copy). */
export async function recordProgramConsent(
  mid: string, phone: string, consent: { at: string; version: string; source: string },
): Promise<Member | null> {
  return withMember(mid, phone, async () => {
    const current = await getMember(mid, phone);
    if (!current) return null;
    const next: Member = {
      ...current,
      programConsentAt: consent.at,
      programConsentVersion: consent.version,
      programConsentSource: consent.source,
    };
    await getStore().put(MEMBERS, memberId(mid, phone), mid, next, current.joinedAt);
    return next;
  });
}

const locks = new Map<string, Promise<unknown>>();
/** Internal diagnostic for regression tests; this is not exposed through an app route. */
export function __getMemberLockCountForTests(): number {
  return locks.size;
}
/** One change at a time per member (two payments of the same customer arriving together). */
async function withMember<T>(mid: string, phone: string, fn: () => Promise<T>): Promise<T> {
  const key = memberId(mid, phone);
  const prev = locks.get(key) ?? Promise.resolve();
  const run = prev.catch(() => undefined).then(fn);
  // Track a promise that always resolves, so failed operations cannot cause an
  // unhandled rejection. Only the newest queued operation may release the key.
  let tracked: Promise<void>;
  tracked = run.then(
    () => { if (locks.get(key) === tracked) locks.delete(key); },
    () => { if (locks.get(key) === tracked) locks.delete(key); },
  );
  locks.set(key, tracked);
  return run;
}

async function applyDelta(mid: string, phone: string, delta: number, entry: Omit<LedgerEntry, "balanceAfter" | "phone" | "delta">, id: string = crypto.randomUUID()): Promise<Member> {
  const m = (await getMember(mid, phone))!;
  const lifetimeDelta = ['refund', 'void', 'stamp_refund'].includes(entry.reason) ? delta : Math.max(0, delta);
  const next: Member = { ...m, points: m.points + delta, lifetimePoints: Math.max(0, m.lifetimePoints + lifetimeDelta), lastActivityAt: new Date().toISOString() };
  await getStore().put(MEMBERS, memberId(mid, phone), mid, next, m.joinedAt);
  await getStore().put<LedgerEntry>(LEDGER, id, mid, { phone, delta, balanceAfter: next.points, ...entry });
  return next;
}

/** The phone of the Clover customer attached to an order, if any. */
async function orderCustomer(mid: string, orderId: string): Promise<{ phone: string; name: string | null; customerId: string } | null> {
  const o = await cloverGet<any>(mid, mpath(mid, `/orders/${encodeURIComponent(orderId)}`), { expand: 'customers' });
  const c = o.json?.customers?.elements?.[0];
  if (!c?.id) return null;
  const cust = await cloverGet<any>(mid, mpath(mid, `/customers/${encodeURIComponent(c.id)}`), { expand: 'phoneNumbers' });
  const phone = ((cust.json?.phoneNumbers?.elements ?? []) as any[]).map((p) => normalizePhone(p.phoneNumber)).find(Boolean);
  if (!phone) return null;
  const name = [cust.json?.firstName, cust.json?.lastName].filter(Boolean).join(' ').trim() || null;
  return { phone, name, customerId: String(c.id) };
}

/** Refunds returned by Clover's expanded payment object (amounts are integer cents). */
interface CloverRefund { id?: string; amount?: number; createdTime?: number; status?: string; voided?: boolean }
function paymentRefunds(payment: any): CloverRefund[] | null {
  const elements = payment?.refunds?.elements;
  if (elements === undefined) return [];
  if (!Array.isArray(elements)) return null;
  for (const refund of elements) {
    if (typeof refund?.id !== 'string' || !refund.id ||
      !Number.isSafeInteger(Number(refund.amount)) || Number(refund.amount) < 0) return null;
  }
  return elements as CloverRefund[];
}

/** Only completed, non-voided refunds reduce earned points. */
function confirmedRefunds(refunds: CloverRefund[]): CloverRefund[] {
  return refunds.filter((refund) => {
    if (refund.voided === true) return false;
    const status = String(refund.status ?? '').toUpperCase();
    return !['FAIL', 'PENDING', 'CANCELLED', 'CANCELED', 'VOID', 'VOIDED'].includes(status);
  });
}

/**
 * Reconcile all refunds against one original payment. Clover exposes refunds on
 * GET /payments/{id}?expand=refunds and on expanded orders. The refund amount is
 * prorated against the original payment total, then translated back into the
 * original earned-point award. Each Clover refund ID gets one immutable ledger row.
 */
async function applyPaymentRefunds(
  mid: string, paymentId: string, orderId: string, phone: string,
  grossPoints: number, paymentAmount: number, refunds: CloverRefund[],
): Promise<{ netPoints: number; reversedPoints: number }> {
  if (!Number.isSafeInteger(paymentAmount) || paymentAmount <= 0) return { netPoints: grossPoints, reversedPoints: 0 };
  const store = getStore();
  // A voided payment was already settled in full by its void row.
  if (await store.get<LedgerEntry>(LEDGER, voidLedgerId(mid, paymentId))) return { netPoints: 0, reversedPoints: 0 };
  const ordered = [...refunds].filter((r) => typeof r?.id === 'string' && r.id.length > 0)
    .sort((a, b) => Number(a.createdTime ?? 0) - Number(b.createdTime ?? 0) || String(a.id).localeCompare(String(b.id)));
  let cumulativeRefund = 0;
  let previousTarget = grossPoints;
  let reversedPoints = 0;
  for (const refund of ordered) {
    const amount = Number(refund.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) continue;
    cumulativeRefund = Math.min(paymentAmount, cumulativeRefund + amount);
    const target = Math.floor(grossPoints * (paymentAmount - cumulativeRefund) / paymentAmount);
    const ledgerId = `${mid}:refund:${paymentId}:${refund.id}`;
    const prior = await store.get<LedgerEntry>(LEDGER, ledgerId);
    if (prior) {
      reversedPoints += Math.max(0, -prior.data.delta);
      previousTarget = target;
      continue;
    }
    const claimed = await store.claim(`m:${mid}:refund:${paymentId}:${refund.id}`, Date.now());
    if (!claimed) {
      previousTarget = target;
      continue;
    }
    const member = await getMember(mid, phone);
    if (!member) return { netPoints: grossPoints - reversedPoints, reversedPoints };
    const requestedReversal = Math.max(0, previousTarget - target);
    // Keep the spendable balance non-negative. If points were already redeemed,
    // the refund reversal is capped at the member's remaining balance.
    const delta = -Math.min(requestedReversal, Math.max(0, member.points));
    await applyDelta(mid, phone, delta, {
      reason: 'refund', paymentId, orderId, refundId: String(refund.id), by: 'Clover',
    }, ledgerId);
    reversedPoints += -delta;
    previousTarget = target;
  }
  const totalRefund = ordered.reduce((sum, refund) => sum + (Number.isSafeInteger(Number(refund.amount)) && Number(refund.amount) > 0 ? Number(refund.amount) : 0), 0);
  const netPoints = Math.floor(grossPoints * (paymentAmount - Math.min(paymentAmount, totalRefund)) / paymentAmount);
  return { netPoints, reversedPoints };
}

/** Webhook P CREATE: award confirmed payment points once, then apply any refunds already recorded by Clover. */
export async function earnFromPayment(mid: string, paymentId: string): Promise<{ earned: number; reason?: string }> {
  const p = await cloverGet<any>(mid, mpath(mid, `/payments/${encodeURIComponent(paymentId)}`), { expand: 'order,refunds' });
  if (!p.ok || !p.json) return { earned: 0, reason: p.error ?? 'payment not readable' };
  if (p.json.result && p.json.result !== 'SUCCESS') return { earned: 0, reason: 'payment not successful' };
  const orderId = p.json.order?.id;
  if (!orderId) return { earned: 0, reason: 'no order' };
  if (String(p.json.result ?? '').toUpperCase() === 'VOIDED' || p.json.voided === true) return { earned: 0, reason: 'payment voided' };
  const rawRefunds = paymentRefunds(p.json);
  if (!rawRefunds) return { earned: 0, reason: 'Clover refund expansion is malformed; points not awarded' };
  const refunds = confirmedRefunds(rawRefunds);
  const who = await orderCustomer(mid, String(orderId));
  if (!who) return { earned: 0, reason: 'no customer phone on the order' };
  const settings = await getSettings(mid);
  const preTax = Math.max(0, (Number(p.json.amount) || 0) - (Number(p.json.taxAmount) || 0));
  const grossPoints = Math.floor((preTax / 100) * settings.pointsPerDollar);
  if (grossPoints <= 0) return { earned: 0, reason: 'amount too small' };
  await enroll(mid, who.phone, who.name, who.customerId);
  return withMember(mid, who.phone, async () => {
    const store = getStore();
    const baseId = `${mid}:pay:${paymentId}`;
    const existing = await store.get<LedgerEntry>(LEDGER, baseId);
    let awarded = existing?.data.delta ?? grossPoints;
    if (!existing) {
      if (!(await store.claim(`m:${mid}:earn:${paymentId}`, Date.now()))) {
        return { earned: 0, reason: 'payment award already claimed' };
      }
      await applyDelta(mid, who.phone, grossPoints, {
        reason: 'earn', paymentId, orderId: String(orderId), by: 'Clover',
      }, baseId);
      awarded = grossPoints;
    }
    await indexOrderAward(mid, String(orderId), paymentId);
    const reconciled = await applyPaymentRefunds(
      mid, paymentId, String(orderId), who.phone, awarded,
      Number(p.json.amount) || 0, refunds,
    );
    if (reconciled.netPoints > 0) await applyStampForPayment(mid, who.phone, paymentId);
    const member = await getMember(mid, who.phone);
    if (!existing) await emitSuite('points_awarded', {
      merchantId: mid, customerRef: customerRef(mid, who.phone),
      points: reconciled.netPoints, balance: member?.points ?? 0,
    }, `${mid}-earn-${paymentId}`);
    return existing ? { earned: 0, reason: 'already credited' } : { earned: reconciled.netPoints };
  });
}

/** Webhook P UPDATE: reconcile newly recorded partial or full refunds for the original payment. */
export async function reverseVoidedPayment(mid: string, paymentId: string): Promise<{ reversed: number; reason?: string }> {
  const store = getStore();
  const base = await store.get<LedgerEntry>(LEDGER, `${mid}:pay:${paymentId}`);
  if (!base || base.data.reason !== 'earn' || base.data.delta <= 0) return { reversed: 0, reason: 'no loyalty award to reverse' };
  return withMember(mid, base.data.phone, async () => {
    const ledgerId = voidLedgerId(mid, paymentId);
    if (await store.get<LedgerEntry>(LEDGER, ledgerId)) return { reversed: 0, reason: 'payment void already reconciled' };
    if (!(await store.claim(`m:${mid}:void:${paymentId}`, Date.now()))) return { reversed: 0, reason: 'payment void already claimed' };
    const member = await getMember(mid, base.data.phone);
    if (!member) {
      await store.deleteKv(`m:${mid}:void:${paymentId}`);
      return { reversed: 0, reason: 'loyalty member no longer exists' };
    }
    const alreadyReversed = await refundReversalsFor(mid, paymentId);
    const due = Math.max(0, base.data.delta - alreadyReversed);
    const delta = -Math.min(due, Math.max(0, member.points)) || 0;
    await applyDelta(mid, base.data.phone, delta, {
      reason: 'void', paymentId, orderId: base.data.orderId ?? null, by: 'Clover',
    }, ledgerId);
    await reverseStampForPayment(mid, base.data.phone, paymentId);
    return { reversed: -delta };
  });
}

export async function reconcileRefundsForPayment(mid: string, paymentId: string): Promise<{ reversed: number; reason?: string }> {
  const p = await cloverGet<any>(mid, mpath(mid, `/payments/${encodeURIComponent(paymentId)}`), { expand: 'order,refunds' });
  if (!p.ok || !p.json) return { reversed: 0, reason: p.error ?? 'payment not readable' };
  const orderId = p.json.order?.id;
  if (!orderId) return { reversed: 0, reason: 'no order' };
  if (String(p.json.result ?? '').toUpperCase() === 'VOIDED' || p.json.voided === true) return reverseVoidedPayment(mid, paymentId);
  const rawRefunds = paymentRefunds(p.json);
  if (!rawRefunds) return { reversed: 0, reason: 'Clover refund expansion is malformed; reconciliation refused' };
  const refunds = confirmedRefunds(rawRefunds);
  if (!refunds.length) return { reversed: 0 };
  const base = await getStore().get<LedgerEntry>(LEDGER, `${mid}:pay:${paymentId}`);
  if (!base) {
    const earned = await earnFromPayment(mid, paymentId);
    return { reversed: 0, reason: earned.reason ?? 'original payment award reconciled' };
  }
  const paymentAmount = Number(p.json.amount) || 0;
  const totalRefunded = refunds.reduce((sum, refund) => sum + (Number(refund.amount) || 0), 0);
  const result = await withMember(mid, base.data.phone, async () => {
    const applied = await applyPaymentRefunds(
      mid, paymentId, String(orderId), base.data.phone, base.data.delta, paymentAmount, refunds,
    );
    if (paymentAmount > 0 && totalRefunded >= paymentAmount) {
      await reverseStampForPayment(mid, base.data.phone, paymentId);
    }
    return applied;
  });
  return { reversed: result.reversedPoints };
}

/** Webhook O UPDATE fallback: Clover marks refunded orders REFUNDED/CREDITED/PARTIALLY_REFUNDED. */
export async function reconcileRefundsForOrder(mid: string, orderId: string): Promise<{ payments: number; reversed: number }> {
  // Avoid Clover API work (and ledger scans) for orders that never earned loyalty points:
  // O UPDATE fires on every order change, so this lookup is a single kv read.
  const index = await getStore().getKv<{ paymentIds?: unknown }>(orderAwardKey(mid, orderId));
  const awardedPaymentIds = Array.isArray(index?.paymentIds)
    ? index.paymentIds.filter((id): id is string => typeof id === 'string' && !!id)
    : [];
  if (!awardedPaymentIds.length) return { payments: 0, reversed: 0 };
  const order = await cloverGet<any>(mid, mpath(mid, `/orders/${encodeURIComponent(orderId)}`), { expand: 'payments,refunds' });
  if (!order.ok || !order.json) return { payments: 0, reversed: 0 };
  const state = String(order.json.paymentState ?? '').toUpperCase();
  const refunds = Array.isArray(order.json.refunds?.elements) ? order.json.refunds.elements : [];
  if (!['VOIDED', 'REFUNDED', 'CREDITED', 'PARTIALLY_REFUNDED'].includes(state) && !refunds.length) return { payments: 0, reversed: 0 };
  const ids = new Set(awardedPaymentIds);
  let reversed = 0;
  for (const id of ids) {
    const result = state === 'VOIDED'
      ? await reverseVoidedPayment(mid, id)
      : await reconcileRefundsForPayment(mid, id);
    reversed += result.reversed;
  }
  return { payments: ids.size, reversed };
}

/** Points → discount on a Clover order (before payment). Once per order. */
export async function redeem(mid: string, rawPhone: unknown, points: number, orderId: string, by = 'Comptoir'): Promise<{ ok: true; discountCents: number; balance: number } | { ok: false; error: string }> {
  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, error: 'Phone number is not valid.' };
  if (!/^[A-Z0-9]{8,20}$/i.test(orderId)) return { ok: false, error: 'Clover order ID is not valid.' };
  const s = await getSettings(mid);
  if (!Number.isInteger(points) || points < s.minRedeemPoints) return { ok: false, error: `Minimum ${s.minRedeemPoints} points.` };
  return withMember(mid, phone, async () => {
    const m = await getMember(mid, phone);
    if (!m) return { ok: false as const, error: 'Not a member.' };
    if (m.points < points) return { ok: false as const, error: `Only ${m.points} points available.` };
    if (!(await getStore().claim(`m:${mid}:redeem:${orderId}`, Date.now()))) return { ok: false as const, error: 'Points were already used on this order.' };
    const discountCents = points * s.pointValueCents;
    const r = await cloverPost(mid, mpath(mid, `/orders/${encodeURIComponent(orderId)}/discounts`), { name: `LOY4LTY (${points} pts)`, amount: -discountCents });
    if (!r.ok) { await getStore().deleteKv(`m:${mid}:redeem:${orderId}`); return { ok: false as const, error: r.error ?? 'Clover refused the discount.' }; }
    const next = await applyDelta(mid, phone, -points, { reason: 'redeem', orderId, by: by.slice(0, 60) });
    await emitSuite('points_redeemed', { merchantId: mid, customerRef: customerRef(mid, phone), points, discountCents, balance: next.points }, `${mid}-redeem-${orderId}`);
    return { ok: true as const, discountCents, balance: next.points };
  });
}

export async function stats(mid: string): Promise<{ members: number; points: number; liabilityCents: number }> {
  const s = await getSettings(mid);
  const all = (await getStore().list<Member>(MEMBERS, { merchantId: mid, limit: 100_000 })).map((d) => d.data);
  const points = all.reduce((t, m) => t + m.points, 0);
  return { members: all.length, points, liabilityCents: points * s.pointValueCents };
}

export async function recentLedger(mid: string, limit = 20): Promise<LedgerEntry[]> {
  return (await getStore().list<LedgerEntry>(LEDGER, { merchantId: mid, limit })).map((d) => d.data);
}

const stampCardId = (mid: string, phone: string) => `${mid}:${phone}`;
const stampEventId = (mid: string, paymentId: string) => `${mid}:${paymentId}`;

async function refreshStampCard(mid: string, phone: string, paymentId: string): Promise<void> {
  const settings = await getSettings(mid);
  const config = settings.stampCard;
  if (!config.enabled) return;
  const store = getStore();
  const rows = await store.list<StampEvent>('stamp_events', { merchantId: mid, limit: 10_000 });
  const activeCount = rows.filter((row) => row.data.phone === phone && row.data.active).length;
  const cardId = stampCardId(mid, phone);
  const previous = (await store.get<StampCardState>('stamp_cards', cardId))?.data;
  const sameCampaign = previous &&
    previous.stampsRequired === config.stampsRequired &&
    previous.rewardPoints === config.rewardPoints &&
    previous.title === config.title;
  const previousCompleted = sameCampaign ? previous.completedCards : 0;
  const completedCards = Math.floor(activeCount / config.stampsRequired);
  const deltaCards = completedCards - previousCompleted;
  if (deltaCards > 0) {
    const bonus = config.rewardPoints * deltaCards;
    await applyDelta(mid, phone, bonus, {
      reason: 'stamp_reward', paymentId, by: 'LOY4LTY',
    }, `${mid}:stamp-reward:${paymentId}`);
  } else if (deltaCards < 0) {
    const member = await getMember(mid, phone);
    const reversal = -Math.min(config.rewardPoints * -deltaCards, Math.max(0, member?.points ?? 0));
    await applyDelta(mid, phone, reversal, {
      reason: 'stamp_refund', paymentId, by: 'Clover',
    }, `${mid}:stamp-refund:${paymentId}`);
  }
  await store.put<StampCardState>('stamp_cards', cardId, mid, {
    phone,
    stamps: activeCount % config.stampsRequired,
    completedCards,
    stampsRequired: config.stampsRequired,
    rewardPoints: config.rewardPoints,
    title: config.title,
    updatedAt: new Date().toISOString(),
  });
}

/** One stamp per successful, non-fully-refunded payment. The payment ID is the idempotency key. */
async function applyStampForPayment(mid: string, phone: string, paymentId: string): Promise<void> {
  const settings = await getSettings(mid);
  if (!settings.stampCard.enabled) return;
  const store = getStore();
  const id = stampEventId(mid, paymentId);
  if (await store.get<StampEvent>('stamp_events', id)) return;
  if (!(await store.claim(`m:${mid}:stamp:${paymentId}`, Date.now()))) return;
  await store.put<StampEvent>('stamp_events', id, mid, {
    phone, paymentId, active: true, at: new Date().toISOString(),
  });
  await refreshStampCard(mid, phone, paymentId);
}

/** A full refund or void removes its payment's stamp and reverses a card reward if that threshold is lost. */
async function reverseStampForPayment(mid: string, phone: string, paymentId: string): Promise<void> {
  const store = getStore();
  const id = stampEventId(mid, paymentId);
  const event = await store.get<StampEvent>('stamp_events', id);
  if (!event?.data.active || event.data.phone !== phone) return;
  await store.put<StampEvent>('stamp_events', id, mid, { ...event.data, active: false });
  await refreshStampCard(mid, phone, paymentId);
}

export async function memberLoyaltyStatus(mid: string, phone: string): Promise<{
  rewardTier: RewardTier | null;
  stampCard: StampCardState | null;
}> {
  const [member, settings, card] = await Promise.all([
    getMember(mid, phone),
    getSettings(mid),
    getStore().get<StampCardState>('stamp_cards', stampCardId(mid, phone)),
  ]);
  if (!member) return { rewardTier: null, stampCard: null };
  const rewardTier = [...settings.rewardTiers]
    .filter((tier) => member.lifetimePoints >= tier.minLifetimePoints)
    .sort((a, b) => b.minLifetimePoints - a.minLifetimePoints)[0] ?? null;
  const stampCard = settings.stampCard.enabled
    ? card?.data ?? {
      phone, stamps: 0, completedCards: 0,
      stampsRequired: settings.stampCard.stampsRequired,
      rewardPoints: settings.stampCard.rewardPoints,
      title: settings.stampCard.title,
      updatedAt: new Date().toISOString(),
    }
    : null;
  return { rewardTier, stampCard };
}


export interface LoyaltySegments {
  newMembers: Member[];
  activeMembers: Member[];
  atRiskMembers: Member[];
  dormantMembers: Member[];
  topMembers: Member[];
  counts: { newMembers: number; activeMembers: number; atRiskMembers: number; dormantMembers: number; topMembers: number };
  truncated: boolean;
}

/** Read-only behavior groups inspired by smart-group loyalty tools; no customer messages are sent. */
export async function memberSegments(mid: string): Promise<LoyaltySegments> {
  const rows = await getStore().list<Member>(MEMBERS, { merchantId: mid, limit: 10_000 });
  const members = rows.map((row) => row.data);
  const now = Date.now();
  const days = (iso: string) => {
    const time = Date.parse(iso);
    return Number.isFinite(time) ? Math.max(0, (now - time) / 86_400_000) : Number.POSITIVE_INFINITY;
  };
  const groups: LoyaltySegments = {
    newMembers: [], activeMembers: [], atRiskMembers: [], dormantMembers: [], topMembers: [],
    counts: { newMembers: 0, activeMembers: 0, atRiskMembers: 0, dormantMembers: 0, topMembers: 0 },
    truncated: rows.length >= 10_000,
  };
  for (const member of members) {
    const sinceJoined = days(member.joinedAt);
    const sinceActivity = days(member.lastActivityAt);
    if (sinceJoined <= 30) groups.newMembers.push(member);
    else if (sinceActivity <= 30) groups.activeMembers.push(member);
    else if (sinceActivity <= 90) groups.atRiskMembers.push(member);
    else groups.dormantMembers.push(member);
  }
  const ranked = [...members].filter((m) => m.lifetimePoints > 0).sort((a, b) => b.lifetimePoints - a.lifetimePoints);
  if (ranked.length) {
    const topCount = Math.max(1, Math.ceil(ranked.length * 0.1));
    groups.topMembers = ranked.slice(0, topCount);
  }
  groups.counts = {
    newMembers: groups.newMembers.length,
    activeMembers: groups.activeMembers.length,
    atRiskMembers: groups.atRiskMembers.length,
    dormantMembers: groups.dormantMembers.length,
    topMembers: groups.topMembers.length,
  };
  for (const key of ['newMembers', 'activeMembers', 'atRiskMembers', 'dormantMembers', 'topMembers'] as const) {
    groups[key] = groups[key].slice(0, 20);
  }
  return groups;
}
