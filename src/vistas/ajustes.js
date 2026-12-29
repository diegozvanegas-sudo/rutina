// Ajustes: las acciones de la pantalla (la pinta React: react/pantallas/Ajustes.tsx), también las de entrar y del
// candado (las pinta react/armazon/Sesion.tsx)
import { e, guardar, repintar, exportar, importar, reiniciar, avanceMetas, semanaActual } from '../estado.js';
import { csvGym, csvDias } from '../csv.js';
import { iso, hora, fechaLarga, lunesDeFecha, ponerSemana1 } from '../fechas.js';
import { nube, entrar, salir, sincronizar, usarLoDeLaNube, copiasNube, restaurarCopia, registrarCuenta } from '../nube.js';
import { limpiarCodigo, olvidarCodigo, revisarRegistro } from '../cuenta-nueva.js';
import { enviarSemana } from '../hoja.js';
import { calendarioIcs } from '../registro.js';
import { activarAvisos, desactivarAvisos } from '../avisos.js';
import { activarHuella, quitarHuella, desbloquear, abrir } from '../bloqueo.js';
import { registrar, toast } from '../ui.js';
import { reiniciarUso } from '../uso.js';
import { leerEntero } from '../numeros.js';
import { otrosAvisos } from './suplementos.js';

// Copias que guarda la nube (una cada 10 minutos de uso y antes de cualquier subida que quite datos)
let copias = null, cargandoCopias = false;
const fechaCopia = (t) => { const d = new Date(t); return fechaLarga(iso(d)) + ' · ' + hora(d.getTime()); };
// Lo que lee la pantalla de React
export const piezasAjustes = { copias: () => copias, cargandoCopias: () => cargandoCopias, fechaCopia };
function descargar(texto, tipo, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function enviar(semanas) {
  try {
    let ultimo = '';
    for (const s of semanas) ultimo = await enviarSemana(s);
    toast('📗 ' + (semanas.length > 1 ? semanas.length + ' semanas enviadas' : ultimo));
  } catch (err) { toast('No se pudo enviar: ' + err.message); }
  repintar();
}

let registrando = false;
registrar({
  async 'nube-entrar'() {
    const correo = document.getElementById('nube-correo').value, clave = document.getElementById('nube-clave').value;
    if (!correo || !clave) { toast('Escribe correo y contraseña'); return; }
    abrir(); // con la contraseña no hace falta además la huella
    try { await entrar(correo, clave); toast('Sesión iniciada'); } catch (err) { toast(err.message); }
  },
  // 🆕 Crear la cuenta con el código del entrenador: queda conectado y abre en Mi entrenador
  async 'nube-registrar'() {
    if (registrando) return;
    const v = (id) => (document.getElementById(id) || { value: '' }).value;
    const x = { codigo: limpiarCodigo(v('reg-codigo')), correo: v('reg-correo'), clave: v('reg-clave'), repetida: v('reg-repetida') }, falta = revisarRegistro(x);
    if (falta) { toast(falta); return; }
    registrando = true;
    toast('Creando tu cuenta…');
    abrir();
    try {
      const entrenador = await registrarCuenta(x.codigo, x.correo, x.clave);
      olvidarCodigo(); // ya está usado
      location.hash = '#entrenador';
      toast('🎉 Cuenta creada: entrenas con ' + (entrenador || 'tu entrenador'));
    } catch (err) { toast('⚠️ ' + err.message); }
    registrando = false;
  },
  'huella-abrir'() { desbloquear(); },
  async 'huella-contrasena'() { await salir(); },
  async 'huella-activar'() {
    try { await activarHuella(); toast('🔒 Bloqueo con huella activado'); } catch (err) { toast(err.name === 'NotAllowedError' ? 'Se canceló' : 'No se pudo activar: ' + err.message); }
    repintar();
  },
  'huella-quitar'() { if (confirm('¿Quitar el bloqueo con huella en este equipo?')) { quitarHuella(); repintar(); } },
  'nube-sync'() { sincronizar(); },
  async 'nube-usar'() {
    if (!confirm('¿Cambiar lo de este equipo por lo de la nube? Lo de aquí queda en una copia interna por si acaso.')) return;
    try { await usarLoDeLaNube(); toast('☁️ Listo: tienes lo de la nube'); } catch (err) { toast(err.message); }
  },
  async 'nube-copias'() {
    cargandoCopias = true; repintar();
    try { copias = await copiasNube(); } catch (err) { toast('No se pudieron ver las copias: ' + err.message); }
    cargandoCopias = false; repintar();
  },
  async 'nube-restaurar'({ id }) {
    const c = (copias || []).find((x) => String(x.id) === String(id));
    if (!c || !confirm('¿Volver a la copia del ' + fechaCopia(c.guardado) + ' (' + c.dias + ' días)? Lo de ahora queda guardado como otra copia.')) return;
    try { await restaurarCopia(c.id); copias = null; toast('🕘 Copia restaurada'); } catch (err) { toast('No se pudo restaurar: ' + err.message); }
  },
  'aviso-hora'({ k }, el) { if (el.value) { ((e().config.avisos ??= {}).horas ??= {})[k] = el.value; guardar(); } },
  'aviso-activo'({ id }, el) { const a = ((e().config.avisos ??= {}).apagados ??= {}); if (el.checked) delete a[id]; else a[id] = true; guardar(); },
  'aviso-calendario'() { descargar(calendarioIcs(e().config, iso(), otrosAvisos()),'text/calendar;charset=utf-8', 'rutina-avisos.ics'); toast('📅 Abre el archivo para agregarlo a tu calendario'); },
  async 'aviso-activar'() { try { await activarAvisos(); toast('🔔 Avisos activados en este equipo'); } catch (err) { toast(err.message); } repintar(); },
  'aviso-desactivar'() { desactivarAvisos(); repintar(); },
  async 'nube-salir'() { if (confirm('¿Cerrar la sesión? Los datos siguen en este celular, pero para volver a usar la app tendrás que entrar de nuevo.')) await salir(); },
  'conf-hoja'({ k }, el) { (e().config.hoja ??= {})[k] = el.value.trim(); guardar(); },
  'conf-hoja-auto'(ds, el) { (e().config.hoja ??= {}).auto = el.checked; guardar(); },
  'hoja-enviar'() { enviar([semanaActual()]); },
  'hoja-todas'() {
    const semanas = Object.keys(e().semanas).map(Number).filter((n) => n >= 1 && n <= semanaActual()).sort((a, b) => a - b);
    if (semanas.length && confirm('¿Enviar ' + semanas.length + ' semana(s) a la hoja? Escribe encima de lo que haya en esas columnas.')) enviar(semanas);
  },
  'conf-nombre'(ds, el) { e().config.nombre = el.value.trim(); guardar(); },
  'conf-semana1'(ds, el) {
    if (!el.value) { repintar(); return; }
    const lunes = lunesDeFecha(el.value);
    if (Object.keys(e().semanas).length && !confirm('Las semanas se vuelven a contar desde el ' + fechaLarga(lunes) + '. Lo anotado sigue en su número de semana. ¿Seguir?')) { repintar(); return; }
    e().config.semana1 = lunes;
    ponerSemana1(lunes);
    guardar();
  },
  'conf-meta'({ k }, el) { e().config.metas[k] = Math.max(0, leerEntero(el.value) || 0); guardar(); },
  'conf-espera'({ k }, el) { e().config.espera[k] = Math.max(0, Number(el.value) || 0); guardar(); },
  'conf-sonido'(ds, el) { e().config.sonido = el.checked; guardar(); },
  // 📊 Lo que más usas: mandar lo poco usado al final del menú (config.barra.sinPoco = no), y volver a contar
  'uso-orden'(ds, el) { (e().config.barra ??= {}).porUso = !!el.checked; guardar(); },
  'uso-poco'(ds, el) { (e().config.barra ??= {}).sinPoco = !el.checked; guardar(); },
  'uso-reiniciar'() { reiniciarUso(); toast('📊 Se vuelve a contar desde hoy'); repintar(); },
  exportar() { descargar(exportar(), 'application/json', 'rutina-' + iso() + '.json'); },
  csv({ que }) {
    const texto = que === 'gym' ? csvGym(e()) : csvDias(e(), avanceMetas);
    descargar(texto, 'text/csv;charset=utf-8', (que === 'gym' ? 'gym-' : 'dias-') + iso() + '.csv');
  },
  importar(ds, el) {
    const archivo = el.files && el.files[0];
    if (!archivo || !confirm('Esto reemplaza todos los datos de este celular por los del archivo. ¿Seguir?')) return;
    archivo.text().then((t) => { const antes = exportar(); importar(t); toast('Copia importada', () => importar(antes)); }).catch((err) => alert(err.message));
  },
  reiniciar() {
    // Con nube, esto también se subiría: la nube lo frena si borra más de la mitad (y deja una copia en 🕘 Copias)
    const aviso = nube.usuario ? ' Se borran de este equipo; la nube conserva tus datos y no deja borrarlos de golpe (podrás volver a bajarlos).' : ' No se puede deshacer.';
    if (confirm('¿Borrar todos los registros, hábitos y metas?' + aviso) && confirm('¿Seguro? Exporta antes una copia si la quieres.')) reiniciar();
  },
});
