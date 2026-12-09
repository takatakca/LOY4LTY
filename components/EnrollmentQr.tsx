'use client';

import { useState } from 'react';

export function EnrollmentQr({ lang }: { lang: 'fr' | 'en' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const [svg, setSvg] = useState('');

  const fr = lang === 'fr';
  async function generate() {
    if (url && !window.confirm(fr
      ? 'Renouveler le QR ? Tous les anciens QR imprimés cesseront de fonctionner.'
      : 'Rotate the QR? Every previously printed QR will stop working.')) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/loyalty/enrollment', { method: 'POST' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      setUrl(data.url);
      setSvg(data.svg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!svg) return;
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'loy4lty-enrollment-qr.svg';
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  }

  async function copy() {
    if (!url) return;
    try { await navigator.clipboard.writeText(url); }
    catch { setError(fr ? 'Copie impossible dans ce navigateur.' : 'Could not copy in this browser.'); }
  }

  return (
    <section className="card">
      <h2>{fr ? 'Inscription par QR sur reçu' : 'Receipt QR enrollment'}</h2>
      <p className="muted">{fr
        ? 'Créez un lien public révocable et son QR SVG. Le client scanne, saisit son téléphone et accepte la politique de confidentialité pour rejoindre le programme. Aucun consentement marketing n’est demandé.'
        : 'Create a revocable public link and its SVG QR. Customers scan, enter their phone and accept the privacy policy to join the program. No marketing consent is requested.'}</p>
      <button type="button" onClick={generate} disabled={busy}>
        {busy ? '…' : url
          ? (fr ? 'Renouveler le QR' : 'Rotate QR')
          : (fr ? 'Générer le QR' : 'Generate QR')}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {svg && url && (
        <div className="stack">
          <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={fr ? 'Code QR d’inscription LOY4LTY' : 'LOY4LTY enrollment QR code'} width={240} height={240} />
          <p className="small muted">{fr
            ? 'Téléchargez le SVG et ajoutez-le au reçu via le flux d’impression pris en charge par votre caisse Clover. La génération du QR ne modifie pas automatiquement le gabarit du reçu Clover.'
            : 'Download the SVG and add it to the receipt using the receipt-printing workflow supported by your Clover register. Generating the QR does not automatically change Clover receipt templates.'}</p>
          <div className="row">
            <button type="button" onClick={download}>{fr ? 'Télécharger le SVG' : 'Download SVG'}</button>
            <button type="button" className="ghost" onClick={copy}>{fr ? 'Copier le lien' : 'Copy link'}</button>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer">{fr ? 'Ouvrir la page publique' : 'Open public enrollment page'}</a>
          <p className="small muted">{fr
            ? 'Important : renouveler ce QR invalide immédiatement tous les exemplaires précédemment imprimés.'
            : 'Important: rotating this QR immediately invalidates every previously printed copy.'}</p>
        </div>
      )}
    </section>
  );
}
