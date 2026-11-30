// 📄 Hojas de vida: varias guardadas (la tuya, la de otra persona…), cada una con un formulario por partes, la vista en
// vivo en A4 (🎨 Diseño o 📄 Portales) y «Descargar PDF» con el aviso de si cabe en una página. Solo la ve el admin
// (SOLO_ADMIN en main.js): son datos personales de otras personas. Reglas y plantillas: src/hojas-de-vida.js ·
// medir, foto e imprimir: src/hojas-de-vida-equipo.js. Se guarda en e().hojasVida y va a la nube como una parte más
import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Menu, MenuItem, NativeSelect, OutlinedInput, Slider, useMediaQuery } from '@mui/material';
import { e, guardar } from '../../estado.js';
import { toast } from '../../ui.js';
import { fechaCorta } from '../../fechas.js';
import {
  nuevaHoja, duplicar, normalizar, hojasEnOrden, nombreArchivo, paraExportar, leerImportado, frasesPara, faltaLlenar, porLlenar, colores,
  COMBINACIONES, MESES_CORTOS, plantilla, habilidadesPortales, nuevoId,
} from '../../hojas-de-vida.js';
import { pintarYMedir, medir, imprimir, leerArchivo, cargarImagen, fotoCuadrada, fotoNormal, bajarArchivo } from '../../hojas-de-vida-equipo.js';
import { usarEstado } from '../usarEstado';
import { tokens } from '../tema';
import { TituloPantalla, Nota, Detalle } from '../ui/Textos';
import { Campo, CampoLargo, DOS } from '../ui/Campo';
import { Opciones } from '../ui/Varios';
import { Vacio } from '../ui/Vacio';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
type Formato = 'diseno' | 'portales';
type Medida = { cabe: boolean; avisos: { grave: boolean; texto: string }[] };
const VISTA = 'hojas';
const FORMATOS: [Formato, string][] = [['diseno', '🎨 Diseño'], ['portales', '📄 Portales (ATS)']];
const DONDE: [string, string][] = [['ambas', 'Las dos'], ['diseno', 'Solo diseño'], ['portales', 'Solo portales']];
// Lo que se eligió se recuerda mientras la app está abierta
const recuerdo = { abierta: null as string | null, formato: 'diseno' as Formato, modo: 'editar' as 'editar' | 'ver' };

