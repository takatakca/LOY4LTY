import { fail, ok, readJson } from '@/lib/core/http';
import { enrollFromQr } from '@/lib/domain/enrollment';

export const dynamic = 'force-dynamic';

// Public customer enrollment. No marketing consent is requested or implied by joining the points program.
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return fail('JSON body required.');
  const merchantId = typeof body.merchantId === 'string' ? body.merchantId : '';
  if (!/^[A-Z0-9]{8,24}$/.test(merchantId)) return fail('Enrollment link is invalid.', 404);
  const result = await enrollFromQr(merchantId, body.token, body.phone, body.name, body.consent);
  if (!result.ok) return fail(result.error, 422);
  return ok({
    created: result.created,
    points: result.member.points,
    programConsentRecorded: Boolean(result.member.programConsentAt),
  }, result.created ? 201 : 200);
}
