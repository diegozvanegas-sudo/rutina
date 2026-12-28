// Todo se guarda en el celular (localStorage) en un objeto por usuario ("rutina_v1:<id>"). Funciona sin internet; se puede
// exportar/importar en Ajustes. Sin nube configurada se usa "rutina_v1".
import { HABITOS, METAS, ESPERA, RUTINA, SESIONES, OBJETIVOS, FUTBOL, filasDeEsquema } from './datos_iniciales.js';
import { juegaEl } from './futbol.js';
import { extraDe } from './dia-extra.js';
import { aplicarHoja } from './datos_hoja.js';
import { ALIMENTOS, PLANES, CONFIG_DIETA } from './datos_dieta.js';
import { FINANZAS, RECORDATORIOS, CATEGORIAS_GASTO, CATEGORIAS_INGRESO, CATEGORIAS_NUEVAS_V2 } from './datos_finanzas.js';
import { LUGARES_INICIALES, LUGARES_ANTIOQUIA, LUGARES_RESTO } from './datos_lugares.js';
import { tipoDeDia, tocaRecarga, totalPlan, macrosPorKg, objetivo, recalcular, quitarComidasRepetidas, conCambiosDelDia } from './dieta.js';
import { LIBROS, alCargarContenidos } from './contenidos.js';
import { progresoInicial } from './biblioteca.js';
import { visibles } from './orden.js';
import { iso, sumarDias, semanaDe, diaSemana, hora, ponerSemana1, lunesDeFecha, SEMANA_1_INICIAL } from './fechas.js';
import { limpiarRepetidos } from './combinar.js';
import { usarCuentaUso } from './uso.js';
import { usarCuentaIA } from './ia-uso.js';
import { quitarFichasVacias } from './deudas.js';
import { ponerCreados } from './recordatorios.js';

const BASE = 'rutina_v1';
let CLAVE = BASE, escribible = true;
const copia = (o) => JSON.parse(JSON.stringify(o));

const PROTEINA_FIJA = 185; // gramos al día
const dietaInicial = () => {
  const d = { config: copia(CONFIG_DIETA), alimentos: copia(ALIMENTOS), planes: copia(PLANES), anterior: null };
  Object.assign(d.config, macrosPorKg(d.planes, d.alimentos, d.config.pesoBase));
  d.config.protFija = PROTEINA_FIJA;
  return d;
};

function inicial() {
  return {
    version: 1,
    config: { metas: { ...METAS }, espera: { ...ESPERA }, sonido: true, objetivos: copia(OBJETIVOS), futbol: [...FUTBOL], ...CONFIG_NUEVA() },
    habitos: copia(HABITOS),
    rutina: copia(RUTINA),
    sesiones: copia([...SESIONES, ...LIBROS.flatMap((l) => l.sesiones || [])]),
    dieta: dietaInicial(),
    finanzas: FINANZAS(),
    recordatorios: RECORDATORIOS(),
    lugares: { lista: LUGARES_INICIALES() }, // 🗺️ Lugares: { id, nombre, pais, region, municipio, mapa, pieza, tipo, emoji, lat, lon, estado: visitado | quiero, prioridad, epoca, horas, presupuesto, visitas: [{ fecha, con, calificacion, nota, gasto, enlace }] }
    compras: { lista: [], veces: {} }, // 🛒 Compras (src/compras.js): mercado y deseos
    clientes: [], // 👥 Clientes (src/clientes.js): planes de rutina y comida para otras personas
    plantillasCliente: [], // 📚 plantillas de cliente (rutina, comidas y fases) para empezar otro igual
    suplementos: { lista: [] }, // 💊 Suplementos (src/suplementos.js); lo tomado va en dias[fecha].suplementos
    libros: {},   // id del libro (src/libros): { leidos, practica, notas, perfil, fichas, vuelta }
    estudio: { cursos: {}, tarjetas: {}, dias: {} }, // 🎓 Estudiar (src/estudio.js)
    dias: {},     // 'AAAA-MM-DD': { habitos: { id: { ts, texto } }, metas: {...}, crono: {...}, libros: { id: {...} } }
    semanas: {},  // número de semana: { idFila: { peso, unidad, reps } }
    activo: null, // temporizador en curso: { tipo, fin, ... }
    cambio: 0,    // milisegundos del último cambio hecho aquí (para sincronizar con la nube)
    nube: null,   // { usuario, base }: base = cambio que tenía la nube en la última sincronización
  };
}