const hojas = () => (e().hojasVida ??= {}) as Record<string, Fin>;
const ahora = () => new Date().toISOString();
/** Cambia la hoja abierta y guarda (la vista se vuelve a pintar sola) */
function cambiar(id: string, f: (h: Fin) => void) {
  const h = hojas()[id];
  if (!h) return;
  f(h); h.cambio = ahora(); guardar();
}
const mover = (l: Fin[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; };
const BOTON = { minHeight: 44 };
const CAJA = { display: 'grid', gap: '10px', p: '12px', borderRadius: '12px', border: '1px solid', borderColor: 'divider', bgcolor: tokens.surface2 };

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
      <Box component="label" htmlFor={id} sx={{ fontSize: 14, color: 'text.secondary' }}>{etiqueta}</Box>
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
            <Box sx={{ fontWeight: 700, fontSize: 15, my: '6px' }}>{g.nombre}{n === 0 && g.claves.test(cargo) ? ' · para tu cargo' : ''}</Box>
            {(g[que] as string[]).map((t) => (
              <ButtonBase key={t} data-t="hv-frase" onClick={() => { alElegir(t); toast('＋ Agregada'); }}
                sx={{ display: 'block', width: '100%', textAlign: 'left', p: '10px', mb: '4px', borderRadius: '10px', border: '1px solid', borderColor: 'divider', fontSize: 15, minHeight: 44 }}>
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
          <Box component="label" sx={{ fontSize: 14 }}>🔍 Acercar</Box>
          <Slider value={z} min={1} max={3} step={0.05} onChange={(_, v) => ponerZ(v as number)} aria-label="Acercar" />
          <Box component="label" sx={{ fontSize: 14 }}>↔️ Izquierda o derecha</Box>
          <Slider value={x} min={0} max={100} onChange={(_, v) => ponerX(v as number)} aria-label="Mover a la izquierda o a la derecha" />
          <Box component="label" sx={{ fontSize: 14 }}>↕️ Arriba o abajo</Box>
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

// ---------- La vista en vivo (A4 a escala) ----------
const ANCHO_PX = 210 * 96 / 25.4, ALTO_PX = 297 * 96 / 25.4;
function VistaPrevia({ h, formato, alMedir }: { h: Fin; formato: Formato; alMedir: (m: Medida) => void }) {
  const caja = useRef<HTMLDivElement>(null), marco = useRef<HTMLIFrameElement>(null), [ancho, ponerAncho] = useState(0);
  useEffect(() => {
    const c = caja.current;
    if (!c) return;
    const ro = new ResizeObserver(() => ponerAncho(c.clientWidth));
    ro.observe(c); ponerAncho(c.clientWidth);
    return () => ro.disconnect();
  }, []);
  const huella = JSON.stringify(h) + formato;
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => { if (marco.current) pintarYMedir(marco.current, h, formato).then((m: Medida) => { if (vivo) alMedir(m); }).catch(() => {}); }, 150);
    return () => { vivo = false; clearTimeout(t); };
  }, [huella]);
  const escala = ancho ? ancho / ANCHO_PX : 0.5;
  return (
    <Box ref={caja} sx={{ width: '100%', height: ALTO_PX * escala, position: 'relative', overflow: 'hidden', borderRadius: '6px', boxShadow: '0 2px 14px rgba(0,0,0,.35)', bgcolor: '#fff' }}>
      <Box component="iframe" ref={marco} data-t="hv-vista" title={'Vista de la hoja de vida (' + (formato === 'portales' ? 'portales' : 'diseño') + ')'} tabIndex={-1}
        sx={{ position: 'absolute', top: 0, left: 0, width: ANCHO_PX + 'px', height: ALTO_PX + 'px', border: 0, transform: `scale(${escala})`, transformOrigin: '0 0', pointerEvents: 'none', bgcolor: '#fff' }} />
    </Box>
  );
}

// ---------- El formulario por partes ----------
function Editor({ h }: { h: Fin }) {
  const id = h.id, c = (f: (h: Fin) => void) => cambiar(id, f), al = (f: () => void) => c(() => f());
  const texto = (k: string) => (ev: { target: { value: string } }) => { const v = ev.target.value.trim(); if ((h[k] || '') !== v) c((x) => { x[k] = v; }); };
  const dato = (k: string) => (ev: { target: { value: string } }) => { const v = ev.target.value.trim(); if ((h.datos[k] || '') !== v) c((x) => { x.datos[k] = v; }); };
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
    <Box>
      <TarjetaPlegable vista={VISTA} clave="👤 Datos y foto" titulo="👤 Datos y foto">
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
            <Campo id="hv-nombre" etiqueta="Nombre (primera línea)" defaultValue={h.datos.nombre} onBlur={dato('nombre')} placeholder="Ana María" />
            <Campo id="hv-apellidos" etiqueta="Apellidos (segunda línea)" defaultValue={h.datos.apellidos} onBlur={dato('apellidos')} placeholder="Pérez Gómez" />
          </Box>
          <Box sx={DOS}>
            <Campo id="hv-telefono" etiqueta="Celular" inputMode="tel" defaultValue={h.datos.telefono} onBlur={dato('telefono')} />
            <Campo id="hv-ciudad" etiqueta="Ciudad" defaultValue={h.datos.ciudad} onBlur={dato('ciudad')} placeholder="Medellín, Antioquia" />
          </Box>
          <Campo id="hv-correo" etiqueta="Correo" type="email" defaultValue={h.datos.correo} onBlur={dato('correo')} />
          <Campo id="hv-enlace" etiqueta="Enlace (opcional: LinkedIn, portafolio)" defaultValue={h.datos.enlace} onBlur={dato('enlace')} />
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🎯 Título del cargo" titulo="🎯 Título del cargo" cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Campo id="hv-titulo" etiqueta="Título (sale debajo del nombre)" defaultValue={h.titulo} onBlur={texto('titulo')} placeholder="Auxiliar administrativa · Gestión inmobiliaria" />
          <Campo id="hv-titulo-portales" etiqueta="Para portales (opcional, más largo)" defaultValue={h.tituloPortales} onBlur={texto('tituloPortales')} placeholder="Si lo dejas vacío, va el mismo" />
          <Nota sx={{ m: 0 }}>En los portales sirve poner las palabras que buscan las empresas (por ejemplo: Supervisión, Atención al cliente).</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="📝 Perfil" titulo="📝 Perfil" cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <CampoLargo key={'perfil' + (h.perfil || '').length} id="hv-perfil" etiqueta="Perfil (diseño)" filas={5} defaultValue={h.perfil} onBlur={texto('perfil')} placeholder="Quién eres, cuánta experiencia tienes y en qué eres buena, en 3 a 5 líneas." />
          <Button color="secondary" data-t="hv-frases-perfil" onClick={() => ponerFrases({ que: 'perfil', cargo: h.titulo, poner: (t) => c((x) => { x.perfil = (x.perfil ? x.perfil + ' ' : '') + t; }) })} sx={BOTON}>💡 Frases de ejemplo</Button>
          <CampoLargo id="hv-perfil-portales" etiqueta="Perfil para portales (opcional)" filas={4} defaultValue={h.perfilPortales} onBlur={texto('perfilPortales')} placeholder="Si lo dejas vacío, va el mismo" />
          {faltaLlenar(h.perfil) || faltaLlenar(h.perfilPortales) ? <Alert severity="warning">Hay un «__» por llenar en el perfil.</Alert> : null}
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="💼 Experiencia" titulo="💼 Experiencia" cerradaAlInicio lado={<Detalle>{h.experiencia.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '12px' }}>
          {h.experiencia.map((x: Fin, i: number) => (
            <Box key={x.id} data-t="hv-empresa" sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Box sx={{ flex: 1, fontWeight: 700, minWidth: 0 }}>🏢 {x.empresa || 'Empresa ' + (i + 1)}</Box>
                <Mover l={h.experiencia} i={i} alCambiar={al} nombre="empresa" quitar={() => { if (confirm('¿Quitar «' + (x.empresa || 'esta empresa') + '» con sus cargos?')) c((hh) => hh.experiencia.splice(i, 1)); }} />
              </Box>
              <Campo etiqueta="Empresa" defaultValue={x.empresa} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.empresa) c(() => { x.empresa = v; }); }} />
              <Box sx={DOS}>
                <Campo etiqueta="Ciudad" defaultValue={x.ciudad} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.ciudad) c(() => { x.ciudad = v; }); }} />
                <Campo etiqueta="Nota (opcional)" placeholder="Ascenso a supervisora" defaultValue={x.nota} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.nota) c(() => { x.nota = v; }); }} />
              </Box>
              {x.cargos.map((k: Fin, j: number) => (
                <Box key={k.id} data-t="hv-cargo" sx={{ display: 'grid', gap: '8px', p: '10px', borderRadius: '10px', bgcolor: tokens.surface, border: '1px solid', borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}><Campo etiqueta={x.cargos.length > 1 ? 'Cargo ' + (j + 1) + (j === 0 ? ' (el más reciente)' : '') : 'Cargo'} defaultValue={k.cargo} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== k.cargo) c(() => { k.cargo = v; }); }} /></Box>
                    {x.cargos.length > 1 ? <Mover l={x.cargos} i={j} alCambiar={al} nombre="cargo" quitar={() => { if (confirm('¿Quitar el cargo «' + (k.cargo || 'sin nombre') + '»?')) c(() => x.cargos.splice(j, 1)); }} /> : null}
                  </Box>
                  <Box sx={DOS}>
                    <MesAno id={'hv-desde-' + k.id} etiqueta="Desde" valor={k.desde} alCambiar={(v) => c(() => { k.desde = v; })} />
                    <MesAno id={'hv-hasta-' + k.id} etiqueta="Hasta" valor={k.hasta} actual alCambiar={(v) => c(() => { k.hasta = v; })} />
                  </Box>
                  {x.cargos.length > 1 ? <FormControlLabel control={<Checkbox checked={!!k.duracion} onChange={(ev) => c(() => { k.duracion = ev.target.checked; })} />} label="Mostrar cuánto duró (diseño)" /> : null}
                  <Box sx={{ fontSize: 14, color: 'text.secondary' }}>Viñetas (lo que hacías y lograste)</Box>
                  {k.vinetas.map((v: Fin, n: number) => (
                    <Box key={v.id} data-t="hv-vineta" sx={{ display: 'grid', gap: '4px' }}>
                      <OutlinedInput fullWidth multiline minRows={1} defaultValue={v.t} inputProps={{ 'aria-label': 'Viñeta ' + (n + 1), maxLength: 400 }}
                        onBlur={(ev) => { const t = ev.target.value.trim(); if (t !== v.t) c(() => { v.t = t; }); }} sx={faltaLlenar(v.t) ? { '& fieldset': { borderColor: tokens.amarillo } } : undefined} />
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <NativeSelect value={v.en} onChange={(ev) => c(() => { v.en = ev.target.value; })} input={<OutlinedInput size="small" />} inputProps={{ 'aria-label': 'Dónde sale la viñeta ' + (n + 1) }} sx={{ fontSize: 14 }}>
                          {DONDE.map(([d, t]) => <option key={d} value={d}>{t}</option>)}
                        </NativeSelect>
                        {faltaLlenar(v.t) ? <Box component="span" sx={{ fontSize: 13, color: tokens.amarillo }}>falta llenar «__»</Box> : null}
                        <Box sx={{ flex: 1 }} />
                        <Mover l={k.vinetas} i={n} alCambiar={al} nombre="viñeta" />
                      </Box>
                    </Box>
                  ))}
                  <Box sx={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Button color="secondary" data-t="hv-vineta-mas" onClick={() => c(() => k.vinetas.push({ id: nuevoId(), t: '', en: 'ambas' }))} sx={BOTON}>＋ Viñeta</Button>
                    <Button color="secondary" data-t="hv-frases-cargo" onClick={() => ponerFrases({ que: 'vinetas', cargo: k.cargo || x.empresa, poner: (t) => c(() => k.vinetas.push({ id: nuevoId(), t, en: 'ambas' })) })} sx={BOTON}>💡 Frases</Button>
                  </Box>
                </Box>
              ))}
              <Button color="secondary" data-t="hv-ascenso" onClick={() => c(() => x.cargos.unshift({ id: nuevoId(), cargo: '', desde: '', hasta: '', duracion: false, vinetas: [] }))} sx={BOTON}>＋ Otro cargo aquí (ascenso)</Button>
            </Box>
          ))}
          <Button data-t="hv-empresa-mas" onClick={() => c((hh) => hh.experiencia.unshift({ id: nuevoId(), empresa: '', ciudad: '', nota: '', cargos: [{ id: nuevoId(), cargo: '', desde: '', hasta: '', duracion: false, vinetas: [] }] }))} sx={BOTON}>＋ Empresa (arriba, la más reciente)</Button>
          <Nota sx={{ m: 0 }}>Si en una empresa tuviste varios cargos, agrégalos en la misma: el diseño muestra el ascenso y los portales cada cargo aparte. «Solo diseño» o «Solo portales» sirve para tener una viñeta corta en el diseño y otra más completa para portales.</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🎓 Formación" titulo="🎓 Formación" cerradaAlInicio lado={<Detalle>{h.formacion.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.formacion.map((x: Fin, i: number) => (
            <Box key={x.id} sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}><Campo etiqueta="Título" defaultValue={x.titulo} placeholder="Técnico en Informática" onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.titulo) c(() => { x.titulo = v; }); }} /></Box>
                <Mover l={h.formacion} i={i} alCambiar={al} nombre="estudio" />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                <Campo etiqueta="Dónde" defaultValue={x.lugar} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.lugar) c(() => { x.lugar = v; }); }} />
                <Campo etiqueta="Año" placeholder="2022 · En curso" defaultValue={x.fecha} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.fecha) c(() => { x.fecha = v; }); }} />
              </Box>
            </Box>
          ))}
          <Button data-t="hv-formacion-mas" onClick={() => c((hh) => hh.formacion.push({ id: nuevoId(), titulo: '', lugar: '', fecha: '' }))} sx={BOTON}>＋ Estudio</Button>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🛠️ Herramientas" titulo="🛠️ Herramientas" cerradaAlInicio lado={<Detalle>{h.herramientas.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.herramientas.map((x: Fin, i: number) => (
            <Box key={x.id} sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}><Campo etiqueta="Herramienta" defaultValue={x.nombre} placeholder="Excel (tablas, filtros, fórmulas)" onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.nombre) c(() => { x.nombre = v; }); }} /></Box>
                <Mover l={h.herramientas} i={i} alCambiar={al} nombre="herramienta" />
              </Box>
              <Nivel valor={x.nivel} nombre={'Nivel de ' + (x.nombre || 'la herramienta')} alCambiar={(n) => c(() => { x.nivel = n; })} />
            </Box>
          ))}
          <Button data-t="hv-herramienta-mas" onClick={() => c((hh) => hh.herramientas.push({ id: nuevoId(), nombre: '', nivel: 70 }))} sx={BOTON}>＋ Herramienta</Button>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🤝 Competencias" titulo="🤝 Competencias" cerradaAlInicio lado={<Detalle>{h.competencias.length}</Detalle>}>
        <Fichas id="hv-competencia" l={h.competencias} alCambiar={al} nombre="competencias" sugeridas={['Comunicación asertiva', 'Trabajo en equipo', 'Resolución de problemas', 'Orientación al cliente', 'Responsabilidad', 'Organización']} />
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🌍 Idiomas" titulo="🌍 Idiomas" cerradaAlInicio lado={<Detalle>{h.idiomas.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.idiomas.map((x: Fin, i: number) => (
            <Box key={x.id} sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                <Box sx={{ flex: 1, minWidth: 0, ...DOS }}>
                  <Campo etiqueta="Idioma" defaultValue={x.nombre} placeholder="Inglés" onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.nombre) c(() => { x.nombre = v; }); }} />
                  <Campo etiqueta="Nivel" defaultValue={x.nivel} placeholder="Básico (en formación)" onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.nivel) c(() => { x.nivel = v; }); }} />
                </Box>
                <Mover l={h.idiomas} i={i} alCambiar={al} nombre="idioma" />
              </Box>
              <Nivel valor={x.pct} nombre={'Nivel de ' + (x.nombre || 'el idioma')} alCambiar={(n) => c(() => { x.pct = n; })} />
            </Box>
          ))}
          <Button data-t="hv-idioma-mas" onClick={() => c((hh) => hh.idiomas.push({ id: nuevoId(), nombre: '', nivel: '', pct: 50 }))} sx={BOTON}>＋ Idioma</Button>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="⭐ Fortalezas" titulo="⭐ Fortalezas para el cargo" cerradaAlInicio lado={<Detalle>{h.fortalezas.length}</Detalle>}>
        <Fichas id="hv-fortaleza" l={h.fortalezas} alCambiar={al} nombre="fortalezas" sugeridas={sugeridas} />
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="📞 Referencias" titulo="📞 Referencias" cerradaAlInicio lado={<Detalle>{h.referencias.length}</Detalle>}>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          {h.referencias.map((x: Fin, i: number) => (
            <Box key={x.id} data-t="hv-referencia" sx={CAJA}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Opciones nombre="Tipo de referencia" chica opciones={[['laboral', '💼 Laboral'], ['personal', '🙂 Personal']]} activa={x.tipo} alElegir={(t) => c(() => { x.tipo = t; })} sx={{ flex: 1, p: 0 }} />
                <Mover l={h.referencias} i={i} alCambiar={al} nombre="referencia" />
              </Box>
              <Campo etiqueta="Nombre" defaultValue={x.nombre} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.nombre) c(() => { x.nombre = v; }); }} />
              <Box sx={DOS}>
                <Campo etiqueta="Cargo · empresa" placeholder="Jefe de Operaciones · Empresa" defaultValue={x.detalle} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.detalle) c(() => { x.detalle = v; }); }} />
                <Campo etiqueta="Celular" inputMode="tel" defaultValue={x.telefono} onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== x.telefono) c(() => { x.telefono = v; }); }} />
              </Box>
            </Box>
          ))}
          <Button data-t="hv-referencia-mas" onClick={() => c((hh) => hh.referencias.push({ id: nuevoId(), tipo: 'laboral', nombre: '', detalle: '', telefono: '' }))} sx={BOTON}>＋ Referencia</Button>
          <Nota sx={{ m: 0 }}>Las laborales salen primero. Pídele permiso a cada persona antes de ponerla.</Nota>
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="📄 Habilidades en portales" titulo="📄 Habilidades en portales" cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Nota sx={{ m: 0 }}>La versión para portales junta tus listas en renglones de texto. Si lo dejas vacío sale solo; si quieres otras palabras, escríbelas aquí.</Nota>
          {[['herramientas', 'Herramientas'], ['administrativas', 'Administrativas (de tus fortalezas)'], ['personales', 'Personales (de tus competencias)'], ['idiomas', 'Idiomas']].map(([k, t]) => (
            <CampoLargo key={k} etiqueta={t} filas={2} defaultValue={h.portales[k]} placeholder={h.portales[k] ? '' : auto(k.split(' ')[0]) || 'Vacío: no sale'}
              onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== h.portales[k]) c((x) => { x.portales[k] = v; }); }} />
          ))}
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🎨 Colores del diseño" titulo="🎨 Colores del diseño" cerradaAlInicio>
        <Box sx={{ display: 'grid', gap: '10px' }}>
          <Box role="group" aria-label="Combinaciones listas" sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {(COMBINACIONES as Fin[]).map((k) => {
              const activa = h.colores.principal === k.principal && h.colores.acento === k.acento;
              return (
                <ButtonBase key={k.id} data-t="hv-combinacion" aria-pressed={activa} aria-label={k.nombre} title={k.nombre} onClick={() => c((x) => { x.colores = { principal: k.principal, acento: k.acento }; })}
                  sx={{ display: 'flex', alignItems: 'center', gap: '6px', p: '6px 10px', minHeight: 44, borderRadius: '999px', border: '2px solid', borderColor: activa ? 'primary.main' : 'divider' }}>
                  <Box component="span" sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: k.principal }} />
                  <Box component="span" sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: k.acento, ml: '-10px', border: '2px solid', borderColor: tokens.surface }} />
                  <Box component="span" sx={{ fontSize: 14 }}>{k.nombre}</Box>
                </ButtonBase>
              );
            })}
          </Box>
          <Box sx={DOS}>
            {[['principal', 'Principal (columna)'], ['acento', 'Acento']].map(([k, t]) => (
              <Box key={k} component="label" sx={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: 44, fontSize: 15 }}>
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

      <Frases abierto={!!frases} cerrar={() => ponerFrases(null)} cargo={frases ? frases.cargo : ''} que={frases ? frases.que : 'vinetas'} alElegir={(t) => frases && frases.poner(t)} />
      <Recorte src={recorte} cerrar={() => ponerRecorte(null)} alGuardar={(f) => c((x) => { x.foto = f; })} />
    </Box>
  );
}

