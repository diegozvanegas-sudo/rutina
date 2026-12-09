// 📱 Pantalla siempre prendida mientras entrenas (modo «Entrenando» del Gym). El celular suelta el permiso cuando la app
// pasa a segundo plano: al volver se pide otra vez. Sin soporte (navegadores viejos, PC sin la función) no hace nada.
let quiere = false, bloqueo = null;

async function pedir() {
  if (!quiere || bloqueo || typeof navigator === 'undefined' || !navigator.wakeLock || document.hidden) return;
  try {
    bloqueo = await navigator.wakeLock.request('screen');
    bloqueo.addEventListener('release', () => { bloqueo = null; });
    if (!quiere) soltar(); // se apagó mientras se pedía
  } catch (err) { bloqueo = null; }
}
function soltar() {
  const b = bloqueo;
  bloqueo = null;
  try { if (b) b.release(); } catch (err) { /* ya estaba suelto */ }
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) pedir(); });

export function mantenerPrendida(si) {
  quiere = !!si;
  if (quiere) pedir(); else soltar();
}
