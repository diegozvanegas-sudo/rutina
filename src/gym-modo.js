// Día de gym en dos modos. aprender: se ve el porqué.
// directo: la persona solo ve qué hacer hoy; el porqué queda en «Ver por qué».
// Lo guardado en config.gymModo manda. Si no hay nada guardado, el admin y
// diegozvanegas@gmail.com siguen en aprender (ellos sí pueden cambiarlo).
// El resto ve directo. Sin cuenta (pruebas, sin sesión) queda aprender.

const CORREO_QUE_ELIGE = 'diegozvanegas@gmail.com';

const correoDe = (correo) => String(correo || '').trim().toLowerCase();

export function puedeElegirModo(rol, correo) {
  return rol === 'admin' || correoDe(correo) === CORREO_QUE_ELIGE;
}

export function modoGym(config, rol, correo) {
  const m = config && config.gymModo;
  if (m === 'aprender' || m === 'directo') return m;
  if (puedeElegirModo(rol, correo)) return 'aprender';
  if (!rol && !correoDe(correo)) return 'aprender';
  return 'directo';
}