// Lo que cada usuario puede cambiar y antes estaba fijo en el código
const CONFIG_NUEVA = () => ({
  nombre: '', semana1: SEMANA_1_INICIAL,
  orden: {}, ocultos: {},  // menú, tarjetas de Hoy y metas (orden.js)
  sesionesDescanso: ['rodilla', 'estiramiento-post'], sesionesPartido: ['calentamiento-futbol', 'estiramiento-post'],
  estudio: { minutos: 15 }, // minutos de estudio al día (🎓 Estudiar)
});
// Las migraciones de abajo son para datos viejos: un celular nuevo arranca con todas hechas
const MIGRACIONES = ['hojaAplicada', 'diasV2', 'futbolV1', 'piernasV2', 'lugaresV1', 'lugaresV2', 'sinRepetidosV1', 'sinRepetidosV2', 'dietaEnergiaV1', 'dietaProgresoV1', 'fortalecimientoV1', 'calentamientoPesoV1'];
// 2 nov 2026: la carne con la grasa que dan sus calorías, plan de recarga antes del partido y más arroz el día de fútbol.
// Los carbos y la grasa por kg se vuelven a tomar de los planes, para que recalcular no los deshaga
function dietaEnergia(est) {
  if (est.dietaEnergiaV1) return;
  const dt = est.dieta, c = dt.config, carne = dt.alimentos.find((a) => a.id === 'carne');
  if (carne && carne.g === 3.3 && carne.kcal === 189) carne.g = 10;
  for (const [nombre, mas] of [[/^pre-partido/i, 100], [/post-partido/i, 50]]) {
    const arroz = (dt.planes.futbol?.comidas.find((x) => nombre.test(x.nombre))?.items || []).find((i) => i.alimento === 'arroz');
    if (arroz) arroz.cant += mas;
  }
  if (!dt.planes.recarga) {
    dt.planes.recarga = copia(PLANES.recarga);
    c.kcalKg.recarga ??= CONFIG_DIETA.kcalKg.recarga;
    c.protKg.recarga ??= CONFIG_DIETA.protKg.recarga;
    if (c.pesoBase !== CONFIG_DIETA.pesoBase && c.carbKg && c.grasaKg) {
      const x = macrosPorKg({ recarga: PLANES.recarga }, dt.alimentos, CONFIG_DIETA.pesoBase);
      c.carbKg.recarga = x.carbKg.recarga; c.grasaKg.recarga = x.grasaKg.recarga;
      dt.planes.recarga = recalcular(dt.planes.recarga, dt.alimentos, objetivo(c, 'recarga', c.pesoBase)).plan;
    }
  }
  // Volver a los planes de antes no puede dejar el jueves sin plan
  if (dt.anterior && !dt.anterior.recarga) dt.anterior.recarga = copia(dt.planes.recarga);
  const x = macrosPorKg(dt.planes, dt.alimentos, c.pesoBase);
  c.carbKg = { ...c.carbKg, ...x.carbKg }; c.grasaKg = { ...c.grasaKg, ...x.grasaKg };
  if (dt.planes.futbol) c.protKg.futbol = Math.round((totalPlan(dt.planes.futbol, dt.alimentos).p / c.pesoBase) * 100) / 100;
  est.dietaEnergiaV1 = true;
  est.cambio = Date.now();
}
// 2 nov 2026: proteína fija y la sesión de medidas, también si los datos acaban de llegar de la nube
function dietaProgreso(est) {
  if (est.dietaProgresoV1) return;
  est.dieta.config.protFija ??= PROTEINA_FIJA;
  const s = SESIONES.find((x) => x.id === 'medidas');
  if (!est.sesiones.some((x) => x.id === s.id)) est.sesiones.push(copia(s));
  est.dietaProgresoV1 = true;
  est.cambio = Date.now();
}
// Una sola vez: lo que la primera combinación con la nube dejó repetido. Cuenta como cambio para que la nube también quede limpia
function quitarRepetidos(est) {
  if (est.sinRepetidosV1 && est.sinRepetidosV2) return;
  if (!est.sinRepetidosV1) limpiarRepetidos(est);
  const dt = est.dieta;
  for (const planes of [dt.planes, dt.anterior]) {
    for (const [tipo, plan] of Object.entries(planes || {})) quitarComidasRepetidas(plan, dt.alimentos, objetivo(dt.config, tipo, dt.config.pesoBase));
  }
  est.sinRepetidosV1 = est.sinRepetidosV2 = true;
  est.cambio = Date.now();
}
// Una sola vez: la lista inicial de lugares para marcar. Después cada quien la edita o la borra
function sembrarLugares(est) {
  est.lugares ??= { lista: [] };
  const sumar = (ls) => { for (const l of ls) if (!est.lugares.lista.some((x) => x.id === l.id)) est.lugares.lista.push(l); };
  if (!est.lugaresV1) sumar(LUGARES_ANTIOQUIA());
  if (!est.lugaresV2) sumar(LUGARES_RESTO());
  est.lugaresV1 = est.lugaresV2 = true;
}
// Con los datos de ejemplo (la rutina, los hábitos y los días de fútbol de la app): lo que traía antes un equipo nuevo.
// Lo usan "Cargar el ejemplo" de la bienvenida y las pruebas
const conElEjemplo = () => ({ ...inicial(), ...Object.fromEntries(MIGRACIONES.map((k) => [k, true])), bienvenida: true });
// Una cuenta (o un equipo) que empieza de cero: nada de otra persona (ni su rutina, ni sus hábitos, ni su moto, ni su
// peso), la semana 1 es la de hoy (sin semanas pasadas) y la bienvenida de Hoy explica cómo llenar cada cosa
const nuevo = () => {
  const est = conElEjemplo();
  est.habitos = [];
  est.rutina = [];
  est.config.futbol = [];
  est.config.semana1 = lunesDeFecha(iso());
  est.recordatorios = { vehiculos: [], lista: [], eventos: [] };
  // Los planes de comida quedan de ejemplo hasta que anote su primer peso (ahí se recalculan con el suyo)
  Object.assign(est.dieta.config, { pesoInicio: null, meta: null, estatura: null });
  return est;
};

let estado = null, oyentes = [];

