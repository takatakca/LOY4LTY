import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { APP } from '@/lib/app';
import { verifyEnrollmentToken } from '@/lib/domain/enrollment';
import { EnrollmentForm } from '@/components/EnrollmentForm';
import { PublicLanguageSwitch } from '@/components/PublicLanguageSwitch';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

type PublicLang = 'fr' | 'en' | 'es';
function publicLang(cookie: string | undefined, accept: string | null): PublicLang {
  if (cookie === 'fr' || cookie === 'en' || cookie === 'es') return cookie;
  const browser = String(accept ?? '').split(',')[0].trim().toLowerCase();
  if (browser.startsWith('es')) return 'es';
  if (browser.startsWith('en')) return 'en';
  return 'fr';
}

export default async function JoinPage({ params, searchParams }: {
  params: Promise<{ merchantId: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { merchantId } = await params;
  const query = await searchParams;
  const token = Array.isArray(query.token) ? query.token[0] : query.token;
  if (!/^[A-Z0-9]{8,24}$/.test(merchantId) || !(await verifyEnrollmentToken(merchantId, token))) notFound();
  const lang = publicLang((await cookies()).get('lang')?.value, (await headers()).get('accept-language'));
  const copy = {
    fr: {
      title: 'Rejoindre le programme de fidélité',
      summary: 'Inscrivez votre numéro de téléphone pour accumuler et échanger des points chez ce marchand.',
      privacy: 'Politique de confidentialité',
    },
    en: {
      title: 'Join the loyalty program',
      summary: 'Register your phone number to earn and redeem points with this merchant.',
      privacy: 'Privacy policy',
    },
    es: {
      title: 'Únase al programa de fidelidad',
      summary: 'Registre su número de teléfono para acumular y canjear puntos en este comercio.',
      privacy: 'Política de privacidad (EN)',
    },
  }[lang];
  const privacy = lang === 'fr' ? '/legal/confidentialite' : '/legal/privacy';
  return (
    <main className="public" lang={lang}>
      <PublicLanguageSwitch lang={lang} />
      <section className="hero">
        <p className="eyebrow">TAKATAK · LOY4LTY</p>
        <h1>{copy.title}</h1>
        <p className="hero-text">{copy.summary}</p>
      </section>
      <section className="plan">
        <EnrollmentForm merchantId={merchantId} token={token ?? ''} lang={lang} />
        <p className="muted small">{copy.privacy}: <Link href={privacy}>{copy.privacy}</Link>.</p>
      </section>
      <p className="muted small center">{APP.name}</p>
    </main>
  );
}
