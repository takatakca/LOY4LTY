import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok, readJson } from '@/lib/core/http';
import { getSettings, saveSettings } from '@/lib/domain/loyalty';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const c = await requireMerchant(req);
  if (!isCtx(c)) return c;
  return ok({ settings: await getSettings(c.merchantId) });
}

// { pointsPerDollar?, pointValueCents?, minRedeemPoints? } — advanced rules are Premium; Base keeps the defaults.
export async function PUT(req: Request) {
  const c = await requireMerchant(req, 'premium', { action: 'loyalty.settings' });
  if (!isCtx(c)) return c;
  const b = await readJson(req);
  if (!b) return fail('JSON body required');
  const patch: Record<string, any> = {};
  for (const k of ['pointsPerDollar', 'pointValueCents', 'minRedeemPoints']) if (b[k] !== undefined) patch[k] = Number(b[k]);
  if (b.rewardTiers !== undefined) {
    try {
      patch.rewardTiers = typeof b.rewardTiers === 'string' ? JSON.parse(b.rewardTiers) : b.rewardTiers;
    } catch { return fail('Reward tiers must be valid JSON.'); }
  }
  if (['stampEnabled', 'stampsRequired', 'stampRewardPoints', 'stampTitle'].some((k) => b[k] !== undefined)) {
    const current = await getSettings(c.merchantId);
    patch.stampCard = {
      ...current.stampCard,
      enabled: b.stampEnabled === undefined ? current.stampCard.enabled : b.stampEnabled === true || b.stampEnabled === 'true',
      stampsRequired: b.stampsRequired === undefined ? current.stampCard.stampsRequired : Number(b.stampsRequired),
      rewardPoints: b.stampRewardPoints === undefined ? current.stampCard.rewardPoints : Number(b.stampRewardPoints),
      title: b.stampTitle === undefined ? current.stampCard.title : String(b.stampTitle),
    };
  }
  const r = await saveSettings(c.merchantId, patch);
  return r.ok ? ok({ settings: r.settings }) : fail(r.error);
}