// 12 nov 2026: tobillo los días de pierna y hombro y codo los de torso, empuje y tirón. Los días cuyo calentamiento ya
// se editó (d.extras) los reciben (el tobillo después de la rodilla, hombro y codo antes del lazo); después se pueden quitar
function fortalecimiento(est) {
  if (est.fortalecimientoV1) return;
  for (const id of ['tobillo', 'hombro-codo']) {
    const s = SESIONES.find((x) => x.id === id);
    if (!est.sesiones.some((x) => x.id === id)) est.sesiones.push(copia(s));
  }
  for (const d of est.rutina || []) {
    if (!Array.isArray(d.extras) || !d.calentamiento) continue;
    const id = d.calentamiento === 'pierna' ? 'tobillo' : 'hombro-codo';
    if (d.extras.includes(id)) continue;
    const i = d.extras.indexOf(id === 'tobillo' ? 'rodilla' : 'lazo');
    d.extras.splice(i < 0 ? d.extras.length : id === 'tobillo' ? i + 1 : i, 0, id);
  }
  est.fortalecimientoV1 = true;
  est.cambio = Date.now();
}
// Paralelas y dominadas del calentamiento: quedan como primer ejercicio del día para anotarlas, y cuentan en las series
// de pecho y espalda. Días de empuje: paralelas; de tirón: dominadas; de torso: 2 de dominadas y 2 de paralelas.
// Llevan calentamiento: true (no piden subir peso ni se usan para la aproximación del primer top set). Se cambian en Editar
export const CALENTAMIENTO_PESO = { empuje: ['par'], tiron: ['dom'], torso: ['dom', 'par'] };
const EJ_CALENTAMIENTO = { par: ['Paralelas (calentamiento)', 'Pecho', /paralelas|fondos/i], dom: ['Dominadas (calentamiento)', 'Espalda', /dominadas/i] };
export function calentamientoPeso(est) {
  if (est.calentamientoPesoV1) return;
  for (const d of est.rutina || []) {
    const nuevos = [];
    for (const k of CALENTAMIENTO_PESO[d.calentamiento] || []) {
      const [nombre, musculo, yaEsta] = EJ_CALENTAMIENTO[k], id = d.id + '-cal-' + k;
      if (d.ejercicios.some((ej) => yaEsta.test(ej.nombre) || ej.id === id)) continue;
      nuevos.push({ id, nombre, musculo, calentamiento: true, nota: 'Peso corporal. Deja 3 o más reps en reserva: es para calentar, no para llegar cansado al primer ejercicio.',
        filas: filasDeEsquema('2×5-12').map((f, j) => ({ ...f, id: id + '-' + (j + 1), descanso: 60 })) });
    }
    d.ejercicios.unshift(...nuevos);
  }
  est.calentamientoPesoV1 = true;
  est.cambio = Date.now();
}
const leerClave = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (err) { return null; } };

// Poner el tope de una máquina desde Editar sin haber abierto Gym dejaba una semana llamada «null» (sin nada anotado)
function quitarSemanaNula(est) {
  const mala = (est.semanas || {}).null;
  if (mala && !Object.values(mala).some((r) => r && r.reps)) delete est.semanas.null;
}

export function cargar() {
  const guardado = leerClave(CLAVE);
  estado = guardado && guardado.version === 1 ? { ...inicial(), ...guardado } : nuevo();
  // Sesiones nuevas que trae una versión de la app y aún no están en el celular (las de los libros, cuando lleguen: src/contenidos.js)
  sumarSesiones();
  // Una sola vez: últimos registros, descansos y semana 1 traídos de la hoja de Google
  if (!estado.hojaAplicada) { aplicarHoja(estado); estado.hojaAplicada = true; }
  if (!estado.diasV2) { moverDias(estado); estado.diasV2 = true; }
  if (!estado.dieta) estado.dieta = dietaInicial();
  // Carbos y grasa por kg: se toman de los planes que ya tiene el celular, así recalcular con el mismo peso no cambia nada
  if (!estado.dieta.config.carbKg) Object.assign(estado.dieta.config, macrosPorKg(estado.dieta.planes, estado.dieta.alimentos, estado.dieta.config.pesoBase));
  estado.config.objetivos ??= copia(OBJETIVOS);
  estado.config.metas.pantalla ??= METAS.pantalla;
  if (!estado.futbolV1) { rutinaFutbol(estado); estado.futbolV1 = true; }
  if (!estado.piernasV2) { piernasCbum(estado); estado.piernasV2 = true; }
  if (!estado.finanzas) estado.finanzas = FINANZAS();
  estado.finanzas.prestamos ??= [];
  estado.finanzas.subs ??= [];
  // Las fichas «Tarjeta o crédito» en cero que creaba el botón de antes de 💳 Deudas (sin nada anotado con ellas)
  quitarFichasVacias(estado.finanzas);
  // Una sola vez: las categorías nuevas (familia, mascotas, viajes, ventas…) se agregan al final sin tocar las tuyas
  if (!estado.finCatV2) {
    const cats = estado.finanzas.categorias, base = { gasto: CATEGORIAS_GASTO, ingreso: CATEGORIAS_INGRESO };
    for (const tipo of ['gasto', 'ingreso']) for (const id of CATEGORIAS_NUEVAS_V2[tipo]) {
      if (cats[tipo].some((c) => c.id === id)) continue;
      const c = base[tipo].find((x) => x.id === id);
      cats[tipo].push(tipo === 'gasto' ? { ...c, presupuesto: 0 } : { ...c });
    }
    estado.finCatV2 = true;
  }
  if (!estado.recordatorios) estado.recordatorios = RECORDATORIOS();
  estado.recordatorios.eventos ??= [];
  ponerCreados(estado.recordatorios.lista);
  quitarSemanaNula(estado);
  sembrarLugares(estado);
  estado.libros ??= {};
  estado.estudio ??= { cursos: {}, tarjetas: {}, dias: {} };
  if (estado.fenix) moverFenix(estado);
  quitarRepetidos(estado);
  dietaEnergia(estado);
  dietaProgreso(estado);
  fortalecimiento(estado);
  calentamientoPeso(estado);
  const c = estado.config, n = CONFIG_NUEVA();
  for (const k of Object.keys(n)) c[k] ??= n[k];
  ponerSemana1(c.semana1);
  return estado;
}