/** Nivel de 0 a 100 (barras del diseño) */
function Nivel({ valor, nombre, alCambiar }: { valor: number; nombre: string; alCambiar: (n: number) => void }) {
  const [v, ponerV] = useState(valor);
  useEffect(() => ponerV(valor), [valor]);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', px: '6px' }}>
      <Slider value={v} min={0} max={100} step={5} onChange={(_, n) => ponerV(n as number)} onChangeCommitted={(_, n) => alCambiar(n as number)} aria-label={nombre} />
      <Box component="span" sx={{ width: 44, textAlign: 'right', fontSize: 14, flex: 'none' }}>{v} %</Box>
    </Box>
  );
}

// ---------- Una hoja abierta ----------
function Hoja({ h, volver }: { h: Fin; volver: () => void }) {
  const pc = useMediaQuery('(min-width:900px)');
  const [formato, ponerFormato] = useState<Formato>(recuerdo.formato), [modo, ponerModo] = useState(recuerdo.modo);
  const [medida, ponerMedida] = useState<Medida | null>(null), [bajando, ponerBajando] = useState(false), [menu, ponerMenu] = useState<HTMLElement | null>(null);
  // Al cambiar de formato la medida de antes ya no sirve (tocar el mismo no vuelve a medir: no se borra)
  const elegirFormato = (f: Formato) => { if (f === formato) return; recuerdo.formato = f; ponerFormato(f); ponerMedida(null); };
  const elegirModo = (m: 'editar' | 'ver') => { recuerdo.modo = m; ponerModo(m); };
  const faltan = porLlenar(h) as string[], col = colores(h.colores) as Fin;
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
  const vista = <VistaPrevia h={h} formato={formato} alMedir={ponerMedida} />;
  const avisos = (
    <Box data-t="hv-avisos" sx={{ display: 'grid', gap: '6px', mb: '10px' }}>
      {medida ? (medida.avisos.length ? medida.avisos.map((a) => <Alert key={a.texto} data-t="hv-aviso" data-grave={a.grave ? '1' : '0'} severity={a.grave ? 'error' : 'warning'}>{a.texto}</Alert>)
        : <Alert data-t="hv-cabe" severity="success">Cabe en una página.</Alert>) : <Nota sx={{ m: 0 }}>Midiendo…</Nota>}
      {faltan.length ? <Alert severity="warning">Falta llenar «__» en: {faltan.join(', ')}.</Alert> : null}
      {formato === 'diseno' && col.avisos.length ? <Alert severity="info">{col.avisos.join(' ')}</Alert> : null}
    </Box>
  );
  const exportar = () => {
    const nombre = ('Hoja de vida - ' + h.nombre).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.json';
    bajarArchivo(nombre, JSON.stringify(paraExportar(h), null, 2));
    toast('💾 Respaldo descargado: ' + nombre);
  };
  return (
    <Box data-t="hv-hoja" data-id={h.id}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', mb: '6px' }}>
        <Button color="secondary" data-t="hv-volver" onClick={volver} sx={{ ...BOTON, flex: 'none' }}>← Todas</Button>
        <Box sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 18, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>📄 {h.nombre}</Box>
        <IconButton aria-label="Más opciones de esta hoja" data-t="hv-mas" onClick={(ev) => ponerMenu(ev.currentTarget)} sx={{ width: 44, height: 44 }}>⋯</IconButton>
        <Menu anchorEl={menu} open={!!menu} onClose={() => ponerMenu(null)}>
          <MenuItem data-t="hv-renombrar" onClick={() => { ponerMenu(null); const n = prompt('Nombre de esta versión (solo lo ves tú):', h.nombre); if (n && n.trim()) cambiar(h.id, (x) => { x.nombre = n.trim().slice(0, 80); }); }}>✏️ Cambiar el nombre</MenuItem>
          <MenuItem data-t="hv-duplicar" onClick={() => { ponerMenu(null); const c = duplicar(h); hojas()[c.id] = c; guardar(); recuerdo.abierta = c.id; toast('📄 Copia lista: «' + c.nombre + '»'); }}>📄 Duplicar</MenuItem>
          <MenuItem data-t="hv-exportar" onClick={() => { ponerMenu(null); exportar(); }}>💾 Exportar (.json)</MenuItem>
          <MenuItem data-t="hv-borrar" onClick={() => { ponerMenu(null); borrarHoja(h, volver); }} sx={{ color: tokens.rojo }}>🗑 Borrar</MenuItem>
        </Menu>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', mb: '4px' }}>
        <Opciones nombre="Formato" opciones={FORMATOS} activa={formato} alElegir={elegirFormato} datos={(f) => ({ 'data-t': 'hv-formato', 'data-f': f })} sx={{ p: 0, flex: '1 1 auto' }} />
        <Button data-t="hv-pdf" disabled={bajando} onClick={descargar} sx={{ ...BOTON, flex: pc ? 'none' : '1 1 100%' }}>{bajando ? 'Preparando…' : '⬇️ Descargar PDF'}</Button>
      </Box>
      {pc ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(300px, 1fr)', gap: '18px', alignItems: 'start', mt: '8px' }}>
          <Editor key={h.id} h={h} />
          <Box sx={{ position: 'sticky', top: 12 }}>{avisos}{vista}</Box>
        </Box>
      ) : (
        <>
          <Opciones nombre="Editar o ver" opciones={[['editar', '✏️ Editar'], ['ver', '👁️ Ver la hoja']]} activa={modo} alElegir={(m) => elegirModo(m as 'editar' | 'ver')} datos={(m) => ({ 'data-t': 'hv-modo', 'data-m': m })} sx={{ mt: '8px' }} />
          {avisos}
          {modo === 'ver' ? vista : <><Box sx={{ position: 'absolute', left: -10000, width: 320, visibility: 'hidden' }} aria-hidden="true">{vista}</Box><Editor key={h.id} h={h} /></>}
        </>
      )}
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
      <Nota>Llénala por partes, mírala en vivo y descárgala en PDF en dos versiones: 🎨 diseño (con foto y colores) y 📄 portales de empleo (solo texto, para que la lean bien). 🔒 Solo la ves tú.</Nota>
      {lista.length ? (
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: '8px' }}>
          {lista.map((x) => (
            <Box component="li" key={x.id} data-t="hv-fila" data-id={x.id} sx={{ display: 'flex', alignItems: 'center', gap: '6px', p: '6px 6px 6px 12px', borderRadius: '12px', bgcolor: tokens.surface, border: '1px solid', borderColor: 'divider' }}>
              <ButtonBase data-t="hv-abrir" onClick={() => abrir(x.id)} sx={{ flex: 1, minWidth: 0, justifyContent: 'flex-start', textAlign: 'left', gap: '10px', minHeight: 48, borderRadius: '8px' }}>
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
