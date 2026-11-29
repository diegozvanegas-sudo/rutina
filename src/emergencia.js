// 🆘 Si me pasa algo (🧭 Vida adulta → Emergencia): contactos, salud y dónde están los papeles. Es información sensible, así que
// se guarda SOLO en este equipo (localStorage), nunca en los datos de la app ni en la nube. Se comparte como texto (WhatsApp).
const CLAVE = 'rutina_emergencia';
// [id, etiqueta, ejemplo, varias líneas]
export const CAMPOS = [
  ['nombre', 'Nombre completo y cédula', 'Ej.: Juan Pérez · C.C. 1.234.567', false],
  ['contacto1', 'Contacto de emergencia 1', 'Nombre, parentesco y teléfono', false],
  ['contacto2', 'Contacto de emergencia 2', 'Nombre, parentesco y teléfono', false],
  ['eps', 'EPS, prepagada o seguro (y número)', 'Ej.: EPS X · afiliado 123 · línea 01 8000…', false],
  ['sangre', 'Tipo de sangre', 'Ej.: O+', false],
  ['alergias', 'Alergias', 'Medicamentos, alimentos, picaduras… o «ninguna»', true],
  ['condiciones', 'Enfermedades o condiciones', 'Lo que un médico debe saber', true],
  ['medicamentos', 'Medicamentos que tomas', 'Nombre y dosis', true],
  ['papeles', 'Dónde están los papeles y las llaves', 'Ej.: carpeta azul del clóset; copia de llaves: mi mamá', true],
  ['notas', 'Otras indicaciones', 'Ej.: avisar primero a…', true],
];
export function leerEmergencia() {
  try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (err) { return {}; }
}
export function ponerEmergencia(k, v) {
  if (!CAMPOS.some(([id]) => id === k)) return leerEmergencia();
  const d = leerEmergencia(), t = String(v || '').trim().slice(0, 500);
  if (t) d[k] = t; else delete d[k];
  try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (err) { /* sin almacenamiento */ }
  return d;
}
export const llenos = (d) => CAMPOS.filter(([id]) => d[id]).length;
// El texto para mandar a quien tú quieras
export function textoEmergencia(d) {
  const l = CAMPOS.filter(([id]) => d[id]).map(([id, et]) => '• ' + et + ': ' + d[id]);
  return l.length ? ['🆘 Mis datos de emergencia', ...l].join('\n') : '';
}