// ---------- Usuarios ----------
// Con nube, cada usuario tiene su propio objeto en el celular. Mientras no se sabe quién entra, no se escribe nada.
export function esperarUsuario() {
  CLAVE = BASE; escribible = false;
  usarCuentaUso(null); // 📊 tampoco se cuenta el uso
  usarCuentaIA(null); // 🤖 ni lo que gasta la IA
  estado = nuevo();
  ponerSemana1(estado.config.semana1);
  repintar();
}
export function usarUsuario(id) {
  const clave = BASE + ':' + id;
  if (CLAVE === clave && escribible && estado) return;
  // Los datos de antes (una sola clave) pasan al usuario que ya los sincronizaba, o al primero que entre si nunca se subieron
  const viejo = leerClave(BASE);
  if (leerClave(clave) == null && viejo && viejo.version === 1 && (!viejo.nube || viejo.nube.usuario === id)) {
    try { localStorage.setItem(clave, JSON.stringify(viejo)); localStorage.removeItem(BASE); } catch (err) {}
  }
  CLAVE = clave; escribible = true;
  usarCuentaUso(':' + id); // 📊 cada cuenta cuenta lo suyo (src/uso.js)
  usarCuentaIA(':' + id); // 🤖 y su gasto de IA y respuestas guardadas (src/ia-uso.js)
  cargar();
  repintar();
}
export const claveActual = () => CLAVE;
// Ya se sabe de quién son los datos y se guardan en este equipo (con nube, después de entrar)
export const guardandoAqui = () => escribible;

// Bienvenida de un usuario nuevo: empezar vacío o cargar el ejemplo (rutina, hábitos y días de fútbol). El ejemplo solo
// llena lo que está vacío: nunca reemplaza lo que ya tiene (por ejemplo, si sus datos acaban de bajar de la nube)
export function elegirPlantilla(vacia) {
  if (!vacia) {
    const ej = conElEjemplo();
    if (!estado.habitos.length) estado.habitos = ej.habitos;
    if (!estado.rutina.length) estado.rutina = ej.rutina;
    if (!estado.config.futbol.length) estado.config.futbol = ej.config.futbol;
  }
  delete estado.bienvenida;
  guardar();
}
// Solo para las pruebas (rutinaPrueba en main.js, en desarrollo): empezar como una cuenta nueva o con el ejemplo de siempre
export function empezarDePrueba(conEjemplo) {
  estado = { ...(conEjemplo ? conElEjemplo() : nuevo()), nube: estado ? estado.nube : null };
  ponerSemana1(estado.config.semana1);
  guardar();
}
export const e = () => estado || cargar();

// 23 oct 2026: lun empuje, mar tirón, mié pierna A, vie torso A, sáb pierna B. Si ya se cambió a mano, no se toca.
const DIAS_ANTES = { d1: 1, d2: 2, d3: 3, d5: 5, d6: 6 }, DIAS_AHORA = { d1: 5, d2: 3, d3: 1, d5: 2, d6: 6 };
function moverDias(est) {
  if (!est.rutina.every((d) => !(d.id in DIAS_ANTES) || d.diaSemana === DIAS_ANTES[d.id])) return;
  for (const d of est.rutina) if (d.id in DIAS_AHORA) d.diaSemana = DIAS_AHORA[d.id];
}

// 24 oct 2026: fútbol mié y vie de noche: días de partido, objetivos de aductores, glúteo y pantorrilla y plan de comida "fútbol"
function rutinaFutbol(est) {
  est.config.futbol ??= [...FUTBOL];
  for (const [m, rango] of Object.entries(OBJETIVOS)) est.config.objetivos[m] ??= [...rango];
  const dt = est.dieta;
  if (dt && !dt.planes.futbol) {
    const c = dt.config, x = macrosPorKg({ futbol: PLANES.futbol }, ALIMENTOS, CONFIG_DIETA.pesoBase);
    dt.planes.futbol = copia(PLANES.futbol);
    c.kcalKg.futbol ??= CONFIG_DIETA.kcalKg.futbol;
    c.protKg.futbol ??= CONFIG_DIETA.protKg.futbol;
    if (c.carbKg && c.grasaKg) { c.carbKg.futbol ??= x.carbKg.futbol; c.grasaKg.futbol ??= x.grasaKg.futbol; }
    // Los otros planes ya se recalcularon con otro peso: este se pone al mismo
    if (c.pesoBase !== CONFIG_DIETA.pesoBase) dt.planes.futbol = recalcular(dt.planes.futbol, dt.alimentos, objetivo(c, 'futbol', c.pesoBase)).plan;
  }
}

