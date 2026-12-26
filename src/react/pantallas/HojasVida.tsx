// 📄 Hojas de vida: varias guardadas (la tuya, la de otra persona…). Cada una se ve en grande en A4 (🎨 Diseño o
// 📄 Portales) y se edita escribiendo encima de la hoja (lo que no es texto abre su parte del formulario) o en el panel
// por partes, que actualiza la hoja mientras se escribe. «👁️ Ver en grande» antes de «Descargar PDF», con el aviso de si
// cabe en una página. Solo la ve el admin (SOLO_ADMIN_SECCIONES en permisos.js): son datos personales de otras personas.
// Reglas, plantillas y campos por ruta: src/hojas-de-vida.js · medir, escribir encima, foto e imprimir:
// src/hojas-de-vida-equipo.js. Se guarda en e().hojasVida y va a la nube como una parte más
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Box, Button, ButtonBase, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Menu, MenuItem, NativeSelect, OutlinedInput, Slider, useMediaQuery } from '@mui/material';
import { e, guardar } from '../../estado.js';
import { toast } from '../../ui.js';
import { fechaCorta } from '../../fechas.js';
import {
  nuevaHoja, duplicar, normalizar, hojasEnOrden, paraExportar, leerImportado, frasesPara, faltaLlenar, porLlenar, colores, TAMANOS_LETRA,
  COMBINACIONES, MESES_CORTOS, plantilla, habilidadesPortales, nuevoId, leerRuta, ponerRuta,
} from '../../hojas-de-vida.js';
import { pintarYMedir, medir, imprimir, leerArchivo, cargarImagen, fotoCuadrada, fotoNormal, bajarArchivo } from '../../hojas-de-vida-equipo.js';
import { usarEstado } from '../usarEstado';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { TituloPantalla, Nota, Detalle } from '../ui/Textos';
import { Campo, CampoLargo, DOS } from '../ui/Campo';
import { Opciones } from '../ui/Varios';
import { Vacio } from '../ui/Vacio';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
type Formato = 'diseno' | 'portales';
type Medida = { cabe: boolean; avisos: { grave: boolean; texto: string }[]; alto?: number };
type Editar = { alEditar: (ruta: string, texto: string) => void; alAbrir: (parte: string) => void };
const VISTA = 'hojas';
const FORMATOS: [Formato, string][] = [['diseno', '🎨 Diseño'], ['portales', '📄 Portales (ATS)']];
const DONDE: [string, string][] = [['ambas', 'Las dos'], ['diseno', 'Solo diseño'], ['portales', 'Solo portales']];
// Cada parte del formulario (lo que abre tocar una fecha, una barra o un título en la hoja)
const PARTES: Record<string, string> = {
  datos: '👤 Datos y foto', titulo: '🎯 Título del cargo', perfil: '📝 Perfil', experiencia: '💼 Experiencia', formacion: '🎓 Formación',
  herramientas: '🛠️ Herramientas', competencias: '🤝 Competencias', idiomas: '🌍 Idiomas', fortalezas: '⭐ Fortalezas', referencias: '📞 Referencias',
  portales: '📄 Habilidades en portales', colores: '🎨 Colores del diseño', letra: '🔠 Tamaño de letra',
};
// Lo que se eligió se recuerda mientras la app está abierta
const recuerdo = { abierta: null as string | null, formato: 'diseno' as Formato, modo: 'ver' as 'editar' | 'ver', panel: true, zoom: 'ancho' as 'ancho' | 'real' };

const hojas = () => (e().hojasVida ??= {}) as Record<string, Fin>;
const ahora = () => new Date().toISOString();
/** Cambia la hoja abierta y guarda (la vista se vuelve a pintar sola) */
function cambiar(id: string, f: (h: Fin) => void) {
  const h = hojas()[id];
  if (!h) return;
  f(h); h.cambio = ahora(); guardar();
}

// ---------- Lo que se está escribiendo en el formulario (la hoja lo muestra antes de guardarlo) ----------
let vivo: Record<string, string> = {};
const oyentesVivo = new Set<() => void>();
const avisarVivo = () => oyentesVivo.forEach((f) => f());
function ponerVivo(ruta: string, v: string) { if (vivo[ruta] !== v) { vivo = { ...vivo, [ruta]: v }; avisarVivo(); } }
function quitarVivo(ruta?: string) {
  if (ruta == null) { if (Object.keys(vivo).length) { vivo = {}; avisarVivo(); } return; }
  if (ruta in vivo) { const resto = { ...vivo }; delete resto[ruta]; vivo = resto; avisarVivo(); }
}
const usarVivo = () => useSyncExternalStore((f) => { oyentesVivo.add(f); return () => { oyentesVivo.delete(f); }; }, () => vivo);
function conVivo(h: Fin, v: Record<string, string>) {
  const rutas = Object.keys(v);
  if (!rutas.length) return h;
  const c = JSON.parse(JSON.stringify(h));
  for (const r of rutas) ponerRuta(c, r, v[r]);
  return c;
}
/** Guarda un campo por su ruta (desde el formulario o escribiendo sobre la hoja) */
function guardarRuta(id: string, ruta: string, valor: string) {
  quitarVivo(ruta);
  const h = hojas()[id];
  if (h && (leerRuta(h, ruta) ?? '') !== valor.trim()) cambiar(id, (x) => ponerRuta(x, ruta, valor));
}

const mover = (l: Fin[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; };
const BOTON = { minHeight: 44 };
const CAJA = { display: 'grid', gap: '10px', p: '12px', borderRadius: ESQUINA.boton, border: '1px solid', borderColor: 'divider', bgcolor: tokens.surface2 };

// ---------- Piezas del formulario ----------
/** Botones pequeños de una fila: subir, bajar y quitar */
function Mover({ l, i, alCambiar, quitar, nombre }: { l: Fin[]; i: number; alCambiar: (f: () => void) => void; quitar?: () => void; nombre: string }) {
  return (
    <Box sx={{ display: 'flex', gap: '2px', flex: 'none' }}>
      <IconButton aria-label={'Subir ' + nombre} disabled={i === 0} onClick={() => alCambiar(() => mover(l, i, -1))} sx={{ width: 40, height: 40 }}>↑</IconButton>
      <IconButton aria-label={'Bajar ' + nombre} disabled={i === l.length - 1} onClick={() => alCambiar(() => mover(l, i, 1))} sx={{ width: 40, height: 40 }}>↓</IconButton>
      <IconButton aria-label={'Quitar ' + nombre} data-t="hv-quitar" onClick={quitar || (() => alCambiar(() => l.splice(i, 1)))} sx={{ width: 40, height: 40 }}>✕</IconButton>
    </Box>
  );
}

/** Mes y año (desde / hasta). hasta permite «Actual» (vacío) */
const ANOS = (() => { const y = new Date().getFullYear() + 1, l: string[] = []; for (let a = y; a >= 1970; a--) l.push(String(a)); return l; })();
function MesAno({ etiqueta, valor, actual = false, alCambiar, id }: { etiqueta: string; valor: string; actual?: boolean; alCambiar: (v: string) => void; id: string }) {
  const [m, ponerM] = useState(valor ? valor.slice(5, 7) : actual ? 'actual' : ''), [a, ponerA] = useState(valor ? valor.slice(0, 4) : '');
  const poner = (mm: string, aa: string) => {
    ponerM(mm); ponerA(aa);
    if (mm === 'actual' || mm === '') { if (valor) alCambiar(''); return; }
    if (aa && mm + aa !== valor.slice(5, 7) + valor.slice(0, 4)) alCambiar(aa + '-' + mm);
  };
  return (
    <Box sx={{ display: 'grid', gap: '4px' }}>
      <Box component="label" htmlFor={id} sx={{ fontSize: TAMANO.nota, color: 'text.secondary' }}>{etiqueta}</Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: m === 'actual' ? '1fr' : '1fr 1fr', gap: '6px' }}>
        <NativeSelect id={id} input={<OutlinedInput fullWidth />} value={m} onChange={(ev) => poner(ev.target.value, a)} inputProps={{ 'aria-label': etiqueta + ': mes' }}>
          <option value="">Mes</option>
          {actual ? <option value="actual">Actual</option> : null}
          {MESES_CORTOS.map((t: string, i: number) => <option key={t} value={String(i + 1).padStart(2, '0')}>{t}</option>)}
        </NativeSelect>
        {m === 'actual' ? null : (
          <NativeSelect input={<OutlinedInput fullWidth />} value={a} onChange={(ev) => poner(m, ev.target.value)} inputProps={{ 'aria-label': etiqueta + ': año' }}>
            <option value="">Año</option>
            {ANOS.map((y) => <option key={y} value={y}>{y}</option>)}
          </NativeSelect>
        )}
      </Box>
    </Box>
  );
}

