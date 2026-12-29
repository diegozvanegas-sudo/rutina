// 🆕 Crear la cuenta con el código del entrenador (sin sesión). Aquí van las revisiones del formulario; las que cuentan de
// verdad las hace el servidor (rutina_registrar, supabase/esquema.sql).
export const limpiarCodigo = (t) => String(t || '').toUpperCase().replace(/\s/g, '').slice(0, 16);
// El código que trae el enlace de la invitación (#entrenador/A1B2C3D4E5F6), o ''
export function codigoDeEnlace(hash) {
  const [seccion, codigo] = String(hash || '').replace(/^#/, '').split('/');
  return seccion === 'entrenador' ? limpiarCodigo(codigo).replace(/[^0-9A-Z]/g, '') : '';
}
// main.js quita el código de la dirección al abrir el enlace: se recuerda aquí para el formulario de Crear mi cuenta
let delEnlace = '';
export function recordarEnlace(hash) { delEnlace = codigoDeEnlace(hash) || delEnlace; }
export const codigoRecordado = () => delEnlace;
export function olvidarCodigo() { delEnlace = ''; }
// Lo primero que falta o está mal, o '' si se puede mandar
export function revisarRegistro({ codigo, correo, clave, repetida }) {
  if (!limpiarCodigo(codigo)) return 'Escribe el código de tu entrenador';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(correo || '').trim())) return 'Revisa el correo';
  if (String(clave || '').length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (new TextEncoder().encode(clave).length > 72) return 'La contraseña es muy larga: máximo 72 caracteres';
  if (clave !== repetida) return 'Las dos contraseñas no son iguales';
  return '';
}