// 24 oct 2026: la semana sigue como antes (lun empuje, mar tirón, mié pierna A, vie torso A, sáb pierna B) y las dos piernas son la
// de Cbum. Puede venir de la semana vieja (d2/d6) o de la de fútbol que alcanzó a llegar (p1/p2 con los días movidos). Los registros
// de cada ejercicio que sigue (el mismo o su equivalente) pasan al nuevo en todas las semanas; los demás quedan guardados.
const PIERNAS = { d2: 'pa', p1: 'pa', d6: 'pb', p2: 'pb' };
// Por día nuevo, en el orden de PIERNA: ejercicios viejos equivalentes
const EQUIVALENTES = {
  pa: [['d2-6', 'p1-5'], ['d2-3', 'p1-1'], ['d2-5', 'p1-4'], ['p1-2'], ['p1-6'], [], ['d2-1', 'p1-7']],
  pb: [['d6-8', 'p2-1'], [], ['d6-7', 'p2-3'], ['d6-3'], [], ['d6-6', 'p2-6'], ['d6-1', 'p2-7']],
};
const DIAS_FUTBOL = { d3: 2, d1: 3, d5: 4 }, CARDIO_FUTBOL = { d1: '', d5: 'Cardio suave 15-20 min (mañana hay fútbol)' };
function piernasCbum(est) {
  const viejos = {}, dias = {};
  for (const d of est.rutina) if (d.id in PIERNAS) { dias[d.id] = d; for (const ej of d.ejercicios) viejos[ej.id] = ej; }
  est.rutina = est.rutina.map((d) => (d.id in PIERNAS ? copia(RUTINA.find((x) => x.id === PIERNAS[d.id])) : d));
  const pasar = (de, a) => { for (const regs of Object.values(est.semanas)) if (regs[de] && !regs[a]) regs[a] = { ...regs[de] }; };
  for (const [viejo, nuevo] of Object.entries(PIERNAS)) if (dias[viejo]) pasar('cardio@' + viejo, 'cardio@' + nuevo);
  for (const d of est.rutina) {
    if (!EQUIVALENTES[d.id]) continue;
    d.ejercicios.forEach((ej, i) => {
      for (const id of EQUIVALENTES[d.id][i]) {
        const viejo = viejos[id];
        if (!viejo) continue;
        ej.filas.forEach((f, j) => {
          // Una fila vieja va solo a la nueva de su misma posición (no se duplican series); el último peso sí sirve para todas
          const vf = viejo.filas[Math.min(j, viejo.filas.length - 1)];
          if (vf.ultimo && !f.ultimo) f.ultimo = { ...vf.ultimo };
          if (j < viejo.filas.length) pasar(vf.id, f.id);
        });
      }
    });
  }
  if (est.rutina.every((d) => !(d.id in DIAS_FUTBOL) || d.diaSemana === DIAS_FUTBOL[d.id])) {
    for (const d of est.rutina) {
      if (!(d.id in DIAS_FUTBOL)) continue;
      const base = RUTINA.find((x) => x.id === d.id);
      d.diaSemana = base.diaSemana;
      if (d.cardio === CARDIO_FUTBOL[d.id]) d.cardio = base.cardio;
      if (/fútbol en la noche/.test(d.previo || '')) delete d.previo;
    }
  }
}

// Fénix se guardaba aparte (e().fenix y dias[fecha].fenix) antes de ser un libro más
function moverFenix(est) {
  const { preocupaciones = [], problemas = [], metas = [], ...resto } = est.fenix;
  est.libros.fenix = { ...progresoInicial(), ...resto, fichas: { preocupaciones, problemas, metas } };
  for (const d of Object.values(est.dias)) if (d.fenix) { (d.libros ??= {}).fenix = d.fenix; delete d.fenix; }
  delete est.fenix;
}

// Las sesiones de siempre y las de los libros que aún no tiene este usuario. Devuelve cuántas sumó
function sumarSesiones() {
  if (!estado || !estado.sesiones) return 0;
  let n = 0;
  for (const s of [...SESIONES, ...LIBROS.flatMap((l) => l.sesiones || [])]) if (!estado.sesiones.some((x) => x.id === s.id)) { estado.sesiones.push(copia(s)); n++; }
  return n;
}
// Al llegar los libros (después de abrir la app), sus sesiones entran como antes entraban al cargar
alCargarContenidos(() => { if (sumarSesiones()) escribir(); });

let alGuardar = [], sinEspacio = false;
// Guarda y, si el navegador está lleno, va quitando las copias internas de esta cuenta (en ese orden) hasta que quepa:
// «:antes» es solo por si acaso (también hay copias diarias) y «:base» se vuelve a crear al sincronizar
function ponerConEspacio(clave, texto, sobran) {
  for (const s of [null, ...sobran]) {
    try { if (s) localStorage.removeItem(CLAVE + s); localStorage.setItem(clave, texto); return true; } catch (err) {}
  }
  return false;
}
function escribir() {
  if (!escribible) return;
  if (ponerConEspacio(CLAVE, JSON.stringify(estado), [':antes', ':base'])) sinEspacio = false;
  else {
    // Un solo aviso hasta que vuelva a caber. Sin ventana (pruebas) no hay a quién avisar
    if (!sinEspacio && typeof alert === 'function') setTimeout(() => alert('Este equipo no tiene espacio: lo que anotes ahora se pierde al cerrar la app. Exporta una copia en Ajustes y libera espacio.'), 50);
    sinEspacio = true;
  }
}
// Cada cambio real queda marcado con la hora (cambio) y avisa a la nube y a la hoja (alGuardarse)
export function guardar(conRepintar = true) {
  // Siempre más nuevo que lo último sincronizado: si el reloj de otro equipo va adelantado, un cambio hecho aquí justo
  // después de bajar lo suyo quedaba "más viejo" que la nube y se perdía en la siguiente bajada
  estado.cambio = Math.max(Date.now(), ((estado.nube && estado.nube.base) || 0) + 1, (estado.cambio || 0) + 1);
  escribir();
  alGuardar.forEach((f) => f());
  if (conRepintar) repintar();
}
// Cambios que no se sincronizan (el temporizador en curso): se guardan aquí sin marcar cambio
export function guardarAqui() { escribir(); repintar(); }
// Solo pantalla (cambiar de día o de semana): no cuenta como cambio
export function repintar() { oyentes.forEach((f) => f()); }
export function alCambiar(f) { oyentes.push(f); }
export function alGuardarse(f) { alGuardar.push(f); }