/** Chips que se agregan escribiendo y se quitan con ✕ (competencias, fortalezas) */
function Fichas({ l, alCambiar, nombre, sugeridas = [], id }: { l: string[]; alCambiar: (f: () => void) => void; nombre: string; sugeridas?: string[]; id: string }) {
  const campo = useRef<HTMLInputElement>(null);
  const agregar = (t: string) => {
    const v = t.trim();
    if (!v || l.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    alCambiar(() => l.push(v.slice(0, 80)));
    if (campo.current) campo.current.value = '';
  };
  const faltan = sugeridas.filter((s) => !l.some((x) => x.toLowerCase() === s.toLowerCase()));
  return (
    <Box sx={{ display: 'grid', gap: '8px' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {l.map((t, i) => <Chip key={t + i} label={t} onDelete={() => alCambiar(() => l.splice(i, 1))} sx={{ maxWidth: '100%' }} />)}
        {!l.length ? <Nota sx={{ m: 0 }}>Todavía no hay {nombre}.</Nota> : null}
      </Box>
      <Box sx={{ display: 'flex', gap: '8px' }}>
        <OutlinedInput id={id} fullWidth inputRef={campo} placeholder={'Agregar ' + nombre.replace(/s$/, '')} inputProps={{ 'aria-label': 'Agregar a ' + nombre, maxLength: 80 }}
          onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); agregar((ev.target as HTMLInputElement).value); } }} />
        <Button onClick={() => campo.current && agregar(campo.current.value)} sx={{ ...BOTON, flex: 'none' }}>＋</Button>
      </Box>
      {faltan.length ? <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }} aria-label="Sugeridas">
        {faltan.slice(0, 8).map((s) => <Chip key={s} size="small" variant="outlined" label={'＋ ' + s} onClick={() => agregar(s)} />)}
      </Box> : null}
    </Box>
  );
}

/** Frases de ejemplo: se tocan para agregarlas (se quedan abiertas para agregar varias) */
function Frases({ abierto, cerrar, cargo, que, alElegir }: { abierto: boolean; cerrar: () => void; cargo: string; que: 'vinetas' | 'perfil'; alElegir: (t: string) => void }) {
  const grupos = frasesPara(cargo) as Fin[];
  return (
    <Dialog open={abierto} onClose={cerrar} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle>💡 Frases para {que === 'perfil' ? 'el perfil' : 'las viñetas'}</DialogTitle>
      <DialogContent dividers data-t="hv-frases">
        <Nota sx={{ mt: 0 }}>Toca una para agregarla y después edítala. Donde dice «__» va un número tuyo: no se inventa.</Nota>
        {grupos.map((g, n) => (
          <Box key={g.id} sx={{ mb: '12px' }}>
            <Box sx={{ fontWeight: 700, fontSize: TAMANO.media, my: '6px' }}>{g.nombre}{n === 0 && g.claves.test(cargo) ? ' · para tu cargo' : ''}</Box>
            {(g[que] as string[]).map((t) => (
              <ButtonBase key={t} data-t="hv-frase" onClick={() => { alElegir(t); toast('＋ Agregada'); }}
                sx={{ display: 'block', width: '100%', textAlign: 'left', p: '10px', mb: '4px', borderRadius: ESQUINA.campo, border: '1px solid', borderColor: 'divider', fontSize: TAMANO.media, minHeight: 44 }}>
                ＋ {t}
              </ButtonBase>
            ))}
          </Box>
        ))}
      </DialogContent>
      <DialogActions><Button onClick={cerrar} sx={BOTON}>Listo</Button></DialogActions>
    </Dialog>
  );
}

