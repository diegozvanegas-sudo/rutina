// ＋ Anotar rápido: desde cualquier pantalla, el botón redondo de abajo abre esta hoja con lo que más se anota en el día
// (💸 un gasto escrito de una, 🔔 un recordatorio o ✅ una tarea, peso, pasos, agua, comida del plan) sin buscar la sección.
// El gym de hoy no va aquí: es el otro botón redondo (🏋️), al lado del ＋, y solo el día que toca entrenar.
// El gasto y el recordatorio usan fin-rapido y rec-rapido (reglas en src/anotar-rapido.js). Cada cosa usa la misma acción de su
// sección (dieta-peso, meta, dieta-comer-todo), así que se guarda igual que allá. main.js la abre con "rutina:anotar".
import { TAMANO, ESQUINA } from '../tema';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, Button, Chip, Drawer } from '@mui/material';
import { iso, sumarDias, fechaLarga } from '../../fechas.js';
import { gastoRapido, fechaDicha } from '../../anotar-rapido.js';
import { formatoPeso, repsDe } from '../../gym.js';
import { pesos } from '../../finanzas.js';
import { accion } from '../acciones';
import { Campo } from '../ui/Campo';
import { gymRapidoDeHoy } from '../../vistas/gym.js';
import { ve } from '../../permisos.js';
import { usarEstado } from '../usarEstado';
import { LoDeCadaDia } from './AnotarDia';
import { AnotarMoto } from './AnotarMoto';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;

function Fila({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gap: '6px', py: '10px', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box component="b" sx={{ fontSize: TAMANO.base }}>{titulo}</Box>
      {children}
    </Box>
  );
}

const FILA_BOTONES = { display: 'flex', flexWrap: 'wrap', gap: '8px' };

// 💸 «15.000 almuerzo» → Guardar. Abajo se ve cómo va a quedar (monto, categoría y cuenta) antes de guardarlo
function GastoRapido({ est }: { est: Fin }) {
  const [texto, poner] = useState('');
  const m = gastoRapido(texto, est.finanzas) as Fin;
  const c = m ? ((est.finanzas.categorias.gasto as Fin[]).find((x) => x.id === m.categoria) || { icono: '🧾', nombre: 'Otros' }) : null;
  const cuenta = m ? ((est.finanzas.metodos as Fin[]).find((x) => x.id === m.metodo) || { nombre: m.metodo }).nombre : '';
  const guardar = () => { const antes = est.finanzas.movimientos.length; accion('fin-rapido', { texto }); if (est.finanzas.movimientos.length > antes) poner(''); };
  return (
    <Fila titulo="💸 Un gasto">
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'end' }}>
        <Campo etiqueta="Cuánto y en qué" id="anotar-gasto-texto" placeholder="Ej.: 15.000 almuerzo" value={texto} enterKeyHint="done"
          onChange={(ev) => poner(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); guardar(); } }} />
        <Button data-t="anotar-gasto-guardar" onClick={guardar} sx={{ minHeight: 44 }}>Guardar</Button>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '4px 12px', fontSize: TAMANO.nota, color: 'text.secondary' }}>
        <span data-t="anotar-gasto-previa">{m ? pesos(m.monto) + ' · ' + c.icono + ' ' + c.nombre + ' · ' + cuenta : 'La categoría y la cuenta las pongo yo; las cambias en Movimientos.'}</span>
        <Box component="a" href="#finanzas/registrar" data-teclado="#fin-monto" sx={{ color: 'primary.main' }}>Con más detalle →</Box>
      </Box>
    </Fila>
  );
}

