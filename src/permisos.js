// Quién ve qué (⚙️ Administrar). Las reglas vienen de Supabase (rutina_mis_permisos) y se guardan en el celular para
// cuando no haya internet. Solo esconden partes de la app: los datos de cada usuario siguen siendo solo suyos.
// Regla del usuario > regla de su rol > visible. El admin ve todo. Sin nube (o sin el esquema nuevo) no hay restricciones.
import { SECCIONES } from './orden.js';

// Lo que se puede esconder, por tipo: { tipo: { id: nombre } }. Las áreas y los cursos de Estudiar se suman con registrarCatalogo
// Secciones del menú que solo ve el admin (ni con «Ver como» ni sin nube): 📄 Hojas de vida guarda datos personales de
// otras personas. No salen en el catálogo para esconder porque nadie más las ve
export const SOLO_ADMIN_SECCIONES = ['hojas'];
const CATALOGO = { seccion: () => Object.fromEntries(Object.entries(SECCIONES).filter(([k]) => !SOLO_ADMIN_SECCIONES.includes(k)).map(([k, [icono, nombre]]) => [k, icono + ' ' + nombre])) };
export const TIPOS = { seccion: 'Secciones del menú', area: 'Áreas de Estudiar', curso: 'Cursos' };
export function registrarCatalogo(tipo, f) { CATALOGO[tipo] = f; }
export const catalogo = (tipo) => (CATALOGO[tipo] ? CATALOGO[tipo]() : {});
export const tiposCatalogo = () => Object.keys(TIPOS).filter((t) => Object.keys(catalogo(t)).length);
// La cuenta existe pero no tiene acceso a Rutina (las cuentas son compartidas con microrrutas: su administrador decide a
// qué app entra cada una). Así empieza el error de las funciones rutina_* (supabase/esquema.sql, rutina.exigir_acceso)
export const esSinAcceso = (mensaje) => /^Sin acceso a Rutina/.test(String(mensaje || ''));

// Siempre visibles: sin ellas no se puede cerrar sesión ni volver al inicio
export const SIEMPRE = { seccion: ['hoy', 'ajustes'] };
// La cuenta con rol cliente no ve el resto de la app. Mi entrenador se queda: ahí usa el plan.
// Vale también en «Ver como»: el admin ve lo mismo que el cliente, con el aviso para volver a su vista.
export const SECCIONES_CLIENTE = ['gym', 'dieta', 'suplementos', 'progreso', 'sesiones', 'entrenador', 'ajustes'];
// Lo que un rol no puede ver aunque le pongan una excepción (el cliente es solo gym: tampoco Estudiar ni sus cursos).
// Administrar lo muestra así, para no decir «ve» de algo que la app no le abre
export const fueraDelRol = (rol, tipo, id) => rol === 'cliente' && !(tipo === 'seccion' && SECCIONES_CLIENTE.includes(id));

// p: { rol, reglas: [{ tipo, id, visible, usuario: true si es del usuario }] } o null (sin restricciones)
export function puedeVer(p, tipo, id) {
  if (!p || p.rol === 'admin' || (SIEMPRE[tipo] || []).includes(id)) return true;
  const de = (usuario) => (p.reglas || []).find((r) => r.tipo === tipo && r.id === id && !!r.usuario === usuario);
  const regla = de(true) || de(false);
  return regla ? regla.visible : true;
}
// Lo de adentro solo se ve si también se ve lo de afuera: [['seccion', 'estudiar'], ['area', 'x'], ['curso', 'y']]
export const puedeVerRuta = (p, ruta) => ruta.every(([tipo, id]) => puedeVer(p, tipo, id));

// Las reglas que le aplican a un rol o a un usuario, a partir de todo lo que ve el admin (para "Ver como")
export function permisosDe(datos, { rol, usuario }) {
  if (usuario) { const u = (datos.usuarios || []).find((x) => x.id === usuario); rol = u ? u.rol : 'estudiante'; }
  const reglas = (datos.reglas || []).filter((r) => (r.rol && r.rol === rol) || (usuario && r.usuario === usuario))
    .map((r) => ({ tipo: r.tipo, id: r.id, visible: r.visible, usuario: !!r.usuario }));
  return { rol, reglas };
}
// Regla de un rol o de un usuario para un elemento: true, false o null (sin regla)
export function reglaDe(datos, tipo, id, { rol, usuario }) {
  const r = (datos.reglas || []).find((x) => x.tipo === tipo && x.id === id && (usuario ? x.usuario === usuario : x.rol === rol && !x.usuario));
  return r ? r.visible : null;
}

// ---------- Los de quien está usando la app ----------
let actual = null, verComo = null;
const clave = (usuario) => 'rutina_permisos:' + usuario;
export function ponerPermisos(usuario, p) {
  actual = p || null;
  try { localStorage.setItem(clave(usuario), JSON.stringify(actual)); } catch (err) {}
}
// Los últimos descargados (para entrar sin internet)
export function permisosGuardados(usuario) {
  try { actual = JSON.parse(localStorage.getItem(clave(usuario))) || null; } catch (err) { actual = null; }
}
export function quitarPermisos() { actual = null; verComo = null; }
export const esAdmin = () => !!actual && actual.rol === 'admin';
export const miRol = () => (actual ? actual.rol : null);
// También cuando el admin mira la app como un cliente: así ve lo mismo que él
export const esCuentaCliente = () => rolVisto() === 'cliente';
// Correo de quien entró. No se lee de nube.js: ese archivo carga el service worker y las pruebas de node no lo abren.
let correoActual = '';
export function ponerCorreoSesion(usuario) { correoActual = (usuario && usuario.correo) || ''; }
export const correoSesion = () => correoActual;
// Vista previa del admin: la app como la ve un rol o un usuario
export function ponerVerComo(nombre, p) { verComo = p ? { nombre, p } : null; }
export const viendoComo = () => (verComo ? verComo.nombre : null);
// El rol con el que se está viendo la app (el de la vista previa del admin, si hay)
export const rolVisto = () => (verComo ? (verComo.p && verComo.p.rol) || null : miRol());
const efectivos = () => (verComo ? verComo.p : actual);
export const ve = (tipo, id) => {
  if (tipo === 'seccion' && SOLO_ADMIN_SECCIONES.includes(id)) return !!efectivos() && efectivos().rol === 'admin';
  if (fueraDelRol(rolVisto(), tipo, id)) return false;
  return puedeVer(efectivos(), tipo, id);
};
// Un enlace de la app («#dieta/peso»): ¿su sección se le abre a quien está mirando?
export const puedeAbrir = (href) => ve('seccion', String(href || '').replace(/^#/, '').split('/')[0]);
export const veRuta = (ruta) => puedeVerRuta(efectivos(), ruta);