// ---------- Foto: recortar cuadrada antes de guardar ----------
function Recorte({ src, cerrar, alGuardar }: { src: string | null; cerrar: () => void; alGuardar: (foto: string) => void }) {
  const [im, ponerIm] = useState<HTMLImageElement | null>(null), [z, ponerZ] = useState(1), [x, ponerX] = useState(50), [y, ponerY] = useState(25);
  useEffect(() => { ponerIm(null); ponerZ(1); ponerX(50); ponerY(25); if (src) cargarImagen(src).then(ponerIm).catch((err: Error) => { toast(err.message); cerrar(); }); }, [src]);
  const vista = im ? fotoCuadrada(im, { zoom: z, x: x / 100, y: y / 100, lado: 240, calidad: 0.8 }) : '';
  return (
    <Dialog open={!!src} onClose={cerrar} fullWidth maxWidth="xs">
      <DialogTitle>📷 Recortar la foto</DialogTitle>
      <DialogContent data-t="hv-recorte">
        <Box sx={{ width: 180, height: 180, mx: 'auto', my: '8px', borderRadius: '50%', overflow: 'hidden', border: '3px solid', borderColor: 'primary.main', bgcolor: tokens.surface2 }}>
          {vista ? <Box component="img" src={vista} alt="Cómo queda la foto" sx={{ width: '100%', height: '100%', display: 'block' }} /> : null}
        </Box>
        <Box sx={{ display: 'grid', gap: '2px', px: '6px' }}>
          <Box component="label" sx={{ fontSize: TAMANO.nota }}>🔍 Acercar</Box>
          <Slider value={z} min={1} max={3} step={0.05} onChange={(_, v) => ponerZ(v as number)} aria-label="Acercar" />
          <Box component="label" sx={{ fontSize: TAMANO.nota }}>↔️ Izquierda o derecha</Box>
          <Slider value={x} min={0} max={100} onChange={(_, v) => ponerX(v as number)} aria-label="Mover a la izquierda o a la derecha" />
          <Box component="label" sx={{ fontSize: TAMANO.nota }}>↕️ Arriba o abajo</Box>
          <Slider value={y} min={0} max={100} onChange={(_, v) => ponerY(v as number)} aria-label="Mover arriba o abajo" />
        </Box>
        <Nota>Se guarda cuadrada de 400 px (pesa poco). La hoja la muestra en un círculo.</Nota>
      </DialogContent>
      <DialogActions>
        <Button color="secondary" onClick={cerrar} sx={BOTON}>Cancelar</Button>
        <Button data-t="hv-usar-foto" disabled={!im} onClick={() => { if (im) { alGuardar(fotoCuadrada(im, { zoom: z, x: x / 100, y: y / 100 })); cerrar(); } }} sx={BOTON}>Usar esta</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Nivel de 0 a 100 (barras del diseño) */
function Nivel({ valor, nombre, alCambiar }: { valor: number; nombre: string; alCambiar: (n: number) => void }) {
  const [v, ponerV] = useState(valor);
  useEffect(() => ponerV(valor), [valor]);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', px: '6px' }}>
      <Slider value={v} min={0} max={100} step={5} onChange={(_, n) => ponerV(n as number)} onChangeCommitted={(_, n) => alCambiar(n as number)} aria-label={nombre} />
      <Box component="span" sx={{ width: 44, textAlign: 'right', fontSize: TAMANO.nota, flex: 'none' }}>{v} %</Box>
    </Box>
  );
}

// ---------- La hoja en A4 a escala (se puede escribir encima) ----------
const ANCHO_PX = 210 * 96 / 25.4, ALTO_PX = 297 * 96 / 25.4;
// Portales puede pasar a otra hoja: la vista la muestra entera, con la raya donde empieza cada página
const paginasDe = (formato: Formato, alto?: number) => (formato === 'portales' && alto ? Math.max(1, Math.ceil((alto - 10 - 0.5) / 277)) : 1);
function VistaPrevia({ h, formato, alMedir, editar, nombre = 'hv-vista' }: { h: Fin; formato: Formato; alMedir?: (m: Medida) => void; editar?: Editar; nombre?: string }) {
  const caja = useRef<HTMLDivElement>(null), marco = useRef<HTMLIFrameElement>(null), [ancho, ponerAncho] = useState(0), [paginas, ponerPaginas] = useState(1);
  const v = usarVivo(), hv = conVivo(h, v);
  useEffect(() => {
    const c = caja.current;
    if (!c) return;
    const ro = new ResizeObserver(() => ponerAncho(c.clientWidth));
    ro.observe(c); ponerAncho(c.clientWidth);
    return () => ro.disconnect();
  }, []);
  // Las funciones de escribir encima cambian en cada pintada: el iframe usa siempre las últimas
  const funciones = useRef(editar);
  funciones.current = editar;
  const huella = JSON.stringify(hv) + formato;
  useEffect(() => {
    let sigue = true;
    const t = setTimeout(() => {
      if (!marco.current) return;
      const ed = funciones.current ? { alEditar: (r: string, x: string) => funciones.current && funciones.current.alEditar(r, x), alAbrir: (p: string) => funciones.current && funciones.current.alAbrir(p) } : null;
      (pintarYMedir as Fin)(marco.current, hv, formato, ed).then((m: Medida) => { if (!sigue) return; ponerPaginas(paginasDe(formato, m.alto)); if (alMedir) alMedir(m); }).catch(() => {});
    }, 150);
    return () => { sigue = false; clearTimeout(t); };
  }, [huella]);
  const escala = ancho ? ancho / ANCHO_PX : 0.5;
  return (
    <Box ref={caja} sx={{ width: '100%', height: ALTO_PX * paginas * escala, position: 'relative', overflow: 'hidden', borderRadius: ESQUINA.mini, boxShadow: '0 2px 14px rgba(0,0,0,.35)', bgcolor: '#fff' }}>
      <Box component="iframe" ref={marco} data-t={nombre} title={'Hoja de vida (' + (formato === 'portales' ? 'portales' : 'diseño') + ')' + (editar ? ': toca un texto para cambiarlo' : '')} tabIndex={editar ? 0 : -1}
        sx={{ position: 'absolute', top: 0, left: 0, width: ANCHO_PX + 'px', height: ALTO_PX * paginas + 'px', border: 0, transform: `scale(${escala})`, transformOrigin: '0 0', pointerEvents: editar ? 'auto' : 'none', bgcolor: '#fff' }} />
      {Array.from({ length: paginas - 1 }, (_, i) => (
        <Box key={i} aria-hidden="true" sx={{ position: 'absolute', left: 0, right: 0, top: ALTO_PX * (i + 1) * escala, borderTop: '2px dashed', borderColor: tokens.rojo, pointerEvents: 'none' }}>
          <Box component="span" sx={{ position: 'absolute', right: 6, top: 2, fontSize: TAMANO.mini, fontWeight: 700, color: '#fff', bgcolor: tokens.rojo, borderRadius: ESQUINA.mini, px: '6px' }}>Página {i + 2}</Box>
        </Box>
      ))}
    </Box>
  );
}

// ---------- El formulario por partes ----------
function Editor({ h }: { h: Fin }) {
  const id = h.id, c = (f: (h: Fin) => void) => cambiar(id, f), al = (f: () => void) => c(() => f());
  // Un campo ligado a su ruta: se guarda al salir y, mientras se escribe, la hoja ya lo muestra. La llave cambia con el
  // valor guardado: si se cambió escribiendo sobre la hoja, el campo se pone al día
  const valor = (ruta: string) => leerRuta(h, ruta) ?? '';
  const llave = (ruta: string) => ruta + '|' + valor(ruta);
  const campo = (ruta: string) => ({ defaultValue: valor(ruta), 'data-ruta': ruta, onBlur: (ev: { target: { value: string } }) => guardarRuta(id, ruta, ev.target.value) });
  const [frases, ponerFrases] = useState<null | { que: 'vinetas' | 'perfil'; cargo: string; poner: (t: string) => void }>(null);
  const [recorte, ponerRecorte] = useState<string | null>(null), archivoFoto = useRef<HTMLInputElement>(null);
  const col = colores(h.colores) as Fin, hab = habilidadesPortales(normalizar(h)) as [string, string][];
  const auto = (k: string) => (hab.find(([n]) => n.toLowerCase() === k) || [])[1] || '';
  const sugeridas = [...new Set((frasesPara(h.titulo + ' ' + h.experiencia.flatMap((x: Fin) => x.cargos.map((k: Fin) => k.cargo)).join(' ')) as Fin[]).slice(0, 2).flatMap((g) => g.fortalezas))] as string[];
  const elegirFoto = async (f: File | undefined) => {
    if (!f) return;
    if (!/^image\//.test(f.type)) { toast('Elige una imagen (JPG o PNG)'); return; }
    try { ponerRecorte(await leerArchivo(f)); } catch (err: Fin) { toast(err.message); }
  };
  return (
    <Box onInput={(ev) => { const t = ev.target as HTMLInputElement, r = t && t.dataset ? t.dataset.ruta : ''; if (r) ponerVivo(r, t.value); }}>
      <TarjetaPlegable vista={VISTA} clave={PARTES.datos} titulo={PARTES.datos}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Box sx={{ width: 72, height: 72, flex: 'none', borderRadius: '50%', overflow: 'hidden', bgcolor: tokens.surface2, display: 'grid', placeItems: 'center', border: '2px solid', borderColor: 'divider' }}>
              {h.foto ? <Box component="img" src={h.foto} alt="Foto" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span aria-hidden="true">📷</span>}
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <Button data-t="hv-foto" onClick={() => archivoFoto.current && archivoFoto.current.click()} sx={BOTON}>{h.foto ? 'Cambiar foto' : '＋ Foto'}</Button>
              {h.foto ? <Button color="secondary" onClick={() => c((x) => { x.foto = ''; })} sx={BOTON}>Quitar</Button> : null}
            </Box>
            <input ref={archivoFoto} type="file" accept="image/*" hidden data-t="hv-foto-archivo" onChange={(ev) => { const f = (ev.target.files || [])[0]; ev.target.value = ''; elegirFoto(f); }} />
          </Box>
          <Nota sx={{ m: 0 }}>La foto solo sale en el diseño. En la versión para portales no va (los portales no la leen).</Nota>
          <Box sx={DOS}>
            <Campo key={llave('datos.nombre')} id="hv-nombre" etiqueta="Nombre (primera línea)" placeholder="Ana María" {...campo('datos.nombre')} />
            <Campo key={llave('datos.apellidos')} id="hv-apellidos" etiqueta="Apellidos (segunda línea)" placeholder="Pérez Gómez" {...campo('datos.apellidos')} />
          </Box>
          <Box sx={DOS}>
            <Campo key={llave('datos.telefono')} id="hv-telefono" etiqueta="Celular" inputMode="tel" {...campo('datos.telefono')} />
            <Campo key={llave('datos.ciudad')} id="hv-ciudad" etiqueta="Ciudad" placeholder="Medellín, Antioquia" {...campo('datos.ciudad')} />
          </Box>
          <Campo key={llave('datos.correo')} id="hv-correo" etiqueta="Correo" type="email" {...campo('datos.correo')} />
          <Campo key={llave('datos.enlace')} id="hv-enlace" etiqueta="Enlace (opcional: LinkedIn, portafolio)" {...campo('datos.enlace')} />
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.titulo} titulo={PARTES.titulo} cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Campo key={llave('titulo')} id="hv-titulo" etiqueta="Título (sale debajo del nombre)" placeholder="Auxiliar administrativa · Gestión inmobiliaria" {...campo('titulo')} />
          <Campo key={llave('tituloPortales')} id="hv-titulo-portales" etiqueta="Para portales (opcional, más largo)" placeholder="Si lo dejas vacío, va el mismo" {...campo('tituloPortales')} />
          <Nota sx={{ m: 0 }}>En los portales sirve poner las palabras que buscan las empresas (por ejemplo: Supervisión, Atención al cliente).</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.perfil} titulo={PARTES.perfil} cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <CampoLargo key={llave('perfil')} id="hv-perfil" etiqueta="Perfil (diseño)" filas={5} placeholder="Quién eres, cuánta experiencia tienes y en qué eres buena, en 3 a 5 líneas." {...campo('perfil')} />
          <Button color="secondary" data-t="hv-frases-perfil" onClick={() => ponerFrases({ que: 'perfil', cargo: h.titulo, poner: (t) => c((x) => { x.perfil = (x.perfil ? x.perfil + ' ' : '') + t; }) })} sx={BOTON}>💡 Frases de ejemplo</Button>
          <CampoLargo key={llave('perfilPortales')} id="hv-perfil-portales" etiqueta="Perfil para portales (opcional)" filas={4} placeholder="Si lo dejas vacío, va el mismo" {...campo('perfilPortales')} />
          {faltaLlenar(h.perfil) || faltaLlenar(h.perfilPortales) ? <Alert severity="warning">Hay un «__» por llenar en el perfil.</Alert> : null}
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.experiencia} titulo={PARTES.experiencia} cerradaAlInicio lado={<Detalle>{h.experiencia.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '12px' }}>
          {h.experiencia.map((x: Fin, i: number) => {
            const e0 = 'experiencia.' + x.id;
            return (
              <Box key={x.id} data-t="hv-empresa" sx={CAJA}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Box sx={{ flex: 1, fontWeight: 700, minWidth: 0 }}>🏢 {x.empresa || 'Empresa ' + (i + 1)}</Box>
                  <Mover l={h.experiencia} i={i} alCambiar={al} nombre="empresa" quitar={() => { if (confirm('¿Quitar «' + (x.empresa || 'esta empresa') + '» con sus cargos?')) c((hh) => hh.experiencia.splice(i, 1)); }} />
                </Box>
                <Campo key={llave(e0 + '.empresa')} etiqueta="Empresa" {...campo(e0 + '.empresa')} />
                <Box sx={DOS}>
                  <Campo key={llave(e0 + '.ciudad')} etiqueta="Ciudad" {...campo(e0 + '.ciudad')} />
                  <Campo key={llave(e0 + '.nota')} etiqueta="Nota (opcional)" placeholder="Ascenso a supervisora" {...campo(e0 + '.nota')} />
                </Box>
                {x.cargos.map((k: Fin, j: number) => {
                  const k0 = e0 + '.cargos.' + k.id;
                  return (
                    <Box key={k.id} data-t="hv-cargo" sx={{ display: 'grid', gap: '8px', p: '10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface, border: '1px solid', borderColor: 'divider' }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}><Campo key={llave(k0 + '.cargo')} etiqueta={x.cargos.length > 1 ? 'Cargo ' + (j + 1) + (j === 0 ? ' (el más reciente)' : '') : 'Cargo'} {...campo(k0 + '.cargo')} /></Box>
                        {x.cargos.length > 1 ? <Mover l={x.cargos} i={j} alCambiar={al} nombre="cargo" quitar={() => { if (confirm('¿Quitar el cargo «' + (k.cargo || 'sin nombre') + '»?')) c(() => x.cargos.splice(j, 1)); }} /> : null}
                      </Box>
                      <Box sx={DOS}>
                        <MesAno id={'hv-desde-' + k.id} etiqueta="Desde" valor={k.desde} alCambiar={(v) => c(() => { k.desde = v; })} />
                        <MesAno id={'hv-hasta-' + k.id} etiqueta="Hasta" valor={k.hasta} actual alCambiar={(v) => c(() => { k.hasta = v; })} />
                      </Box>
                      {x.cargos.length > 1 ? <FormControlLabel control={<Checkbox checked={!!k.duracion} onChange={(ev) => c(() => { k.duracion = ev.target.checked; })} />} label="Mostrar cuánto duró (diseño)" /> : null}
                      <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary' }}>Viñetas (lo que hacías y lograste)</Box>
                      {k.vinetas.map((v: Fin, n: number) => {
                        const r = k0 + '.vinetas.' + v.id + '.t';
                        return (
                          <Box key={v.id} data-t="hv-vineta" sx={{ display: 'grid', gap: '4px' }}>
                            <OutlinedInput key={llave(r)} fullWidth multiline minRows={1} defaultValue={v.t} inputProps={{ 'aria-label': 'Viñeta ' + (n + 1), maxLength: 400, 'data-ruta': r }}
                              onBlur={(ev) => guardarRuta(id, r, ev.target.value)} sx={faltaLlenar(v.t) ? { '& fieldset': { borderColor: tokens.amarillo } } : undefined} />
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <NativeSelect value={v.en} onChange={(ev) => c(() => { v.en = ev.target.value; })} input={<OutlinedInput size="small" />} inputProps={{ 'aria-label': 'Dónde sale la viñeta ' + (n + 1) }} sx={{ fontSize: TAMANO.nota }}>
                                {DONDE.map(([d, t]) => <option key={d} value={d}>{t}</option>)}
                              </NativeSelect>
                              {faltaLlenar(v.t) ? <Box component="span" sx={{ fontSize: TAMANO.chica, color: tokens.amarillo }}>falta llenar «__»</Box> : null}
                              <Box sx={{ flex: 1 }} />
                              <Mover l={k.vinetas} i={n} alCambiar={al} nombre="viñeta" />
                            </Box>
                          </Box>
                        );
                      })}
                      <Box sx={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <Button color="secondary" data-t="hv-vineta-mas" onClick={() => c(() => k.vinetas.push({ id: nuevoId(), t: '', en: 'ambas' }))} sx={BOTON}>＋ Viñeta</Button>
                        <Button color="secondary" data-t="hv-frases-cargo" onClick={() => ponerFrases({ que: 'vinetas', cargo: k.cargo || x.empresa, poner: (t) => c(() => k.vinetas.push({ id: nuevoId(), t, en: 'ambas' })) })} sx={BOTON}>💡 Frases</Button>
                      </Box>
                    </Box>
                  );
                })}
                <Button color="secondary" data-t="hv-ascenso" onClick={() => c(() => x.cargos.unshift({ id: nuevoId(), cargo: '', desde: '', hasta: '', duracion: false, vinetas: [] }))} sx={BOTON}>＋ Otro cargo aquí (ascenso)</Button>
              </Box>
            );
          })}
          <Button data-t="hv-empresa-mas" onClick={() => c((hh) => hh.experiencia.unshift({ id: nuevoId(), empresa: '', ciudad: '', nota: '', cargos: [{ id: nuevoId(), cargo: '', desde: '', hasta: '', duracion: false, vinetas: [] }] }))} sx={BOTON}>＋ Empresa (arriba, la más reciente)</Button>
          <Nota sx={{ m: 0 }}>Si en una empresa tuviste varios cargos, agrégalos en la misma: el diseño muestra el ascenso y los portales cada cargo aparte. «Solo diseño» o «Solo portales» sirve para tener una viñeta corta en el diseño y otra más completa para portales.</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.formacion} titulo={PARTES.formacion} cerradaAlInicio lado={<Detalle>{h.formacion.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.formacion.map((x: Fin, i: number) => {
            const f0 = 'formacion.' + x.id;
            return (
              <Box key={x.id} sx={CAJA}>
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}><Campo key={llave(f0 + '.titulo')} etiqueta="Título" placeholder="Técnico en Informática" {...campo(f0 + '.titulo')} /></Box>
                  <Mover l={h.formacion} i={i} alCambiar={al} nombre="estudio" />
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                  <Campo key={llave(f0 + '.lugar')} etiqueta="Dónde" {...campo(f0 + '.lugar')} />
                  <Campo key={llave(f0 + '.fecha')} etiqueta="Año" placeholder="2022 · En curso" {...campo(f0 + '.fecha')} />
                </Box>
              </Box>
            );
          })}
          <Button data-t="hv-formacion-mas" onClick={() => c((hh) => hh.formacion.push({ id: nuevoId(), titulo: '', lugar: '', fecha: '' }))} sx={BOTON}>＋ Estudio</Button>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.herramientas} titulo={PARTES.herramientas} cerradaAlInicio lado={<Detalle>{h.herramientas.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.herramientas.map((x: Fin, i: number) => (
            <Box key={x.id} sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}><Campo key={llave('herramientas.' + x.id + '.nombre')} etiqueta="Herramienta" placeholder="Excel (tablas, filtros, fórmulas)" {...campo('herramientas.' + x.id + '.nombre')} /></Box>
                <Mover l={h.herramientas} i={i} alCambiar={al} nombre="herramienta" />
              </Box>
              <Nivel valor={x.nivel} nombre={'Nivel de ' + (x.nombre || 'la herramienta')} alCambiar={(n) => c(() => { x.nivel = n; })} />
            </Box>
          ))}
          <Button data-t="hv-herramienta-mas" onClick={() => c((hh) => hh.herramientas.push({ id: nuevoId(), nombre: '', nivel: 70 }))} sx={BOTON}>＋ Herramienta</Button>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.competencias} titulo={PARTES.competencias} cerradaAlInicio lado={<Detalle>{h.competencias.length}</Detalle>}>
        <Fichas id="hv-competencia" l={h.competencias} alCambiar={al} nombre="competencias" sugeridas={['Comunicación asertiva', 'Trabajo en equipo', 'Resolución de problemas', 'Orientación al cliente', 'Responsabilidad', 'Organización']} />
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.idiomas} titulo={PARTES.idiomas} cerradaAlInicio lado={<Detalle>{h.idiomas.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.idiomas.map((x: Fin, i: number) => (
            <Box key={x.id} sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                <Box sx={{ flex: 1, minWidth: 0, ...DOS }}>
                  <Campo key={llave('idiomas.' + x.id + '.nombre')} etiqueta="Idioma" placeholder="Inglés" {...campo('idiomas.' + x.id + '.nombre')} />
                  <Campo key={llave('idiomas.' + x.id + '.nivel')} etiqueta="Nivel" placeholder="Básico (en formación)" {...campo('idiomas.' + x.id + '.nivel')} />
                </Box>
                <Mover l={h.idiomas} i={i} alCambiar={al} nombre="idioma" />
              </Box>
              <Nivel valor={x.pct} nombre={'Nivel de ' + (x.nombre || 'el idioma')} alCambiar={(n) => c(() => { x.pct = n; })} />
            </Box>
          ))}
          <Button data-t="hv-idioma-mas" onClick={() => c((hh) => hh.idiomas.push({ id: nuevoId(), nombre: '', nivel: '', pct: 50 }))} sx={BOTON}>＋ Idioma</Button>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.fortalezas} titulo="⭐ Fortalezas para el cargo" cerradaAlInicio lado={<Detalle>{h.fortalezas.length}</Detalle>}>
        <Fichas id="hv-fortaleza" l={h.fortalezas} alCambiar={al} nombre="fortalezas" sugeridas={sugeridas} />
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.referencias} titulo={PARTES.referencias} cerradaAlInicio lado={<Detalle>{h.referencias.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.referencias.map((x: Fin, i: number) => {
            const r0 = 'referencias.' + x.id;
            return (
              <Box key={x.id} data-t="hv-referencia" sx={CAJA}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Opciones nombre="Tipo de referencia" chica opciones={[['laboral', '💼 Laboral'], ['personal', '🙂 Personal']]} activa={x.tipo} alElegir={(t) => c(() => { x.tipo = t; })} sx={{ flex: 1, p: 0 }} />
                  <Mover l={h.referencias} i={i} alCambiar={al} nombre="referencia" />
                </Box>
                <Campo key={llave(r0 + '.nombre')} etiqueta="Nombre" {...campo(r0 + '.nombre')} />
                <Box sx={DOS}>
                  <Campo key={llave(r0 + '.detalle')} etiqueta="Cargo · empresa" placeholder="Jefe de Operaciones · Empresa" {...campo(r0 + '.detalle')} />
                  <Campo key={llave(r0 + '.telefono')} etiqueta="Celular" inputMode="tel" {...campo(r0 + '.telefono')} />
                </Box>
              </Box>
            );
          })}
          <Button data-t="hv-referencia-mas" onClick={() => c((hh) => hh.referencias.push({ id: nuevoId(), tipo: 'laboral', nombre: '', detalle: '', telefono: '' }))} sx={BOTON}>＋ Referencia</Button>
          <Nota sx={{ m: 0 }}>Las laborales salen primero. Pídele permiso a cada persona antes de ponerla.</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.portales} titulo={PARTES.portales} cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Nota sx={{ m: 0 }}>La versión para portales junta tus listas en renglones de texto. Si lo dejas vacío sale solo; si quieres otras palabras, escríbelas aquí (o encima de la hoja, en Portales).</Nota>
          {[['herramientas', 'Herramientas'], ['administrativas', 'Administrativas (de tus fortalezas)'], ['personales', 'Personales (de tus competencias)'], ['idiomas', 'Idiomas']].map(([k, t]) => (
            <CampoLargo key={llave('portales.' + k)} etiqueta={t} filas={2} placeholder={h.portales[k] ? '' : auto(k) || 'Vacío: no sale'} {...campo('portales.' + k)} />
          ))}
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.colores} titulo={PARTES.colores} cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Box role="group" aria-label="Combinaciones listas" sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {(COMBINACIONES as Fin[]).map((k) => {
              const activa = h.colores.principal === k.principal && h.colores.acento === k.acento;
              return (
                <ButtonBase key={k.id} data-t="hv-combinacion" aria-pressed={activa} aria-label={k.nombre} title={k.nombre} onClick={() => c((x) => { x.colores = { principal: k.principal, acento: k.acento }; })}
                  sx={{ display: 'flex', alignItems: 'center', gap: '6px', p: '6px 10px', minHeight: 44, borderRadius: ESQUINA.pildora, border: '2px solid', borderColor: activa ? 'primary.main' : 'divider' }}>
                  <Box component="span" sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: k.principal }} />
                  <Box component="span" sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: k.acento, ml: '-10px', border: '2px solid', borderColor: tokens.surface }} />
                  <Box component="span" sx={{ fontSize: TAMANO.nota }}>{k.nombre}</Box>
                </ButtonBase>
              );
            })}
          </Box>
          <Box sx={DOS}>
            {[['principal', 'Principal (columna)'], ['acento', 'Acento']].map(([k, t]) => (
              <Box key={k} component="label" sx={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: 44, fontSize: TAMANO.media }}>
                <Box component="input" type="color" value={h.colores[k]} data-t={'hv-color-' + k} onChange={(ev: Fin) => { const v = ev.target.value; c((x) => { x.colores = { ...x.colores, [k]: v }; }); }}
                  sx={{ width: 44, height: 44, p: 0, border: 0, bgcolor: 'transparent', cursor: 'pointer' }} />
                {t}
              </Box>
            ))}
          </Box>
          {col.avisos.map((a: string) => <Alert key={a} severity="info">{a}</Alert>)}
          <Nota sx={{ m: 0 }}>Si eliges un color con el que el texto no se leería, la hoja lo oscurece sola.</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave={PARTES.letra} titulo={PARTES.letra} cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '6px' }}>
          {FORMATOS.map(([f, t]) => (
            <Box key={f}>
              <Box component="b" sx={{ fontSize: TAMANO.nota }}>{t}</Box>
              <Opciones nombre={'Tamaño de letra: ' + t} chica envolver opciones={(TAMANOS_LETRA as [number, string][]).map(([k, n]) => [String(k), n] as [string, string])}
                activa={String((h.letra && h.letra[f]) || 1)} alElegir={(k) => c((x) => { x.letra = { diseno: 1, portales: 1, ...(x.letra || {}), [f]: Number(k) }; })} datos={(k) => ({ 'data-t': 'hv-letra', 'data-f': f, 'data-k': k })} sx={{ pb: 0 }} />
            </Box>
          ))}
          <Nota sx={{ m: 0 }}>Solo crece la letra. Si después no cabe, la hoja te avisa: acorta algún texto.</Nota>
        </Box>
      </TarjetaPlegable>

      <Frases abierto={!!frases} cerrar={() => ponerFrases(null)} cargo={frases ? frases.cargo : ''} que={frases ? frases.que : 'vinetas'} alElegir={(t) => frases && frases.poner(t)} />
      <Recorte src={recorte} cerrar={() => ponerRecorte(null)} alGuardar={(f) => c((x) => { x.foto = f; })} />
    </Box>
  );
}

