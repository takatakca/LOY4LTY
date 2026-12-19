// LOY4LTY: points from confirmed Clover payments (once), redeem as a Clover discount (once per order), rules.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __getMemberLockCountForTests, earnFromPayment, enroll, getMember, memberLoyaltyStatus, redeem, reconcileRefundsForPayment, saveSettings, stats } from '@/lib/domain/loyalty';
import { createEnrollmentToken, enrollFromQr, NEW_MEMBERS_PER_IP_PER_HOUR, verifyEnrollmentToken } from '@/lib/domain/enrollment';
import QRCode from 'qrcode-svg';
import { hooks } from '@/lib/domain';
import { connect, fakeClover, MID } from './helpers';

let payment: any;
let calls: ReturnType<typeof fakeClover>;
beforeEach(async () => {
  payment = { id: 'PAY000000001', result: 'SUCCESS', amount: 2875, taxAmount: 375, tipAmount: 500, order: { id: 'ORDER0000001' } };
  calls = fakeClover([(u, init) => {
    if (u.pathname.endsWith('/payments/PAY000000001')) return payment;
    if (u.pathname.endsWith('/orders/ORDER0000001')) return { id: 'ORDER0000001', customers: { elements: [{ id: 'CUST00000001' }] } };
    if (u.pathname.endsWith('/orders/ORDER0000002')) return { id: 'ORDER0000002' };
    if (u.pathname.endsWith('/customers/CUST00000001')) return { id: 'CUST00000001', firstName: 'Ana', phoneNumbers: { elements: [{ phoneNumber: '(514) 555-0101' }] } };
    if (u.pathname.endsWith('/discounts') && init?.method === 'POST') return { id: 'DISC00000001' };
    return undefined;
  }]);
  await connect();
});
afterEach(() => vi.unstubAllGlobals());

/** Re-stubs fetch with the base fixtures plus extra paths, keeping the store (fakeClover() would reset it). */
function stubCloverWith(extra: Record<string, () => unknown>) {
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
    const url = new URL(String(input));
    const path = url.pathname;
    const hit = Object.entries(extra).find(([suffix]) => path.endsWith(suffix));
    const payload = hit ? hit[1]()
      : path.endsWith('/payments/PAY000000001') ? payment
      : path.endsWith('/orders/ORDER0000001') ? { id: 'ORDER0000001', customers: { elements: [{ id: 'CUST00000001' }] } }
      : path.endsWith('/customers/CUST00000001') ? { id: 'CUST00000001', firstName: 'Ana', phoneNumbers: { elements: [{ phoneNumber: '(514) 555-0101' }] } }
      : {};
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
  }));
}

