// Estilos críticos de la portada estática. Van en el <head> del propio HTML:
// la primera vista no depende de que se descarguen Vite, React ni sus fuentes.
// Todos los selectores son exclusivos del HTML inicial, que React reemplaza.
export const homeCriticalCss = `
html:has(.vl-inicio) body{margin:0}
.vl-inicio{--vl-intro-brand:#0f2440;--vl-intro-paper:#fff;--vl-intro-ink:#0f2440;--vl-intro-muted:#3f4a5a;--vl-intro-line:#d9dee5;--vl-intro-accent:#0b5e58;min-height:100vh;background:var(--vl-intro-paper);color:var(--vl-intro-ink);font-family:system-ui,sans-serif;line-height:1.5}
.dark .vl-inicio{--vl-intro-brand:#08101c;--vl-intro-paper:#0c121c;--vl-intro-ink:#e8eef6;--vl-intro-muted:#bbcadc;--vl-intro-line:#2a384a;--vl-intro-accent:#60c3b9}
.vl-inicio *{box-sizing:border-box}
.vl-inicio :focus-visible{outline:3px solid var(--vl-intro-accent);outline-offset:4px}
.vl-inicio .vl-inicio-dark :focus-visible{outline-color:#fff}
.vl-inicio-inner{width:min(100%,72rem);margin-inline:auto;padding-inline:clamp(1rem,4vw,2rem)}
.vl-inicio-dark{background:var(--vl-intro-brand);color:#fff}
.vl-inicio-header{min-height:4rem;display:flex;align-items:center;justify-content:space-between;gap:1rem}
.vl-inicio-header a{color:inherit;text-decoration:none}
.vl-inicio-header a:hover{text-decoration:underline}
.vl-inicio-logo{font-size:clamp(1.125rem,4.5vw,1.65rem);font-weight:750;letter-spacing:-.035em;white-space:nowrap}
.vl-inicio-logo span{color:#5de1d4}
.vl-inicio-header nav{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.4rem 1rem;font-size:.875rem;font-weight:650;text-align:end}
.vl-inicio-skip{position:absolute;z-index:2;inset:1rem auto auto 1rem;padding:.7rem 1rem;border-radius:.3rem;background:var(--vl-intro-paper);color:var(--vl-intro-ink);transform:translateY(-150%)}
.vl-inicio-skip:focus{transform:none}
.vl-inicio-hero{display:grid;gap:2.5rem;padding-block:3rem 4rem}
.vl-inicio .vl-inicio-hero h1{margin:0;color:#fff;font-family:system-ui,sans-serif;font-size:clamp(2.4rem,5.4vw,4.25rem);font-weight:750;letter-spacing:-.025em;line-height:1.1;text-wrap:balance}
.vl-inicio-eyebrow{margin:0 0 1rem;color:#e1e9f3;font-size:.875rem;font-weight:650;text-transform:uppercase;letter-spacing:.05em}
.vl-inicio-lead{max-width:36rem;margin:1.5rem 0 0;color:#e1e9f3;font-size:1.125rem;line-height:1.75}
.vl-inicio-actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:2rem}
.vl-inicio-actions a{display:inline-flex;min-height:3.25rem;align-items:center;padding:.6rem 1.2rem;border:1px solid #a6b4c6;border-radius:.3rem;color:#fff;font-weight:700;text-decoration:none}
.vl-inicio-actions a:first-child{background:#fff;border-color:#fff;color:#0f2440}
.vl-inicio-actions a:hover{text-decoration:underline}
.vl-inicio-figure{align-self:center;margin:0;padding:clamp(1.2rem,4vw,2rem);border:1px solid var(--vl-intro-line);border-radius:.35rem;background:var(--vl-intro-paper);color:var(--vl-intro-ink)}
.vl-inicio-figure p{margin:1rem 0 0;color:var(--vl-intro-muted)}
.vl-inicio-figure a{color:var(--vl-intro-accent);text-decoration:underline;text-underline-offset:.15em}
.vl-inicio-figure>strong{font-size:.87rem;text-transform:uppercase;letter-spacing:.035em;font-weight:700}
.vl-inicio-figure dl{margin:1rem 0 0;padding:1rem 0 0;border-top:1px solid var(--vl-intro-line);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.65rem;overflow-wrap:anywhere}
.vl-inicio-figure dt{color:var(--vl-intro-muted)}
.vl-inicio-figure dd{margin:0;font-weight:650}
.vl-inicio-link-section{display:grid;gap:2rem;padding-block:2.5rem}
.vl-inicio-link-section h2{margin:0 0 .8rem;font-size:1.55rem;line-height:1.2;color:var(--vl-intro-ink);font-weight:750}
.vl-inicio-link-section ul{margin:0;padding:0;list-style:none}
.vl-inicio-link-section li{border-top:1px solid var(--vl-intro-line)}
.vl-inicio-link-section a{display:block;padding:.55rem 0;color:var(--vl-intro-accent);font-weight:600;text-decoration:underline;text-underline-offset:.16em;overflow-wrap:anywhere}
@media(min-width:48rem){.vl-inicio-link-section{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:75rem){.vl-inicio-hero{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:3.5rem;padding-bottom:6rem}}
`;