/** Abre una parte del formulario (la tarjeta, la deja a la vista y pone el cursor en su primer campo) */
function abrirTarjeta(parte: string) {
  const clave = PARTES[parte];
  if (!clave) return;
  const tarjeta = [...document.querySelectorAll<HTMLElement>('#vista [data-t=hv-panel] [data-t=tarjeta]')].find((t) => (t.getAttribute('data-plegable') || '').includes(clave));
  if (!tarjeta) return;
  if (tarjeta.dataset.estado === 'cerrada') { const b = tarjeta.querySelector<HTMLElement>('[data-t=plegar]'); if (b) b.click(); }
  setTimeout(() => {
    tarjeta.scrollIntoView({ block: 'start', behavior: 'smooth' });
    const c = tarjeta.querySelector<HTMLElement>('input:not([type=file]):not([type=color]),textarea');
    if (c) c.focus({ preventScroll: true });
  }, 220);
}

// ---------- Una hoja abierta ----------
function Hoja({ h, volver }: { h: Fin; volver: () => void }) {
  const pc = useMediaQuery('(min-width:900px)');
  const [formato, ponerFormato] = useState<Formato>(recuerdo.formato), [modo, ponerModo] = useState(recuerdo.modo), [panel, ponerPanel] = useState(recuerdo.panel);
  const [grande, ponerGrande] = useState(false), [zoom, ponerZoom] = useState(recuerdo.zoom);
  const [medida, ponerMedida] = useState<Medida | null>(null), [bajando, ponerBajando] = useState(false), [menu, ponerMenu] = useState<HTMLElement | null>(null);
  useEffect(() => () => quitarVivo(), [h.id]);
  // Al cambiar de formato la medida de antes ya no sirve (tocar el mismo no vuelve a medir: no se borra)
  const elegirFormato = (f: Formato) => { if (f === formato) return; recuerdo.formato = f; ponerFormato(f); ponerMedida(null); };
  const elegirModo = (m: 'editar' | 'ver') => { recuerdo.modo = m; ponerModo(m); };
  const elegirPanel = (v: boolean) => { recuerdo.panel = v; ponerPanel(v); };
  const elegirZoom = (z: 'ancho' | 'real') => { recuerdo.zoom = z; ponerZoom(z); };
  const faltan = porLlenar(h) as string[], col = colores(h.colores) as Fin;
  // Tocar una fecha, una barra o un título en la hoja: se abre su parte del formulario
  const abrirParte = (parte: string) => {
    ponerGrande(false);
    if (pc) elegirPanel(true); else elegirModo('editar');
    setTimeout(() => abrirTarjeta(parte), 80);
  };
  const editar: Editar = { alEditar: (ruta, texto) => guardarRuta(h.id, ruta, texto), alAbrir: abrirParte };
  const descargar = async () => {
    ponerBajando(true);
    try {
      const m = (await medir(h, formato)) as Medida;
      ponerMedida(m);
      const graves = m.avisos.filter((a) => a.grave).map((a) => a.texto);
      if (graves.length && !confirm(graves.join('\n') + '\n\n¿Descargar igual?')) return;
      if (faltan.length && !confirm('Quedan espacios «__» por llenar en: ' + faltan.join(', ') + '.\n\n¿Descargar igual?')) return;
      toast('🖨️ En «Destino» elige «Guardar como PDF»');
      await imprimir(h, formato);
    } catch (err: Fin) { toast('No se pudo preparar el PDF: ' + (err && err.message ? err.message : err)); }
    finally { ponerBajando(false); }
  };
  const avisos = (
    <Box data-t="hv-avisos" sx={{ display: 'grid', gap: '4px', mb: '8px' }}>
      {medida ? (medida.avisos.length ? medida.avisos.map((a) => <Alert key={a.texto} data-t="hv-aviso" data-grave={a.grave ? '1' : '0'} severity={a.grave ? 'error' : 'warning'} sx={{ py: 0 }}>{a.texto}</Alert>)
        : <Alert data-t="hv-cabe" severity="success" sx={{ py: 0 }}>Cabe en una página.</Alert>) : <Nota sx={{ m: 0 }}>Midiendo…</Nota>}
      {faltan.length ? <Alert severity="warning" sx={{ py: 0 }}>Falta llenar «__» en: {faltan.join(', ')}.</Alert> : null}
      {formato === 'diseno' && col.avisos.length ? <Alert severity="info" sx={{ py: 0 }}>{col.avisos.join(' ')}</Alert> : null}
    </Box>
  );
  const pista = <Nota sx={{ mt: 0, mb: '6px', fontSize: TAMANO.chica }}>✍️ Toca un texto de la hoja para cambiarlo ahí mismo (Enter guarda, Esc deshace). Fechas, barras y títulos abren el formulario.</Nota>;
  const exportar = () => {
    const nombre = ('Hoja de vida - ' + h.nombre).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.json';
    bajarArchivo(nombre, JSON.stringify(paraExportar(h), null, 2));
    toast('💾 Respaldo descargado: ' + nombre);
  };
  const formatos = <Opciones nombre="Formato" opciones={FORMATOS} activa={formato} alElegir={elegirFormato} datos={(f) => ({ 'data-t': 'hv-formato', 'data-f': f })} sx={{ p: 0, flex: 'none' }} />;
  // En el celular, «Grande» y «PDF» se reparten la fila; en el computador va todo en una sola fila
  const ancho = pc ? 'none' : '1 1 0';
  const pdf = <Button data-t="hv-pdf" aria-label="Descargar PDF" title="Descargar PDF" disabled={bajando} onClick={descargar} sx={{ ...BOTON, flex: ancho }}>{bajando ? 'Preparando…' : '⬇️ PDF'}</Button>;
  return (
    <Box data-t="hv-hoja" data-id={h.id}>
      {/* Una sola barra: volver, nombre, formato y lo que se hace con la hoja */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', mb: '8px' }}>
        <Button color="secondary" data-t="hv-volver" onClick={volver} sx={{ ...BOTON, flex: 'none' }}>← Todas</Button>
        <Box sx={{ flex: pc ? '1 1 100px' : '1 1 0', minWidth: 0, fontWeight: 700, fontSize: TAMANO.destacado, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>📄 {h.nombre}</Box>
        {/* En el celular el ⋯ va junto al nombre; en el computador, al final */}
        <IconButton aria-label="Más opciones de esta hoja" data-t="hv-mas" onClick={(ev) => ponerMenu(ev.currentTarget)} sx={{ width: 44, height: 44, order: pc ? 9 : 0 }}>⋯</IconButton>
        <Box sx={{ flex: pc ? 'none' : '1 1 100%' }}>{formatos}</Box>
        {pc ? <Button color="secondary" data-t="hv-panel-boton" aria-pressed={panel} aria-label={panel ? 'Esconder el panel' : 'Mostrar el panel'} title={panel ? 'Esconder el panel (la hoja se ve más grande)' : 'Mostrar el panel'} onClick={() => elegirPanel(!panel)} sx={{ ...BOTON, flex: 'none' }}>{panel ? '⇤ Panel' : '✏️ Panel'}</Button> : null}
        <Button color="secondary" data-t="hv-grande" aria-label="Ver en grande" title="Ver en grande antes de descargar" onClick={() => ponerGrande(true)} sx={{ ...BOTON, flex: ancho }}>👁️ Grande</Button>
        {pdf}
        <Menu anchorEl={menu} open={!!menu} onClose={() => ponerMenu(null)}>
          <MenuItem data-t="hv-renombrar" onClick={() => { ponerMenu(null); const n = prompt('Nombre de esta versión (solo lo ves tú):', h.nombre); if (n && n.trim()) cambiar(h.id, (x) => { x.nombre = n.trim().slice(0, 80); }); }}>✏️ Cambiar el nombre</MenuItem>
          <MenuItem data-t="hv-duplicar" onClick={() => { ponerMenu(null); const c = duplicar(h); hojas()[c.id] = c; guardar(); recuerdo.abierta = c.id; toast('📄 Copia lista: «' + c.nombre + '»'); }}>📄 Duplicar</MenuItem>
          <MenuItem data-t="hv-exportar" onClick={() => { ponerMenu(null); exportar(); }}>💾 Exportar (.json)</MenuItem>
          <MenuItem data-t="hv-borrar" onClick={() => { ponerMenu(null); borrarHoja(h, volver); }} sx={{ color: tokens.rojo }}>🗑 Borrar</MenuItem>
        </Menu>
      </Box>
      {pc ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: panel ? 'minmax(280px, 320px) minmax(0, 1fr)' : 'minmax(0, 1fr)', gap: '14px', alignItems: 'start' }}>
          {panel ? (
            <Box data-t="hv-panel" sx={{ position: 'sticky', top: 8, maxHeight: 'calc(100vh - 16px)', overflowY: 'auto', overscrollBehavior: 'contain', pr: '4px' }}>
              <Editor key={h.id} h={h} />
            </Box>
          ) : null}
          <Box sx={{ width: '100%', maxWidth: panel ? 'none' : 940, mx: 'auto', minWidth: 0 }}>
            {avisos}{pista}
            <VistaPrevia h={h} formato={formato} alMedir={ponerMedida} editar={editar} />
          </Box>
        </Box>
      ) : (
        <>
          <Opciones nombre="Hoja o formulario" opciones={[['ver', '📄 Hoja'], ['editar', '✏️ Formulario']]} activa={modo} alElegir={(m) => elegirModo(m as 'editar' | 'ver')} datos={(m) => ({ 'data-t': 'hv-modo', 'data-m': m })} />
          {avisos}
          {modo === 'ver' ? <>{pista}<VistaPrevia h={h} formato={formato} alMedir={ponerMedida} editar={editar} /></>
            : <><Box sx={{ position: 'absolute', left: -10000, width: 320, visibility: 'hidden' }} aria-hidden="true"><VistaPrevia h={h} formato={formato} alMedir={ponerMedida} nombre="hv-medir" /></Box>
              <Box data-t="hv-panel"><Editor key={h.id} h={h} /></Box></>}
        </>
      )}

      {/* 👁️ Ver en grande: la hoja como va a salir, antes de descargarla (también se puede escribir encima) */}
      <Dialog open={grande} onClose={() => ponerGrande(false)} fullScreen>
        <Box data-t="hv-grande-dialogo" sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: tokens.bg }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', p: '8px 12px', borderBottom: '1px solid', borderColor: 'divider', bgcolor: tokens.surface }}>
            <Button color="secondary" data-t="hv-grande-cerrar" onClick={() => ponerGrande(false)} sx={{ ...BOTON, flex: 'none' }}>✕ Cerrar</Button>
            {formatos}
            <Opciones nombre="Tamaño" chica opciones={[['ancho', '↔️ Al ancho'], ['real', '1:1 Tamaño real']]} activa={zoom} alElegir={(z) => elegirZoom(z as 'ancho' | 'real')} datos={(z) => ({ 'data-t': 'hv-zoom', 'data-z': z })} sx={{ p: 0, flex: 'none' }} />
            <Box sx={{ flex: 1 }} />
            {pdf}
          </Box>
          <Box sx={{ flex: 1, overflow: 'auto', p: { xs: '10px', md: '20px' } }}>
            <Box sx={{ maxWidth: 1000, mx: 'auto' }}>{avisos}{pista}</Box>
            <Box sx={{ width: zoom === 'real' ? ANCHO_PX : '100%', maxWidth: zoom === 'real' ? 'none' : 1000, mx: 'auto' }}>
              {grande ? <VistaPrevia h={h} formato={formato} alMedir={ponerMedida} editar={editar} nombre="hv-vista-grande" /> : null}
            </Box>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
}