describe('earning', () => {
  it('credits floor(pre-tax $) once per payment, auto-enrolling the order customer', async () => {
    expect(await earnFromPayment(MID, 'PAY000000001')).toEqual({ earned: 25 });
    expect(await earnFromPayment(MID, 'PAY000000001')).toMatchObject({ earned: 0, reason: 'already credited' });
    const m = await getMember(MID, '+15145550101');
    expect(m).toMatchObject({ points: 25, lifetimePoints: 25, name: 'Ana', cloverCustomerId: 'CUST00000001' });
  });

  it('ignores failed payments and orders without a customer phone', async () => {
    payment.result = 'FAIL';
    expect(await earnFromPayment(MID, 'PAY000000001')).toMatchObject({ earned: 0 });
    payment = { ...payment, result: 'SUCCESS', order: { id: 'ORDER0000002' } };
    expect(await earnFromPayment(MID, 'PAY000000001')).toMatchObject({ earned: 0, reason: 'no customer phone on the order' });
  });

  it('reverses points proportionally on a partial Clover refund, once per refund ID', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    payment.refunds = { elements: [{ id: 'REFUND000001', amount: 1150, createdTime: 2 }] };
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 2 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(15);
    const refund = await import('@/lib/core/store').then(({ getStore }) => getStore().get<any>('points', `${MID}:refund:PAY000000001:REFUND000001`));
    expect(refund?.data).toMatchObject({ delta: -10, reason: 'refund', paymentId: 'PAY000000001', refundId: 'REFUND000001' });
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 3 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(15);
  });

  it('reverses the complete award when Clover reports a full refund', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    payment.refunds = { elements: [{ id: 'REFUND000002', amount: 2875, createdTime: 2 }] };
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 2 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(0);
  });

  it('reverses an awarded payment when Clover marks it VOIDED', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    payment.result = 'VOIDED';
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 2 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(0);
    const row = await import('@/lib/core/store').then(({ getStore }) => getStore().get<any>('points', `${MID}:void:PAY000000001`));
    expect(row?.data).toMatchObject({ delta: -25, reason: 'void', paymentId: 'PAY000000001' });
  });

  it('reverses an awarded payment on a Clover payment DELETE event', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'DELETE', ts: 2 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(0);
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'DELETE', ts: 3 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(0);
  });

  it('ignores failed, pending, or voided refunds', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    payment.refunds = { elements: [
      { id: 'REFUNDFAIL0001', amount: 1000, status: 'FAIL', createdTime: 1 },
      { id: 'REFUNDPEND001', amount: 1000, status: 'PENDING', createdTime: 2 },
      { id: 'REFUNDVOID001', amount: 1000, status: 'SUCCESS', voided: true, createdTime: 3 },
      { id: 'REFUNDCANCEL001', amount: 1000, status: 'CANCELLED', createdTime: 4 },
      { id: 'REFUNDVOID002', amount: 1000, status: 'VOIDED', createdTime: 5 },
    ] };
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 4 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
  });

  it('skips Clover order lookups when the order has no LOY4LTY award', async () => {
    const before = calls.length;
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'O', objectId: 'ORDER0000002', type: 'UPDATE', ts: 2 });
    expect(calls).toHaveLength(before);
  });

  it('does not leave points outstanding when the refund arrives before the payment CREATE webhook', async () => {
    payment.refunds = { elements: [{ id: 'REFUND000003', amount: 2875, createdTime: 1 }] };
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'CREATE', ts: 2 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(0);
  });

  it('uses the Clover order UPDATE as a refund reconciliation fallback', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    payment.refunds = { elements: [{ id: 'REFUND000004', amount: 2875, createdTime: 2 }] };
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      const payload = url.pathname.endsWith('/orders/ORDER0000001')
        ? { id: 'ORDER0000001', paymentState: 'REFUNDED', refunds: { elements: [{ id: 'REFUND000004', amount: 2875, payment: { id: 'PAY000000001' } }] } }
        : url.pathname.endsWith('/payments/PAY000000001') ? payment : {};
      return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
    }));
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'O', objectId: 'ORDER0000001', type: 'UPDATE', ts: 2 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(0);
  });

  it('never reverses more than the award when a void follows a partial refund', async () => {
    // Second payment on another order for the same customer, so the balance is larger than the first award.
    const second = { id: 'PAY000000002', result: 'SUCCESS', amount: 2500, taxAmount: 0, order: { id: 'ORDER0000003' } };
    stubCloverWith({ '/payments/PAY000000002': () => second, '/orders/ORDER0000003': () => ({ id: 'ORDER0000003', customers: { elements: [{ id: 'CUST00000001' }] } }) });
    await earnFromPayment(MID, 'PAY000000001'); // +25
    payment.refunds = { elements: [{ id: 'REFUNDPART01', amount: 1000, createdTime: 1 }] };
    await reconcileRefundsForPayment(MID, 'PAY000000001'); // -9 (target 16)
    await earnFromPayment(MID, 'PAY000000002'); // +25
    expect((await getMember(MID, '+15145550101'))?.points).toBe(41);
    payment.result = 'VOIDED';
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 3 });
    // Only the 16 points still standing from PAY000000001 come off; PAY000000002's 25 stay.
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 4 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
  });

  it('ignores refunds reported after the payment was voided', async () => {
    const second = { id: 'PAY000000002', result: 'SUCCESS', amount: 2500, taxAmount: 0, order: { id: 'ORDER0000003' } };
    stubCloverWith({ '/payments/PAY000000002': () => second, '/orders/ORDER0000003': () => ({ id: 'ORDER0000003', customers: { elements: [{ id: 'CUST00000001' }] } }) });
    await earnFromPayment(MID, 'PAY000000001');
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'DELETE', ts: 2 });
    await earnFromPayment(MID, 'PAY000000002');
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
    payment.refunds = { elements: [{ id: 'REFUNDLATE01', amount: 2875, createdTime: 5 }] };
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'UPDATE', ts: 5 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
  });

  it('indexes awarded orders so an order UPDATE needs no ledger scan', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    const { getStore } = await import('@/lib/core/store');
    expect(await getStore().getKv(`m:${MID}:loyalty:order-award:ORDER0000001`)).toEqual({ paymentIds: ['PAY000000001'] });
    await earnFromPayment(MID, 'PAY000000001'); // replay: index unchanged
    expect(await getStore().getKv(`m:${MID}:loyalty:order-award:ORDER0000001`)).toEqual({ paymentIds: ['PAY000000001'] });
  });

  it('runs from the Clover webhook hook', async () => {
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'CREATE', ts: 1 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
  });
});

