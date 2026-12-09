'use client';

import { useState, type FormEvent } from 'react';

export function EnrollmentForm({ merchantId, token, lang }: { merchantId: string; token: string; lang: 'fr' | 'en' | 'es' }) {
  const fr = lang === 'fr';
  const en = lang === 'en';
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/public/loyalty/enrollment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          merchantId,
          token,
          phone: String(data.get('phone') ?? ''),
          name: String(data.get('name') ?? ''),
          consent: data.get('consent') === 'on',
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || `HTTP ${response.status}`);
      setDone(true);
      form.reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="form-ok" role="status">{fr
    ? 'Inscription confirmée. Vous pouvez maintenant utiliser votre numéro de téléphone chez ce marchand.'
    : en ? 'Enrollment confirmed. You can now use your phone number at this merchant.' : 'Inscripción confirmada. Ya puede usar su número de teléfono en este comercio.'}</p>;

  return (
    <form className="api-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="loyalty-phone">{fr ? 'Numéro de téléphone' : en ? 'Phone number' : 'Número de teléfono'} *</label>
        <input id="loyalty-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={32} placeholder={fr ? '514 555-0101' : '514 555-0101'} />
      </div>
      <div className="field">
        <label htmlFor="loyalty-name">{fr ? 'Prénom (facultatif)' : en ? 'First name (optional)' : 'Nombre (opcional)'}</label>
        <input id="loyalty-name" name="name" type="text" autoComplete="given-name" maxLength={60} />
      </div>
      <label className="check-row">
        <input type="checkbox" name="consent" required />
        <span>{fr
          ? 'J’accepte de participer au programme de fidélité et le traitement de mes renseignements décrit dans la politique de confidentialité.'
          : en ? 'I agree to join the loyalty program and to the processing of my information described in the privacy policy.' : 'Acepto participar en el programa de fidelidad y el tratamiento de mis datos descrito en la política de privacidad.'}</span>
      </label>
      <p className="muted small">{fr
        ? 'Ce consentement concerne uniquement le programme de fidélité. Il ne vous inscrit à aucune campagne publicitaire ou marketing.'
        : en ? 'This consent applies only to the loyalty program. It does not subscribe you to advertising or marketing campaigns.' : 'Este consentimiento se refiere únicamente al programa de fidelidad. No le suscribe a campañas publicitarias ni de marketing.'}</p>
      <button type="submit" disabled={busy}>{busy ? '…' : (fr ? 'Rejoindre le programme' : en ? 'Join the program' : 'Unirse al programa')}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