// ---------- Nube ----------
// Lo que se sube: todo menos el temporizador en curso y los datos de la propia sincronización
export function datosParaNube() {
  const { activo, nube, bienvenida, ...resto } = estado;
  return resto;
}
export function reemplazar(datos) {
  const propio = { activo: estado.activo, nube: estado.nube };
  estado = { ...inicial(), ...datos, ...propio };
  sembrarLugares(estado);
  quitarRepetidos(estado);
  dietaEnergia(estado);
  dietaProgreso(estado);
  fortalecimiento(estado);
  calentamientoPeso(estado);
  for (const [k, v] of Object.entries(CONFIG_NUEVA())) estado.config[k] ??= v;
  ponerSemana1(estado.config.semana1);
  escribir();
  repintar();
}
export function marcarNube(nube) { estado.nube = nube; escribir(); }
// La última copia sincronizada: contra ella se sabe qué cambió cada equipo. Si no cabe, se combina sin ella
// Va con su versión (la de estado.nube.base al guardarla): si otra pestaña o ventana de este equipo guardó otra copia, la
// versión no coincide y no se usa. Antes se usaba igual, y una pestaña con datos viejos en memoria «combinaba» contra la base
// de otra y subía sus recordatorios viejos encima de los nuevos (23 nov 2026: se perdieron los hechos del 13 al 22 nov)
const versionBase = () => (estado && estado.nube && estado.nube.base) || null;
export function guardarBase(datos) {
  if (!ponerConEspacio(CLAVE + ':base', JSON.stringify({ baseV2: true, version: versionBase(), datos }), [':antes'])) try { localStorage.removeItem(CLAVE + ':base'); } catch (err) {}
}
export function leerBase() {
  const b = leerClave(CLAVE + ':base');
  if (!b || !b.baseV2) return null; // copia de antes de este arreglo, sin versión: no se sabe de qué paso es, se junta sin ella
  return b.version != null && b.version === versionBase() ? b.datos : null;
}
// Otra pestaña o ventana de la app guardó: esta se pone al día con eso en vez de seguir con lo viejo que tenía en memoria
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (ev) => {
    if (!escribible || ev.key !== CLAVE || ev.newValue == null) return;
    cargar();
    repintar();
  });
}
// Copia de lo que había aquí antes de combinar, por si algo sale mal
export function guardarAntes(datos) { try { localStorage.setItem(CLAVE + ':antes', JSON.stringify(datos)); } catch (err) {} }
export function marcarCambio(ts) { estado.cambio = ts; escribir(); }

export function dia(fecha = iso()) {
  const d = (e().dias[fecha] ??= {});
  d.habitos ??= {};
  d.metas ??= { agua: 0, pasos: 0, calorias: 0, lectura: 0 };
  d.crono ??= {};
  return d;
}
// Para pintar o hacer cuentas: si ese día no tiene nada, uno en blanco que NO queda en los datos. Con dia(), solo abrir la
// app dejaba guardado un día vacío. Para anotar algo, dia().
export const verDia = (fecha = iso()) => (e().dias[fecha] ? dia(fecha) : { habitos: {}, metas: { agua: 0, pasos: 0, calorias: 0, lectura: 0 }, crono: {} });

// ---------- Semanas ----------
// La semana de trabajo es la del calendario (cambia sola cada lunes), o una más adelante si se abrió a mano
export const semanaActual = () => Math.max(1, semanaDe(), e().semanaAbierta || 0);
export function abrirSemana() { e().semanaAbierta = semanaActual() + 1; guardar(); return e().semanaAbierta; }
// Solo se puede deshacer la última semana abierta a mano, y si no tiene nada anotado
export function semanaQuitable() {
  const n = e().semanaAbierta;
  if (!n || n <= semanaDe()) return null;
  const regs = e().semanas[n] || {};
  // Cualquier dato anotado (reps, peso o el cardio) cuenta
  return Object.values(regs).some((r) => Object.values(r || {}).some((v) => v != null && String(v).trim() !== '')) ? null : n;
}
export function quitarSemana() {
  const n = semanaQuitable();
  if (!n) return;
  delete e().semanas[n];
  e().semanaAbierta = n - 1 > semanaDe() ? n - 1 : null;
  guardar();
}