describe('redeeming', () => {
  it('puts a discount on the Clover order and takes the points off, once per order', async () => {
    await enroll(MID, '514-555-0101', 'Ana');
    await saveSettings(MID, { minRedeemPoints: 10 });
    expect(await redeem(MID, '5145550101', 10, 'ORDER0000001')).toMatchObject({ ok: false, error: expect.stringMatching(/Only 0/) });
    await earnFromPayment(MID, 'PAY000000001');
    expect(await redeem(MID, '5145550101', 5, 'ORDER0000001')).toMatchObject({ ok: false, error: 'Minimum 10 points.' });
    expect(await redeem(MID, '5145550101', 20, 'ORDER0000001')).toEqual({ ok: true, discountCents: 100, balance: 5 });
    const d = calls.find((c) => c.path.endsWith('/orders/ORDER0000001/discounts'))!;
    expect(d.body).toEqual({ name: 'LOY4LTY (20 pts)', amount: -100 });
    expect(await redeem(MID, '5145550101', 5, 'ORDER0000001')).toMatchObject({ ok: false });
    expect(await stats(MID)).toEqual({ members: 1, points: 5, liabilityCents: 25 });
  });

  it('refuses bad rules and bad phones', async () => {
    expect(await saveSettings(MID, { pointValueCents: 0 })).toMatchObject({ ok: false });
    expect(await enroll(MID, '123')).toMatchObject({ ok: false });
  });
});


