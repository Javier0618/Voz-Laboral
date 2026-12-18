// Consulta por rango de Pwned Passwords, solo al enviar una contraseña nueva.
// SHA-1 es el formato del índice del proveedor. No se usa para guardar claves.
export async function revisarClaveNueva(clave: string): Promise<string | undefined> {
  const reintentar = 'No pudimos comprobar si esta contraseña se ha filtrado. Vuelve a intentarlo en un momento.';
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 8000);
  try {
    const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(clave));
    const hex = Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    const respuesta = await fetch('/comprobar-clave/' + hex.slice(0, 5), {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: control.signal,
    });
    if (!respuesta.ok) return reintentar;
    const filas = (await respuesta.text()).trim().split(/\r?\n/);
    if (!filas.every((fila) => /^[A-Fa-f0-9]{35}:\d+$/.test(fila))) return reintentar;
    if (filas.some((fila) => fila.slice(0, 35).toUpperCase() === hex.slice(5) && Number(fila.slice(36)) > 0)) {
      return 'Esta contraseña aparece en filtraciones conocidas. Elige otra que no uses en ningún otro sitio.';
    }
  } catch {
    return reintentar;
  } finally {
    clearTimeout(timer);
  }
}