// ---------- Mañana ----------
// Sin hábitos no hay mañana completa (si no, la racha no termina nunca)
// Los hábitos que tocan ese día (sin días elegidos, todos los días)
export const habitosDe = (fecha = iso()) => e().habitos.filter((h) => !(h.dias && h.dias.length) || h.dias.includes(diaSemana(fecha)));
export function mananaCompleta(fecha) {
  const d = e().dias[fecha], hs = habitosDe(fecha);
  return !!d && hs.length > 0 && hs.every((h) => d.habitos && d.habitos[h.id]);
}
export function hechosManana(fecha = iso()) {
  const d = e().dias[fecha];
  return habitosDe(fecha).filter((h) => d && d.habitos && d.habitos[h.id]).length;
}
// Parte hecha (0–1); sin hábitos es 0
export const fraccionManana = (fecha = iso()) => (habitosDe(fecha).length ? hechosManana(fecha) / habitosDe(fecha).length : 0);
// Lo escrito en un hábito "Con texto": el de agradecer sigue en d.gratitud (columna Gratitud); los demás en d.textos
export const textoHabito = (d, h) => (h.id === 'agradecer' ? d.gratitud : d.textos && d.textos[h.id]) || '';
export function ponerTextoHabito(d, h, texto) {
  if (h.id === 'agradecer') d.gratitud = texto;
  else (d.textos ??= {})[h.id] = texto;
}
// Celda de un hábito en la hoja y el CSV: la hora y, si tiene texto propio, el texto
export const celdaHabito = (d, h) => {
  const t = h.id === 'agradecer' ? '' : textoHabito(d, h), hecho = d.habitos && d.habitos[h.id];
  return [hecho ? hora(hecho.ts) : '', t].filter(Boolean).join(' · ');
};
// La primera pastilla marcada inicia la espera del desayuno
export function pastillaDe(d) {
  const p = e().habitos.find((h) => h.tipo === 'pastilla');
  return p && d.habitos && d.habitos[p.id];
}

// Días con la mañana completa. "Nunca falles dos veces": un día fallado no suma pero no corta; dos seguidos, sí.
// Los días sin hábitos programados no cuentan. Si hoy aún no está completa, cuenta hasta ayer.
export function racha(hoy = iso()) {
  if (!e().habitos.length) return 0;
  let n = 0, fallos = 0, f = mananaCompleta(hoy) ? hoy : sumarDias(hoy, -1);
  for (let i = 0; i < 3650; i++, f = sumarDias(f, -1)) {
    if (!habitosDe(f).length) continue;
    if (mananaCompleta(f)) { n++; fallos = 0; } else if (++fallos > 1) break;
  }
  return n;
}

// ---------- Cronómetros (caminar, lectura): acumulan segundos y pueden estar corriendo ----------
export function segundosCrono(c) {
  if (!c) return 0;
  return (c.acumulado || 0) + (c.inicio ? (Date.now() - c.inicio) / 1000 : 0);
}
export function alternarCrono(fecha, id) {
  const d = dia(fecha), c = (d.crono[id] ??= { acumulado: 0, inicio: null });
  if (c.inicio) { c.acumulado = segundosCrono(c); c.inicio = null; } else c.inicio = Date.now();
}

// ---------- Metas ----------
export function avanceMetas(fecha = iso()) {
  const d = verDia(fecha), m = d.metas, meta = { ...e().config.metas };
  // El cronómetro de 🎓 Estudiar también suma a la lectura
  const lectura = Math.floor((segundosCrono(d.crono.lectura) + segundosCrono(d.crono.estudio)) / 60) + (m.lectura || 0);
  // Calorías: lo anotado a mano más las comidas marcadas en Dieta; la meta es la del plan que toca ese día
  const comidas = comidasDelDia(fecha);
  if (e().dieta) meta.calorias = Math.round(totalPlan(planDieta(fecha), e().dieta.alimentos).kcal);
  const valores = { agua: m.agua || 0, pasos: m.pasos || 0, calorias: (m.calorias || 0) + comidas.kcal, lectura, pantalla: m.pantalla ?? null };
  // Pantalla es un máximo: cumplida si se anotó y no pasa del máximo; si se pasa, baja en proporción. Sin anotar, 0
  const parte = (k) => (k === 'pantalla' ? (valores.pantalla == null ? 0 : valores.pantalla <= meta.pantalla ? 1 : meta.pantalla / valores.pantalla) : Math.min(1, meta[k] ? valores[k] / meta[k] : 0));
  const partes = Object.fromEntries(Object.keys(meta).map((k) => [k, parte(k)]));
  // El total es de las metas que el usuario tiene a la vista (Editar > Pantallas); sin ninguna, no cuenta (null)
  const activas = visibles(e().config, 'metas').filter((k) => k in partes);
  const total = activas.length ? activas.reduce((a, k) => a + partes[k], 0) / activas.length : null;
  return { valores, partes, total, meta, activas };
}

// ---------- Fútbol ----------
// Partido ese día: día de fútbol y sin pausa (⏸ en Editar o en Hoy; src/futbol.js)
export const hayFutbol = (fecha = iso()) => juegaEl(e().config, fecha);
// Mañana en versión corta: el día del partido ('hoy') y el día siguiente ('ayer'); null si no toca
export const mananaCorta = (fecha = iso()) => (hayFutbol(fecha) ? 'hoy' : hayFutbol(sumarDias(fecha, -1)) ? 'ayer' : null);
// Las 3 prioridades de un día: se escriben la noche anterior en el Cierre de la noche (dias[fecha].prioridades)
export const prioridadesDe = (fecha = iso()) => (e().dias[fecha] || {}).prioridades || '';
// Cada línea es una prioridad (sin el "1." o el "-" del principio). Se marcan hechas por su texto en
// dias[fecha].prioridadesHechas = { texto: hora }, así cambiar el orden o corregir otra línea no mueve las marcas
export const listaPrioridades = (texto) => String(texto || '').split('\n').map((t) => t.replace(/^\s*(\d+\s*[.)-]|[-•*])\s*/, '').trim()).filter(Boolean);
export function avancePrioridades(d) {
  const hechas = (d && d.prioridadesHechas) || {}, lista = listaPrioridades(d && d.prioridades).map((texto) => ({ texto, hecha: hechas[texto] || null }));
  return { lista, hechas: lista.filter((x) => x.hecha).length, total: lista.length };
}