// 🔔 Recordatorio de una vez o ✅ tarea: escribes y tocas cuándo (sin fecha = tarea)
function RecordatorioRapido() {
  const [texto, poner] = useState(''), [otra, ponerOtra] = useState(false), [fecha, ponerFecha] = useState('');
  const hoy = iso();
  // El día que dice el texto («el viernes», «30 de enero»): se ofrece de primero y Enter lo usa
  const dicho = fechaDicha(texto) as { fecha: string; texto: string } | null;
  const guardar = (f: string, t = texto) => { accion('rec-rapido', { texto: t, fecha: f }); if (texto.trim()) { poner(''); ponerOtra(false); ponerFecha(''); } };
  const cuando: [string, string, string][] = [['✅ Tarea, sin fecha', '', 'tarea'], ['Hoy', hoy, 'hoy'], ['Mañana', sumarDias(hoy, 1), 'manana'], ['En 3 días', sumarDias(hoy, 3), '3dias']];
  return (
    <Fila titulo="🔔 Recordatorio o ✅ tarea">
      <Campo etiqueta="Qué tienes que hacer" id="anotar-rec-texto" placeholder="Ej.: llamar al banco" value={texto} enterKeyHint="done"
        onChange={(ev) => poner(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (dicho) guardar(dicho.fecha, dicho.texto); else guardar(''); } }} />
      {dicho ? <Button data-t="anotar-rec-dicho" onClick={() => guardar(dicho.fecha, dicho.texto)} sx={{ minHeight: 44, justifySelf: 'start' }}>📅 Guardar para el {fechaLarga(dicho.fecha)}</Button> : null}
      <Box sx={FILA_BOTONES}>
        {cuando.map(([t, f, k]) => <Button key={k} color="secondary" data-t={'anotar-rec-' + k} onClick={() => guardar(f)} sx={{ minHeight: 44 }}>{t}</Button>)}
        <Button color="secondary" data-t="anotar-rec-otra" aria-expanded={otra} onClick={() => ponerOtra(!otra)} sx={{ minHeight: 44 }}>📅 Otro día</Button>
      </Box>
      {otra ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'end' }}>
          <Campo etiqueta="Qué día" type="date" min={hoy} value={fecha} onChange={(ev) => ponerFecha(ev.target.value)} />
          <Button onClick={() => guardar(fecha || hoy)} sx={{ minHeight: 44 }}>Guardar</Button>
        </Box>
      ) : null}
      <Box component="small" sx={{ color: 'text.secondary' }}>Con fecha te sale arriba ese día; la tarea queda en 🔔 Recordatorios hasta que la marques. Si escribes «cada mes», se repite.</Box>
    </Fila>
  );
}

// 🏋️ Solo el día que toca entrenar. Cada ejercicio trae el peso de la última vez y una casilla por serie.
// Un ejercicio a medias (2 de 3) sigue en la hoja con las series que faltan; se va cuando todas sus filas están completas.
const hechasDe = (f: Fin) => repsDe(f.reps).length;
const seriesDe = (f: Fin) => Math.min(8, Math.max(1, Number(f.series) || 1));
function pendientesGym(plan: Fin) {
  const out: { ej: Fin; filas: Fin[] }[] = [];
  for (const ej of plan.ejercicios || []) {
    if (ej.biserie) continue;
    const filas = (ej.filas || []).filter((f: Fin) => f.unidad !== 's');
    if (!filas.length || filas.every((f: Fin) => hechasDe(f) >= seriesDe(f))) continue;
    out.push({ ej, filas });
  }
  return out;
}
type CajaGym = { reps: string; rir: number | null };
type EditGym = { peso: string; unidad: 'kg' | 'discos'; elegida?: boolean; cajas: CajaGym[] };
const unidadDe = (f: Fin): 'kg' | 'discos' => (f.unidadPeso === 'discos' ? 'discos' : 'kg');
function baseGym(f: Fin): EditGym {
  const n = Math.max(0, seriesDe(f) - hechasDe(f));
  return {
    peso: f.pesoSugerido != null && f.pesoSugerido !== '' ? formatoPeso(Number(f.pesoSugerido)) : '',
    unidad: unidadDe(f),
    cajas: Array.from({ length: n }, () => ({ reps: '', rir: null })),
  };
}
function numCampo(t: string) {
  const s = String(t ?? '').trim().replace(',', '.');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const rirOk = (v: number | null | undefined) => v != null && Number.isInteger(v) && v >= 0 && v <= 4;
const CAJA_NUM = {
  width: 64, minWidth: 44, minHeight: 44, boxSizing: 'border-box', font: 'inherit', fontSize: TAMANO.base, textAlign: 'center',
  border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.chico, bgcolor: 'background.paper', color: 'text.primary', px: '4px', '&::placeholder': { color: 'text.secondary', opacity: 1, fontSize: TAMANO.nota },
};

// ⏱ El contador del entreno: la hoja no lo arranca sola (puede ser un entreno que ya pasó). ▶ lo arranca ya, con el calentamiento.
function RelojGym({ plan, est }: { plan: Fin; est: Fin }) {
  const x = ((est.dias || {})[iso()] || {}).entreno;
  if (x && x.dia !== plan.id) return null;
  if (x && x.fin) return null;
  if (x) return <Box data-t="anotar-gym-reloj" sx={{ fontSize: TAMANO.nota, color: 'success.main', minWidth: 0 }}>{'⏱ Entreno en marcha desde las ' + new Date(x.inicio).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}</Box>;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minWidth: 0 }}>
      <Button data-t="anotar-gym-empezar" onClick={() => accion('gym-entreno-empezar', { dia: plan.id })} sx={{ minHeight: 44 }}>▶ Empezar el entreno</Button>
      <Box component="small" sx={{ color: 'text.secondary', minWidth: 0, flex: '1 1 160px' }}>El tiempo cuenta desde ya, con el calentamiento. Si anotas uno que ya pasó, no lo toques.</Box>
    </Box>
  );
}

