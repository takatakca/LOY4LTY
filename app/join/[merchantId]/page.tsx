import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { APP } from '@/lib/app';
import { langFrom, pick } from '@/lib/core/i18n';
import { verifyEnrollmentToken } from '@/lib/domain/enrollment';
import { EnrollmentForm } from '@/components/EnrollmentForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function JoinPage({ params, searchParams }: {
  params: Promise<{ merchantId: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { merchantId } = await params;
  const query = await searchParams;
  const token = Array.isArray(query.token) ? query.token[0] : query.token;
  if (!/^[A-Z0-9]{8,24}$/.test(merchantId) || !(await verifyEnrollmentToken(merchantId, token))) notFound();
  const lang = langFrom((await cookies()).get('lang')?.value, (await headers()).get('accept-language'));
  const t = (fr: string, en: string) => pick(lang, fr, en);
  const privacy = lang === 'fr' ? '/legal/confidentialite' : '/legal/privacy';
  return (
    <main className="public">
      <section className="hero">
        <p className="eyebrow">TAKATAK · LOY4LTY</p>
        <h1>{t('Rejoindre le programme de fidélité', 'Join the loyalty program')}</h1>
        <p className="hero-text">{t('Inscrivez votre numéro de téléphone pour accumuler et échanger des points chez ce marchand.', 'Register your phone number to earn and redeem points with this merchant.')}</p>
      </section>
      <section className="plan">
        <EnrollmentForm merchantId={merchantId} token={token ?? ''} lang={lang} />
        <p className="muted small">{t('Consultez notre', 'Read our')} <Link href={privacy}>{t('politique de confidentialité', 'privacy policy')}</Link>.</p>
      </section>
      <p className="muted small center">{APP.name}</p>
    </main>
  );
}