// ---------- Dieta ----------
// Plan que toca por el día: partido → fútbol, pierna → inferior, resto → superior, sin entreno → descanso o recarga si mañana hay partido
// Desde el 1 nov 2026 la recarga es cada dos semanas (antes era todo descanso antes de partido: esos días no cambian)
const RECARGA_DESDE = '2026-11-01';
// 🛌 Días de descanso y entrenos movidos: dias[fecha].descanso = true (ese día no se entrena) y, si su sesión se pasó a otro
// día de la misma semana, dias[fecha].movido = 'AAAA-MM-DD' (allá se hace y cuenta). Lo usan el día de gym, la comida del
// día y la semana del gym. Sin nada marcado, cada día es el de su rutina, como siempre
const rutinaDelDia = (fecha) => { const n = diaSemana(fecha); return e().rutina.find((x) => x.id !== 'core' && x.diaSemana === n) || null; };
export const descansaEl = (fecha) => !!(((e().dias || {})[fecha]) || {}).descanso;
export const movidoDe = (fecha) => (((e().dias || {})[fecha]) || {}).movido || null;
// Las sesiones de una fecha: la suya (si no descansa), las que se pasaron a ese día y, al final, el ＋ día extra
// (src/dia-extra.js). Lo que mide si cumpliste el plan usa sesionesDelPlan: el extra no suma ni cuenta como que faltó
export function sesionesDeFecha(fecha) {
  const x = extraDe(e(), fecha), plan = sesionesDelPlan(fecha);
  return x ? [...plan, x] : plan;
}
export function sesionesDelPlan(fecha) {
  const out = [], propia = rutinaDelDia(fecha);
  if (propia && !descansaEl(fecha)) out.push(propia);
  for (let i = -6; i <= 6; i++) {
    const o = sumarDias(fecha, i), s = i && movidoDe(o) === fecha ? rutinaDelDia(o) : null;
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}
// De dónde viene una sesión que se hace en otra fecha (o null)
export function origenMovido(fecha, sesion) {
  for (let i = -6; i <= 6; i++) { const o = sumarDias(fecha, i); if (i && movidoDe(o) === fecha && rutinaDelDia(o) === sesion) return o; }
  return null;
}
const diaDeRutina = (fecha) => sesionesDeFecha(fecha)[0];
const candidataRecarga = (f) => !diaDeRutina(f) && !hayFutbol(f) && hayFutbol(sumarDias(f, 1));
export function tipoDietaAuto(fecha = iso()) {
  const futbolManana = hayFutbol(sumarDias(fecha, 1)) && (fecha < RECARGA_DESDE
    || tocaRecarga(fecha, { desde: RECARGA_DESDE, candidata: candidataRecarga, manual: (f) => (e().dias[f] || {}).dieta }));
  return tipoDeDia(diaDeRutina(fecha), hayFutbol(fecha), futbolManana);
}
// Plan del día: el elegido a mano ese día o el que toca
export function tipoDieta(fecha = iso()) {
  const d = e().dias[fecha];
  return (d && d.dieta) || tipoDietaAuto(fecha);
}
// El plan de ese día, con lo que se cambió solo ese día (🔄 Equivalencias → "Solo hoy")
export const planDieta = (fecha = iso()) => { const tipo = tipoDieta(fecha), dd = e().dias[fecha]; return conCambiosDelDia(e().dieta.planes[tipo], tipo, dd && dd.cambios); };
// Comidas marcadas: guardan sus calorías y proteína del momento (si después cambia el plan, el día no cambia)
export function comidasDelDia(fecha = iso()) {
  const c = (e().dias[fecha] && e().dias[fecha].comidas) || {};
  return Object.values(c).reduce((t, x) => ({ kcal: t.kcal + (x.kcal || 0), p: t.p + (x.p || 0), c: t.c + (x.c || 0), g: t.g + (x.g || 0), n: t.n + 1 }), { kcal: 0, p: 0, c: 0, g: 0, n: 0 });
}

// ---------- Copia de seguridad ----------
export function exportar() { return JSON.stringify(estado, null, 1); }
// Una copia con la rutina rota dejaba la app en blanco al recargar: se revisa antes de reemplazar nada
const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const copiaValida = (d) => esObjeto(d) && d.version === 1 && Array.isArray(d.rutina)
  && d.rutina.every((x) => esObjeto(x) && Array.isArray(x.ejercicios) && x.ejercicios.every((ej) => esObjeto(ej) && Array.isArray(ej.filas)))
  && ['semanas', 'dias', 'config', 'finanzas', 'dieta', 'recordatorios'].every((k) => d[k] == null || esObjeto(d[k]))
  && ['habitos', 'sesiones'].every((k) => d[k] == null || Array.isArray(d[k]));
export function importar(texto) {
  const datos = JSON.parse(texto);
  if (!copiaValida(datos)) throw new Error('El archivo no es una copia de esta app o está dañado. No se cambió nada.');
  estado = { ...inicial(), ...datos, nube: estado.nube };
  sembrarLugares(estado);
  for (const [k, v] of Object.entries(CONFIG_NUEVA())) estado.config[k] ??= v;
  ponerSemana1(estado.config.semana1);
  guardar();
}
// Borrar todo (Ajustes) es a propósito: la siguiente subida puede quitar muchos registros de la nube (nube.js lo frena si no)
let borradoAProposito = false;
export function tomarBorradoAProposito() { const b = borradoAProposito; borradoAProposito = false; return b; }
export function reiniciar() { estado = { ...nuevo(), nube: estado.nube }; ponerSemana1(estado.config.semana1); borradoAProposito = true; guardar(); }
