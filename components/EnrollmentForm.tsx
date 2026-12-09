'use client';

import { useState, type FormEvent } from 'react';

export function EnrollmentForm({ merchantId, token, lang }: { merchantId: string; token: string; lang: 'fr' | 'en' }) {
  const fr = lang === 'fr';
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
    : 'Enrollment confirmed. You can now use your phone number at this merchant.'}</p>;

  return (
    <form className="api-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="loyalty-phone">{fr ? 'Numéro de téléphone' : 'Phone number'} *</label>
        <input id="loyalty-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={32} placeholder={fr ? '514 555-0101' : '514 555-0101'} />
      </div>
      <div className="field">
        <label htmlFor="loyalty-name">{fr ? 'Prénom (facultatif)' : 'First name (optional)'}</label>
        <input id="loyalty-name" name="name" type="text" autoComplete="given-name" maxLength={60} />
      </div>
      <label className="check-row">
        <input type="checkbox" name="consent" required />
        <span>{fr
          ? 'J’accepte de participer au programme de fidélité et le traitement de mes renseignements décrit dans la politique de confidentialité.'
          : 'I agree to join the loyalty program and to the processing of my information described in the privacy policy.'}</span>
      </label>
      <p className="muted small">{fr
        ? 'Ce consentement concerne uniquement le programme de fidélité. Il ne vous inscrit à aucune campagne publicitaire ou marketing.'
        : 'This consent applies only to the loyalty program. It does not subscribe you to advertising or marketing campaigns.'}</p>
      <button type="submit" disabled={busy}>{busy ? '…' : (fr ? 'Rejoindre le programme' : 'Join the program')}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