describe('QR enrollment, reward tiers and stamp cards', () => {
  it('generates a local SVG QR, requires program consent, and revokes older enrollment links', async () => {
    const token = await createEnrollmentToken(MID);
    expect(await verifyEnrollmentToken(MID, token)).toBe(true);
    const svg = new QRCode({ content: `https://loy4lty.example/join/${MID}?token=${token}`, width: 256, height: 256 }).svg();
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');

    expect(await enrollFromQr(MID, token, '5145550123', 'Sam', false)).toMatchObject({ ok: false });
    const joined = await enrollFromQr(MID, token, '5145550123', 'Sam', true);
    expect(joined).toMatchObject({ ok: true, created: true, member: {
      phone: '+15145550123',
      programConsentVersion: 'LOY4LTY-QR-2026-12-09',
      programConsentSource: 'receipt_qr',
    } });
    const rotated = await createEnrollmentToken(MID);
    expect(await verifyEnrollmentToken(MID, token)).toBe(false);
    expect(await verifyEnrollmentToken(MID, rotated)).toBe(true);
  });

  it('keeps points already credited when an existing member joins through the QR page', async () => {
    await earnFromPayment(MID, 'PAY000000001');
    const token = await createEnrollmentToken(MID);
    const joined = await enrollFromQr(MID, token, '(514) 555-0101', 'Ana', true);
    expect(joined).toMatchObject({ ok: true, created: false, member: { points: 25, programConsentSource: 'receipt_qr' } });
    expect((await getMember(MID, '+15145550101'))).toMatchObject({ points: 25, lifetimePoints: 25, programConsentSource: 'receipt_qr' });
  });

  it('releases the per-member lock after recording QR program consent', async () => {
    const token = await createEnrollmentToken(MID);
    const joined = await enrollFromQr(MID, token, '5145550188', 'Test', true, '203.0.113.8');
    expect(joined).toMatchObject({ ok: true, created: true });
    expect(__getMemberLockCountForTests()).toBe(0);
  });

  it('limits how many new members one connection can create per hour', async () => {
    const token = await createEnrollmentToken(MID);
    for (let i = 0; i < NEW_MEMBERS_PER_IP_PER_HOUR; i++) {
      const phone = `51455502${String(i).padStart(2, '0')}`;
      expect(await enrollFromQr(MID, token, phone, null, true, '203.0.113.7')).toMatchObject({ ok: true, created: true });
    }
    expect(await enrollFromQr(MID, token, '5145550299', null, true, '203.0.113.7'))
      .toMatchObject({ ok: false, error: expect.stringContaining('Too many') });
    expect(await enrollFromQr(MID, token, '5145550299', null, true, '198.51.100.9')).toMatchObject({ ok: true, created: true });
  });

  it('assigns the highest configured reward tier from lifetime points, not current balance', async () => {
    await saveSettings(MID, { rewardTiers: [
      { id: 'silver', name: 'Argent', minLifetimePoints: 20, description: 'Avantages Argent' },
      { id: 'gold', name: 'Or', minLifetimePoints: 100, description: 'Avantages Or' },
    ] });
    await earnFromPayment(MID, 'PAY000000001');
    const status = await memberLoyaltyStatus(MID, '+15145550101');
    expect(status.rewardTier).toMatchObject({ id: 'silver', name: 'Argent', minLifetimePoints: 20 });
  });

  it('awards one stamp per payment, grants the completed-card bonus once, and reverses it on a full refund', async () => {
    await saveSettings(MID, { stampCard: { enabled: true, stampsRequired: 2, rewardPoints: 10, title: 'Café' } });
    const payments: Record<string, any> = {
      PAY000000001: { id: 'PAY000000001', result: 'SUCCESS', amount: 2875, taxAmount: 375, order: { id: 'ORDER0000001' } },
      PAY000000002: { id: 'PAY000000002', result: 'SUCCESS', amount: 2875, taxAmount: 375, order: { id: 'ORDER0000002' } },
    };
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      let payload: any = {};
      const paymentMatch = /\/payments\/(PAY[0-9]+)/.exec(url.pathname);
      const orderMatch = /\/orders\/(ORDER[0-9]+)/.exec(url.pathname);
      const customerMatch = /\/customers\/(CUST[0-9]+)/.exec(url.pathname);
      if (paymentMatch) payload = payments[paymentMatch[1]] ?? {};
      else if (orderMatch) payload = { id: orderMatch[1], customers: { elements: [{ id: 'CUST00000001' }] } };
      else if (customerMatch) payload = { id: customerMatch[1], phoneNumbers: { elements: [{ phoneNumber: '(514) 555-0101' }] } };
      return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
    }));

    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000001', type: 'CREATE', ts: 1 });
    let status = await memberLoyaltyStatus(MID, '+15145550101');
    expect(status.stampCard).toMatchObject({ stamps: 1, completedCards: 0, stampsRequired: 2 });
    expect(await saveSettings(MID, { stampCard: { enabled: true, stampsRequired: 3, rewardPoints: 20, title: 'Nouvelle carte' } }))
      .toMatchObject({ ok: false, error: expect.stringMatching(/locked/) });

    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000002', type: 'CREATE', ts: 2 });
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAY000000002', type: 'CREATE', ts: 3 });
    expect((await getMember(MID, '+15145550101'))?.points).toBe(60);
    status = await memberLoyaltyStatus(MID, '+15145550101');
    expect(status.stampCard).toMatchObject({ stamps: 0, completedCards: 1 });

    payments.PAY000000002.refunds = { elements: [{ id: 'REFUNDSTAMP0002', amount: 2875, createdTime: 4 }] };
    await reconcileRefundsForPayment(MID, 'PAY000000002');
    expect((await getMember(MID, '+15145550101'))?.points).toBe(25);
    status = await memberLoyaltyStatus(MID, '+15145550101');
    expect(status.stampCard).toMatchObject({ stamps: 1, completedCards: 0 });
  });
});
