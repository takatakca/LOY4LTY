'use client';

export function PublicLanguageSwitch({ lang }: { lang: 'fr' | 'en' | 'es' }) {
  function choose(next: 'fr' | 'en' | 'es') {
    document.cookie = `lang=${next}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
    window.location.reload();
  }
  return (
    <nav aria-label="Language" className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
      {(['fr', 'en', 'es'] as const).map((value) => (
        <button key={value} type="button" className={lang === value ? undefined : 'ghost'} aria-pressed={lang === value} onClick={() => choose(value)}>
          {value.toUpperCase()}
        </button>
      ))}
    </nav>
  );
}
