import { Link } from 'react-router-dom';
import { ayudas } from '../lib/ayudaLaboral.mjs';

export function AyudaLaboral({ path }: { path: string }) {
  const ayuda = ayudas[path];
  if (!ayuda) return null;
  return (
    <section className="mt-6 rounded-lg border border-line bg-mist p-5 sm:p-6 print:hidden" aria-label={ayuda.titulo}>
      <h2 className="font-serif text-xl text-ink">{ayuda.titulo}</h2>
      <div className="mt-3 max-w-prose space-y-3 text-sm leading-6 text-slate">
        {ayuda.textos.map((p) => <p key={p}>{p}</p>)}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {ayuda.enlaces.map(([label, url]) => (
          <li key={url}>{url.startsWith('/') ? <Link to={url} className="btn-link">{label}</Link>
            : <a href={url} rel="noopener noreferrer" target="_blank" className="btn-link">{label}</a>}</li>
        ))}
      </ul>
    </section>
  );
}
