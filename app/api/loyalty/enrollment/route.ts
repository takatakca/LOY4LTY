import QRCode from 'qrcode-svg';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok } from '@/lib/core/http';
import { readOnlyMerchants } from '@/lib/app';
import { createEnrollmentToken } from '@/lib/domain/enrollment';

export const dynamic = 'force-dynamic';

// Generates a revocable receipt QR for the signed-in merchant. Rotating it invalidates every older print.
export async function POST(req: Request) {
  const c = await requireMerchant(req, 'premium', { action: 'loyalty.settings' });
  if (!isCtx(c)) return c;
  if (readOnlyMerchants().has(c.merchantId)) return fail('This merchant is read-only.', 403);
  let base: URL;
  try {
    base = new URL((process.env.APP_BASE_URL ?? '').trim());
  } catch {
    return fail('APP_BASE_URL is not configured.', 503);
  }
  if (base.protocol !== 'https:') return fail('Enrollment QR requires an HTTPS APP_BASE_URL.', 503);

  const token = await createEnrollmentToken(c.merchantId);
  const target = new URL(`/join/${encodeURIComponent(c.merchantId)}`, base);
  target.searchParams.set('token', token);
  const svg = new QRCode({
    content: target.toString(),
    padding: 4,
    width: 360,
    height: 360,
    color: '#07142B',
    background: '#FFFFFF',
    ecl: 'M',
    join: true,
  }).svg();
  return ok({ url: target.toString(), svg, rotated: true });
}