function borrarHoja(h: Fin, despues?: () => void) {
  if (!confirm('¿Borrar la hoja de vida «' + h.nombre + '»? Si no la exportaste, se pierde (puedes deshacer justo después).')) return;
  const copia = JSON.parse(JSON.stringify(h));
  delete hojas()[h.id]; guardar();
  if (despues) despues();
  (toast as Fin)('🗑 Borrada «' + h.nombre + '»', () => { hojas()[copia.id] = copia; guardar(); });
}

// ---------- La lista ----------
export default function HojasVida({ pestana }: { pestana?: string }) {
  const est = usarEstado(), lista = hojasEnOrden(est) as Fin[];
  const [abierta, ponerAbierta] = useState<string | null>(() => { if (pestana && est.hojasVida && est.hojasVida[pestana]) recuerdo.abierta = pestana; return recuerdo.abierta; });
  const [menu, ponerMenu] = useState<{ el: HTMLElement; h: Fin } | null>(null), archivo = useRef<HTMLInputElement>(null);
  const abrir = (id: string | null) => { recuerdo.abierta = id; ponerAbierta(id); window.scrollTo(0, 0); };
  // Duplicar desde la hoja abierta deja la copia abierta
  useEffect(() => { if (recuerdo.abierta !== abierta) ponerAbierta(recuerdo.abierta); });
  const nueva = () => { const h = nuevaHoja(lista.length ? 'Hoja de vida ' + (lista.length + 1) : 'Mi hoja de vida'); hojas()[h.id] = h; guardar(); abrir(h.id); };
  const importar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const h = leerImportado(await f.text()) as Fin;
      if (h.foto) { try { h.foto = await fotoNormal(h.foto); } catch (err) { h.foto = ''; toast('La foto del archivo no se pudo abrir: la hoja entra sin foto'); } }
      hojas()[h.id] = h; guardar(); abrir(h.id);
      toast('📥 Importada «' + h.nombre + '»');
    } catch (err: Fin) { toast('❌ ' + (err && err.message ? err.message : 'No se pudo importar')); }
  };
  const h = abierta ? hojas()[abierta] : null;
  if (h) return <Hoja h={normalizarEnSitio(h)} volver={() => abrir(null)} />;
  return (
    <Box data-t="hv-lista">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', mb: '8px' }}>
        <TituloPantalla sx={{ m: 0 }}>📄 Hojas de vida</TituloPantalla>
        <Box sx={{ display: 'flex', gap: '6px' }}>
          <Button color="secondary" data-t="hv-importar" onClick={() => archivo.current && archivo.current.click()} sx={BOTON}>📥 Importar</Button>
          <Button data-t="hv-nueva" onClick={nueva} sx={BOTON}>＋ Nueva</Button>
        </Box>
        <input ref={archivo} type="file" accept=".json,application/json" hidden data-t="hv-archivo" onChange={(ev) => { const f = (ev.target.files || [])[0]; ev.target.value = ''; importar(f); }} />
      </Box>
      <Nota>Mírala en grande, escribe encima de la hoja o por partes, y descárgala en PDF en dos versiones: 🎨 diseño (con foto y colores) y 📄 portales de empleo (solo texto, para que la lean bien). 🔒 Solo la ves tú.</Nota>
      {lista.length ? (
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: '8px', gridTemplateColumns: { md: 'repeat(auto-fill, minmax(340px, 1fr))' } }}>
          {lista.map((x) => (
            <Box component="li" key={x.id} data-t="hv-fila" data-id={x.id} sx={{ display: 'flex', alignItems: 'center', gap: '6px', p: '6px 6px 6px 12px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface, border: '1px solid', borderColor: 'divider' }}>
              <ButtonBase data-t="hv-abrir" onClick={() => abrir(x.id)} sx={{ flex: 1, minWidth: 0, justifyContent: 'flex-start', textAlign: 'left', gap: '10px', minHeight: 48, borderRadius: ESQUINA.chico }}>
                <Box sx={{ width: 40, height: 40, flex: 'none', borderRadius: '50%', overflow: 'hidden', bgcolor: tokens.surface2, display: 'grid', placeItems: 'center' }}>
                  {x.foto ? <Box component="img" src={x.foto} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span aria-hidden="true">📄</span>}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.nombre}</Box>
                  <Detalle sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{[[x.datos && x.datos.nombre, x.datos && x.datos.apellidos].filter(Boolean).join(' '), x.titulo, x.cambio ? 'cambió ' + fechaCorta(x.cambio.slice(0, 10)) : ''].filter(Boolean).join(' · ')}</Detalle>
                </Box>
              </ButtonBase>
              <IconButton aria-label={'Opciones de ' + x.nombre} data-t="hv-fila-mas" onClick={(ev) => ponerMenu({ el: ev.currentTarget, h: x })} sx={{ width: 44, height: 44 }}>⋯</IconButton>
            </Box>
          ))}
        </Box>
      ) : (
        <Vacio icono="📄" accion={<Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}><Button onClick={nueva} sx={BOTON}>＋ Crear la primera</Button><Button color="secondary" onClick={() => archivo.current && archivo.current.click()} sx={BOTON}>📥 Importar un .json</Button></Box>}>
          Aquí van tus hojas de vida (y las de quien ayudes). Cada una sale en PDF lista para enviar.
        </Vacio>
      )}
      <Menu anchorEl={menu && menu.el} open={!!menu} onClose={() => ponerMenu(null)}>
        <MenuItem onClick={() => { const x = menu!.h; ponerMenu(null); const c = duplicar(x); hojas()[c.id] = c; guardar(); toast('📄 Copia lista: «' + c.nombre + '»'); }}>📄 Duplicar</MenuItem>
        <MenuItem onClick={() => { const x = menu!.h; ponerMenu(null); bajarArchivo(('Hoja de vida - ' + x.nombre).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.json', JSON.stringify(paraExportar(x), null, 2)); toast('💾 Respaldo descargado'); }}>💾 Exportar (.json)</MenuItem>
        <MenuItem data-t="hv-fila-borrar" onClick={() => { const x = menu!.h; ponerMenu(null); borrarHoja(x); }} sx={{ color: tokens.rojo }}>🗑 Borrar</MenuItem>
      </Menu>
      <Nota sx={{ mt: '14px' }}>💾 Exporta un .json de respaldo de cada hoja: sirve para pasarla a otra cuenta o guardarla fuera de la app.</Nota>
    </Box>
  );
}

// Una hoja guardada por una versión anterior (o a medias) queda con todos sus campos antes de editarla
function normalizarEnSitio(h: Fin): Fin {
  const n = normalizar(h) as Fin;
  if (JSON.stringify(n) !== JSON.stringify(h)) { Object.assign(h, n); }
  return h;
}

// Para las pruebas e2e (en desarrollo): la plantilla tal cual se imprime
if (import.meta.env.DEV) (window as Fin).hojasDeVidaPrueba = { plantilla };
