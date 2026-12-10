import crypto from 'node:crypto';
import { getMerchant } from '../clover/oauth';
import { normalizePhone } from '../core/phone';
import { getStore } from '../core/store';
import { readOnlyMerchants } from '../app';
import { enroll, getMember, recordProgramConsent, type Member } from './loyalty';

const tokenKey = (mid: string) => `m:${mid}:loyalty:enrollment:token-hash`;
const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

export async function createEnrollmentToken(mid: string): Promise<string> {
  const token = crypto.randomBytes(24).toString('base64url');
  await getStore().setKv(tokenKey(mid), { hash: sha256(token), createdAt: new Date().toISOString() });
  return token;
}

export async function verifyEnrollmentToken(mid: string, token: unknown): Promise<boolean> {
  if (typeof token !== 'string' || token.length < 24 || token.length > 128) return false;
  if (readOnlyMerchants().has(mid)) return false;
  const merchant = await getMerchant(mid);
  if (!merchant || merchant.status !== 'active') return false;
  const saved = await getStore().getKv<{ hash?: string }>(tokenKey(mid));
  if (!saved?.hash || !/^[a-f0-9]{64}$/.test(saved.hash)) return false;
  const candidate = Buffer.from(sha256(token), 'hex');
  const expected = Buffer.from(saved.hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

/** New members one connection may create per merchant per hour from the public QR page (a busy shop Wi-Fi stays well under it). */
export const NEW_MEMBERS_PER_IP_PER_HOUR = 20;

async function takeEnrollmentSlot(mid: string, clientIp: string): Promise<boolean> {
  const hour = Math.floor(Date.now() / 3_600_000);
  const ipKey = sha256(`${mid}:${clientIp}`).slice(0, 32);
  for (let slot = 0; slot < NEW_MEMBERS_PER_IP_PER_HOUR; slot++) {
    if (await getStore().claim(`m:${mid}:loyalty:join-ip:${ipKey}:${hour}:${slot}`, Date.now())) return true;
  }
  return false;
}

export async function enrollFromQr(
  mid: string,
  token: unknown,
  rawPhone: unknown,
  rawName: unknown,
  consent: unknown,
  clientIp?: string | null,
): Promise<{ ok: true; member: Member; created: boolean } | { ok: false; error: string }> {
  if (!(await verifyEnrollmentToken(mid, token))) return { ok: false, error: 'This enrollment link is invalid or has expired.' };
  if (consent !== true) return { ok: false, error: 'Consent is required to join this loyalty program.' };
  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, error: 'Phone number is not valid.' };

  const current = await getMember(mid, phone);
  if (!current) {
    if (clientIp && !(await takeEnrollmentSlot(mid, clientIp))) {
      return { ok: false, error: 'Too many enrollments from this connection. Please try again later.' };
    }
    const day = new Date().toISOString().slice(0, 10);
    const claim = `m:${mid}:loyalty:join:${sha256(phone)}:${day}`;
    if (!(await getStore().claim(claim, Date.now()))) {
      return { ok: false, error: 'An enrollment was already submitted for this phone today.' };
    }
  }

  const result = await enroll(mid, phone, typeof rawName === 'string' ? rawName : null);
  if (!result.ok) return result;
  // Written under the member lock from the current row, so a payment credited meanwhile is never overwritten.
  const member = await recordProgramConsent(mid, phone, {
    at: new Date().toISOString(),
    version: 'LOY4LTY-QR-2026-12-09',
    source: 'receipt_qr',
  });
  if (!member) return { ok: false, error: 'Enrollment could not be saved. Please try again.' };
  return { ok: true, member, created: result.created };
}
