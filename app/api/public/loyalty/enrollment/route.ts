import { fail, ok, readJson } from '@/lib/core/http';
import { enrollFromQr } from '@/lib/domain/enrollment';

export const dynamic = 'force-dynamic';

/** Client address as set by the Coolify proxy (X-Real-IP, else the last X-Forwarded-For hop). */
function clientIp(req: Request): string | null {
  const real = req.headers.get('x-real-ip')?.trim();
  if (real) return real.slice(0, 64);
  const hops = (req.headers.get('x-forwarded-for') ?? '').split(',').map((h) => h.trim()).filter(Boolean);
  return hops.length ? hops[hops.length - 1].slice(0, 64) : null;
}

// Public customer enrollment. No marketing consent is requested or implied by joining the points program.
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return fail('JSON body required.');
  const merchantId = typeof body.merchantId === 'string' ? body.merchantId : '';
  if (!/^[A-Z0-9]{8,24}$/.test(merchantId)) return fail('Enrollment link is invalid.', 404);
  const result = await enrollFromQr(merchantId, body.token, body.phone, body.name, body.consent, clientIp(req));
  if (!result.ok) return fail(result.error, result.error.startsWith('Too many') ? 429 : 422);
  return ok({
    created: result.created,
    points: result.member.points,
    programConsentRecorded: Boolean(result.member.programConsentAt),
  }, result.created ? 201 : 200);
}
