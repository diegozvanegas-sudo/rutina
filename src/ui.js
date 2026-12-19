// Pequeñas piezas de pantalla compartidas por las vistas
import { anotarPestana } from './uso.js';
import { e } from './estado.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function barra(fraccion, clase = '') {
  const pct = Math.round(Math.max(0, Math.min(1, fraccion || 0)) * 100);
  return '<div class="barra ' + clase + '" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct + '%"></span></div>';
}

// Detalle al pasar el mouse, tocar o enfocar (main.js muestra el cuadro). El texto puede tener varias líneas
export const tip = (texto) => (texto ? ' data-tip="' + esc(texto) + '"' : '');
export const pct = (f) => Math.round((f || 0) * 100) + ' %';
export const miles = (n) => Math.round(n || 0).toLocaleString('es-CO');

// Identidad de un campo para encontrarlo de nuevo después de repintar: todos sus data-* juntos
// (con solo uno, campos distintos como el mínimo de Pecho y el de Core quedaban con la misma clave)
export function claveDeDatos(datos) {
  if (datos.serie) return 'serie:' + datos.serie;
  if (!datos.cambio) return null;
  return Object.keys(datos).filter((k) => k !== 'tipo').sort().map((k) => k + '=' + datos[k]).join('|');
}

// Acciones de los botones: data-accion="nombre" y los demás data-* como argumentos
const acciones = {};
export function registrar(mapa) { Object.assign(acciones, mapa); }
export function ejecutar(nombre, el, ev) {
  const f = acciones[nombre];
  if (f) f(el.dataset, el, ev);
  // 📊 Las pestañas (fin-pestana, dieta-pestana…) cuentan para saber qué se usa (src/uso.js)
  if (f && /-pestana$/.test(nombre) && el.dataset && el.dataset.p && typeof location !== 'undefined') anotarPestana(location.hash.slice(1).split('/')[0] || 'hoy', el.dataset.p);
}

// ---------- Avisos: sonido y vibración (al terminar un descanso, cambio de lado, etc.) ----------
let audio = null;
export function pitido(veces = 1) {
  if (navigator.vibrate) navigator.vibrate(veces > 1 ? [200, 120, 200, 120, 400] : [250]);
  if (!e().config.sonido) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < veces; i++) {
      const o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + i * 0.28;
      o.frequency.value = i === veces - 1 ? 1040 : 880;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g).connect(audio.destination);
      o.start(t0); o.stop(t0 + 0.24);
    }
  } catch (err) {}
}
// El navegador solo deja sonar después de un toque. Se llama al empezar un descanso o una sesión guiada,
// no en cada toque: en algunos celulares despertar el audio al abrir la app reanuda la música que estaba sonando.
export function prepararAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (err) {}
}

// Copiar al portapapeles; en navegadores sin permiso (http, celulares viejos) usa el método antiguo
export function copiarTexto(texto, aviso = 'Copiado') {
  const listo = () => toast('📋 ' + aviso);
  const viejo = () => {
    const a = document.createElement('textarea');
    a.value = texto; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) {}
    a.remove();
    if (ok) listo(); else toast('No se pudo copiar: abre "Ver texto" y cópialo a mano');
  };
  if (!(navigator.clipboard && window.isSecureContext)) { viejo(); return; }
  // Si el permiso del portapapeles se queda esperando, a los 1,5 s se copia con el método antiguo
  let hecho = false;
  const una = (f) => () => { if (!hecho) { hecho = true; f(); } };
  setTimeout(una(viejo), 1500);
  navigator.clipboard.writeText(texto).then(una(listo), una(viejo));
}

// Con deshacer, el aviso trae un botón y dura un poco más para alcanzar a tocarlo
let alDeshacer = null;
export function toast(msg, deshacer = null) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  alDeshacer = deshacer;
  if (deshacer) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.accion = 'toast-deshacer';
    b.textContent = 'Deshacer';
    t.append(' ', b);
  }
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.hidden = true; alDeshacer = null; }, deshacer ? 6000 : 2600);
}
registrar({
  'toast-deshacer'() {
    const f = alDeshacer;
    alDeshacer = null;
    document.getElementById('toast').hidden = true;
    if (f) f();
  },
});

// Botón que abre una sesión guiada por su id (las que el usuario eligió para el descanso, el partido o el calentamiento)
const ICONO_SESION = { checklist: '✅', calentamiento: '🔥', estiramiento: '🧘', fortalecimiento: '🦵', mente: '🧠' };
export function botonSesion(id, clase = 'secundario', texto = '') {
  const s = e().sesiones.find((x) => x.id === id);
  if (!s) return '';
  return '<button type="button" class="boton ' + clase + ' grande" data-accion="sesion" data-sesion="' + esc(s.id) + '">' + (ICONO_SESION[s.tipo] || '▶') + ' ' + esc(texto || s.nombre) + '</button>';
}

// ↑ ↓ para cualquier lista guardada en el estado ("finanzas.fijos"): usa la acción ed-mover de Editar
export function subirBajar(ruta, i) {
  const total = (ruta.split('.').reduce((o, k) => (o == null ? o : o[k]), e()) || []).length;
  return '<button type="button" class="icono" data-accion="ed-mover" data-lista="' + ruta + '" data-i="' + i + '" data-n="-1" aria-label="Subir"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
    '<button type="button" class="icono" data-accion="ed-mover" data-lista="' + ruta + '" data-i="' + i + '" data-n="1" aria-label="Bajar"' + (i >= total - 1 ? ' disabled' : '') + '>↓</button>';
}