function GymRapido({ plan, alIr }: { plan: Fin; alIr: () => void }) {
  const est = usarEstado() as Fin;
  const [edits, setEdits] = useState<Record<string, EditGym>>({});
  const visibles = pendientesGym(plan);
  const editDe = (f: Fin) => edits[f.id] || baseGym(f);
  const cambiar = (f: Fin, fn: (e: EditGym) => EditGym) => setEdits((prev) => ({ ...prev, [f.id]: fn(prev[f.id] || baseGym(f)) }));
  // El peso de cada fila pasa al día al abrir la hoja. Las reps, al guardar, al abrir el día o al cerrar.
  useEffect(() => {
    const filas: { id: string; peso: number; unidad: string }[] = [];
    for (const { ej, filas: fs } of pendientesGym(plan)) {
      if (ej.corporal) continue;
      for (const f of fs) if (f.pesoSugerido != null && f.pesoSugerido !== '') filas.push({ id: f.id, peso: Number(f.pesoSugerido), unidad: unidadDe(f) });
    }
    if (filas.length) accion('gym-rapido-pesos', { filas: JSON.stringify(filas) });
  }, [plan.id]);
  const armar = () => {
    const items: { id: string; reps: number[]; peso: number | null }[] = [];
    const mapa: Record<string, (number | null)[]> = {};
    let llenas = 0;
    for (const { ej, filas } of visibles) for (const f of filas) {
      const con = editDe(f).cajas.map((c) => ({ rep: numCampo(c.reps), rir: c.rir })).filter((c) => c.rep != null && c.rep >= 0);
      if (!con.length) continue;
      llenas += 1;
      items.push({ id: f.id, reps: con.map((c) => c.rep as number), peso: ej.corporal ? null : numCampo(editDe(f).peso) });
      mapa[f.id] = con.map((c) => c.rir);
    }
    const total = visibles.reduce((n, x) => n + x.filas.filter((f) => hechasDe(f) < seriesDe(f)).length, 0);
    // Series del plan que siguen vacías después de este guardado (las de más no cuentan)
    const faltan = visibles.reduce((n, x) => n + x.filas.reduce((m, f) => m + Math.max(0, seriesDe(f) - hechasDe(f) - (items.find((it) => it.id === f.id)?.reps.length || 0)), 0), 0);
    const incompleto = items.some((it) => (mapa[it.id] || []).some((v) => !rirOk(v)));
    return { items, mapa, llenas, total, faltan, incompleto };
  };
  const volcar = (ir: boolean, alCerrar = false) => {
    const pesos: { id: string; peso: number; unidad: string; elegida?: boolean }[] = [];
    for (const { ej, filas } of visibles) {
      if (ej.corporal) continue;
      for (const f of filas) {
        const edit = editDe(f);
        const n = numCampo(edit.peso);
        if (n != null) pesos.push({ id: f.id, peso: n, unidad: edit.unidad, ...(edit.elegida ? { elegida: true } : {}) });
      }
    }
    if (pesos.length) accion('gym-rapido-pesos', { filas: JSON.stringify(pesos), pisar: 1 });
    const { items, mapa, llenas, total, faltan, incompleto } = armar();
    if (!items.length) {
      if (ir) { accion('ir-dia', { dia: plan.id }); alIr(); }
      else if (!alCerrar) accion('gym-rapido', { filas: '[]', rirs: '{}' });
      return true;
    }
    accion('gym-rapido', { filas: JSON.stringify(items), rirs: JSON.stringify(mapa) });
    if (incompleto) return false;
    // Lo guardado ya está en el día: sus casillas se vacían y la hoja muestra solo lo que falta
    setEdits((prev) => { const out = { ...prev }; for (const it of items) delete out[it.id]; return out; });
    // Ya en #gym, ir-dia solo repinta: la hoja se cierra para que se vea el día
    if (ir || (total > 0 && llenas === total && !faltan)) { accion('ir-dia', { dia: plan.id }); alIr(); }
    return true;
  };
  const volcarRef = useRef(volcar);
  volcarRef.current = volcar;
  useEffect(() => {
    const pedir = (ev: Event) => { const d = (ev as CustomEvent).detail; if (d) d.ok = volcarRef.current(!!d.ir, !!d.cerrar); };
    window.addEventListener('rutina:gym-volcar', pedir);
    return () => window.removeEventListener('rutina:gym-volcar', pedir);
  }, []);
  if (!visibles.length) {
    return (
      <Box data-t="anotar-gym" sx={{ display: 'grid', gap: '8px', minWidth: 0, py: '10px' }}>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>Hoy ya anotaste estos ejercicios. La biserie y los segundos se anotan en el día.</Box>
        <Button color="secondary" data-t="anotar-gym-dia" onClick={() => { accion('ir-dia', { dia: plan.id }); alIr(); }} sx={{ minHeight: 44 }}>Abrir el día →</Button>
      </Box>
    );
  }
  return (
    <Box data-t="anotar-gym" sx={{ display: 'grid', gap: '12px', minWidth: 0, py: '10px' }}>
      <RelojGym plan={plan} est={est} />
      {visibles.map(({ ej, filas }) => (
        <Box key={ej.id} data-t="anotar-gym-ej" data-nombre={ej.nombre} sx={{ display: 'grid', gap: '8px', minWidth: 0, pb: '8px', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}>{ej.nombre}</Box>
          {filas.map((f: Fin) => {
            const edit = editDe(f), varias = filas.length > 1, extra = varias && f.tipo ? ' ' + f.tipo : '';
            const rango = f.min && f.max && f.max !== f.min ? f.min + '-' + f.max : (f.max || f.min || '');
            const detalle = (varias && f.tipo ? f.tipo : '') + (varias && f.tipo && rango ? ' · ' : '') + (rango ? rango + ' reps' : '');
            return (
              <Box key={f.id} data-fila={f.id} sx={{ display: 'grid', gap: '6px', minWidth: 0 }}>
                {detalle ? <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary', minWidth: 0, overflowWrap: 'anywhere' }}>{detalle}</Box> : null}
                {hechasDe(f) >= seriesDe(f) && !edit.cajas.length ? (
                  // Fila completa: una línea con lo hecho y la opción de seguir con ese peso
                  <Box data-t="anotar-gym-completa" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <Box sx={{ fontSize: TAMANO.nota, color: 'success.main', minWidth: 0, flex: '1 1 140px', overflowWrap: 'anywhere' }}>
                      {'✓ ' + hechasDe(f) + ' de ' + seriesDe(f) + ' hecha' + (seriesDe(f) > 1 ? 's' : '') + ' (' + repsDe(f.reps).join(' · ') + ')'}
                    </Box>
                    <Button color="secondary" aria-label={'Otra serie de ' + ej.nombre + extra}
                      onClick={() => cambiar(f, (e) => ({ ...e, cajas: [{ reps: '', rir: null }] }))} sx={{ minHeight: 44 }}>
                      {'＋ Otra' + (ej.corporal || !edit.peso ? '' : ' con ' + edit.peso + ' ' + edit.unidad)}
                    </Button>
                  </Box>
                ) : null}
                {hechasDe(f) && !(hechasDe(f) >= seriesDe(f) && !edit.cajas.length) ? (
                  <Box data-t="anotar-gym-hechas" sx={{ fontSize: TAMANO.nota, color: 'success.main', minWidth: 0, overflowWrap: 'anywhere' }}>
                    {'✓ ' + hechasDe(f) + ' de ' + seriesDe(f) + ' hechas (' + repsDe(f.reps).join(' · ') + ')' + (hechasDe(f) < seriesDe(f) ? ' · falta' + (seriesDe(f) - hechasDe(f) > 1 ? 'n ' : ' ') + (seriesDe(f) - hechasDe(f)) : '')}
                  </Box>
                ) : null}
                {hechasDe(f) >= seriesDe(f) && !edit.cajas.length ? null : <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', minWidth: 0, alignItems: 'center' }}>
                  {edit.cajas.map((c, i) => (
                    <Box key={i} component="input" aria-label={'Reps serie ' + (hechasDe(f) + i + 1) + ' de ' + ej.nombre + extra} inputMode="numeric" enterKeyHint="done" value={c.reps} placeholder="reps"
                      onChange={(ev) => cambiar(f, (e) => ({ ...e, cajas: e.cajas.map((x, k) => k === i ? { ...x, reps: (ev.target as HTMLInputElement).value } : x) }))} sx={CAJA_NUM} />
                  ))}
                  {edit.cajas.length < 8 ? (
                    <Box component="button" type="button" aria-label={'Otra serie de ' + ej.nombre + extra}
                      onClick={() => cambiar(f, (e) => e.cajas.length >= 8 ? e : { ...e, cajas: [...e.cajas, { reps: '', rir: null }] })}
                      sx={{ minWidth: 44, minHeight: 44, fontSize: TAMANO.cifraGrande, lineHeight: 1, border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.chico, bgcolor: 'transparent', color: 'text.primary', cursor: 'pointer' }}>＋</Box>
                  ) : null}
                  {ej.corporal ? <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary', minWidth: 0 }}>con tu peso</Box> : (
                    <>
                      <Box component="input" aria-label={'Peso de ' + ej.nombre + extra} inputMode="decimal" enterKeyHint="done" value={edit.peso} placeholder="peso"
                        onChange={(ev) => cambiar(f, (e) => ({ ...e, peso: (ev.target as HTMLInputElement).value }))}
                        onBlur={() => { const n = numCampo(edit.peso); if (n != null) accion('gym-rapido-peso', { fila: f.id, peso: String(n), unidad: edit.unidad, ...(edit.elegida ? { elegida: 1 } : {}) }); }} sx={{ ...CAJA_NUM, width: 88 }} />
                      <Box component="select" aria-label={'Unidad de ' + ej.nombre + extra} value={edit.unidad}
                        onChange={(ev) => {
                          const u = (ev.target as HTMLSelectElement).value === 'discos' ? 'discos' : 'kg';
                          cambiar(f, (e) => ({ ...e, unidad: u, elegida: true }));
                          const n = numCampo(edit.peso);
                          accion('gym-rapido-peso', { fila: f.id, peso: n != null ? String(n) : '', unidad: u, elegida: 1 });
                        }}
                        sx={{ ...CAJA_NUM, width: 'auto', minWidth: 72, maxWidth: 120, px: '6px' }}>
                        <option value="kg">kg</option>
                        <option value="discos">discos</option>
                      </Box>
                    </>
                  )}
                </Box>}
                {edit.cajas.map((c, i) => {
                  const rep = numCampo(c.reps);
                  if (rep == null || rep < 0) return null;
                  return (
                    <Box key={'r' + i} role="group" data-t="anotar-gym-rir" aria-label={'¿Cuántas te quedaban? Serie ' + (hechasDe(f) + i + 1) + ' de ' + ej.nombre + extra}
                      sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', minWidth: 0, fontSize: TAMANO.nota, color: 'text.secondary' }}>
                      <Box component="span" sx={{ minWidth: 0 }}>{'Serie ' + (hechasDe(f) + i + 1) + ' · te quedaban'}</Box>
                      {[0, 1, 2, 3, 4].map((v) => {
                        const si = c.rir === v;
                        return <Chip key={v} clickable size="small" aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={v === 4 ? '4+' : v}
                          onClick={() => cambiar(f, (e) => ({ ...e, cajas: e.cajas.map((x, k) => k === i ? { ...x, rir: v } : x) }))} sx={{ minWidth: 44, minHeight: 44 }} />;
                      })}
                    </Box>
                  );
                })}
              </Box>
            );
          })}
        </Box>
      ))}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <Button data-t="anotar-gym-guardar" onClick={() => volcar(false)} sx={{ minHeight: 44 }}>Guardar</Button>
        <Button color="secondary" data-t="anotar-gym-dia" onClick={() => volcar(true)} sx={{ minHeight: 44 }}>Abrir el día →</Button>
      </Box>
      <Box component="small" sx={{ color: 'text.secondary', minWidth: 0, overflowWrap: 'anywhere' }}>El peso ya queda en el día. Si lo cambias, al cerrar y abrir sigue ese. Si la última vez fue en discos, sale en discos: lo puedes cambiar. Las reps pasan al guardar o al abrir el día. «Te quedaban» es de cada serie que llenes. ＋ agrega una serie.</Box>
    </Box>
  );
}

const HOJA = { width: '100%', maxWidth: 560, minWidth: 0, mx: 'auto', boxSizing: 'border-box', overflowWrap: 'anywhere', borderRadius: '18px 18px 0 0', p: '6px 16px calc(16px + env(safe-area-inset-bottom))', maxHeight: '88vh' };

export default function Anotar() {
  const est = usarEstado() as Fin, [abierto, poner] = useState(false), [gymAbierto, ponerGym] = useState(false);
  const cerrarGym = () => {
    const d = { ir: false, cerrar: true, ok: true };
    window.dispatchEvent(new CustomEvent('rutina:gym-volcar', { detail: d }));
    if (d.ok) ponerGym(false);
  };
  useEffect(() => {
    const abrir = () => { ponerGym(false); poner(true); }, cerrar = () => { poner(false); ponerGym(false); };
    window.addEventListener('rutina:anotar', abrir);
    window.addEventListener('hashchange', cerrar);
    return () => { window.removeEventListener('rutina:anotar', abrir); window.removeEventListener('hashchange', cerrar); };
  }, []);
  const plan = ve('seccion', 'gym') ? gymRapidoDeHoy() as Fin : null;
  return (
    <>
    {plan ? <button type="button" id="boton-gym" className="boton-notas boton-gym" aria-label="Gym de hoy" title="Anotar el gym de hoy" onClick={() => { poner(false); ponerGym(true); }}>🏋️</button> : null}
    <Drawer anchor="bottom" open={abierto} onClose={() => poner(false)}
      slotProps={{ paper: { 'aria-label': 'Anotar rápido', sx: HOJA } as object }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', pt: '6px' }}>
        <Box component="h2" sx={{ m: 0, fontSize: TAMANO.cifra }}>＋ Anotar rápido</Box>
        <Button color="secondary" aria-label="Cerrar" onClick={() => poner(false)} sx={{ minWidth: 44 }}>✕</Button>
      </Box>
      {ve('seccion', 'finanzas') ? <GastoRapido est={est} /> : null}
      {ve('seccion', 'recordatorios') ? <RecordatorioRapido /> : null}
      {ve('seccion', 'recordatorios') ? <AnotarMoto est={est} alIr={() => poner(false)} /> : null}
      <LoDeCadaDia est={est} />
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', pt: '12px' }}>
        {ve('seccion', 'recordatorios') ? <Button color="secondary" href="#recordatorios" data-t="anotar-recordatorios">🔔 Recordatorios</Button> : null}
        {ve('seccion', 'notas') ? <Button color="secondary" href="#notas" data-t="anotar-nota">📝 Notas</Button> : null}
      </Box>
    </Drawer>
    <Drawer anchor="bottom" open={!!plan && gymAbierto} onClose={cerrarGym}
      slotProps={{ paper: { 'aria-label': 'Gym de hoy', sx: HOJA } as object }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', pt: '6px', minWidth: 0 }}>
        <Box component="h2" sx={{ m: 0, fontSize: TAMANO.cifra, minWidth: 0, overflowWrap: 'anywhere' }}>{'🏋️ Gym de hoy: ' + (plan ? plan.nombre : '')}</Box>
        <Button color="secondary" aria-label="Cerrar" onClick={cerrarGym} sx={{ minWidth: 44 }}>✕</Button>
      </Box>
      {plan && gymAbierto ? <GymRapido plan={plan} alIr={() => ponerGym(false)} /> : null}
    </Drawer>
    </>
  );
}
