// ＋ Anotar rápido: desde cualquier pantalla, el botón redondo de abajo abre esta hoja con lo que más se anota en el día
// (💸 un gasto escrito de una, 🔔 un recordatorio o ✅ una tarea, peso, pasos, agua, comida del plan) sin buscar la sección.
// El gym de hoy no va aquí: es el otro botón redondo (🏋️), encima del ＋, y solo el día que toca entrenar.
// El gasto y el recordatorio usan fin-rapido y rec-rapido (reglas en src/anotar-rapido.js). Cada cosa usa la misma acción de su
// sección (dieta-peso, meta, dieta-comer-todo), así que se guarda igual que allá. main.js la abre con "rutina:anotar".
import { useEffect, useState, type ReactNode } from 'react';
import { Box, Button, Chip, Drawer } from '@mui/material';
import { iso, sumarDias } from '../../fechas.js';
import { gastoRapido } from '../../anotar-rapido.js';
import { interpretarGym } from '../../gym-rapido.js';
import { pesos } from '../../finanzas.js';
import { accion } from '../acciones';
import { Campo, CampoLargo } from '../ui/Campo';
import { gymRapidoDeHoy } from '../../vistas/gym.js';
import { ve } from '../../permisos.js';
import { comidasDelDia } from '../../control.js';
import { usarEstado } from '../usarEstado';
import { Ajustar } from '../ui/Rapido';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const f1 = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });

function Fila({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gap: '6px', py: '10px', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box component="b" sx={{ fontSize: 16 }}>{titulo}</Box>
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
  const guardar = () => { accion('fin-rapido', { texto }); if (m) poner(''); };
  return (
    <Fila titulo="💸 Un gasto">
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'end' }}>
        <Campo etiqueta="Cuánto y en qué" id="anotar-gasto-texto" placeholder="Ej.: 15.000 almuerzo" value={texto} enterKeyHint="done"
          onChange={(ev) => poner(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); guardar(); } }} />
        <Button data-t="anotar-gasto-guardar" onClick={guardar} sx={{ minHeight: 44 }}>Guardar</Button>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '4px 12px', fontSize: 14, color: 'text.secondary' }}>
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
  const guardar = (f: string) => { accion('rec-rapido', { texto, fecha: f }); if (texto.trim()) { poner(''); ponerOtra(false); ponerFecha(''); } };
  const cuando: [string, string, string][] = [['✅ Tarea, sin fecha', '', 'tarea'], ['Hoy', hoy, 'hoy'], ['Mañana', sumarDias(hoy, 1), 'manana'], ['En 3 días', sumarDias(hoy, 3), '3dias']];
  return (
    <Fila titulo="🔔 Recordatorio o ✅ tarea">
      <Campo etiqueta="Qué tienes que hacer" id="anotar-rec-texto" placeholder="Ej.: llamar al banco" value={texto} enterKeyHint="done"
        onChange={(ev) => poner(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); guardar(''); } }} />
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

// 🏋️ Solo el día que toca entrenar. Un renglón por ejercicio; lo que no coincide se queda en la caja.
function GymRapido({ plan }: { plan: Fin }) {
  const [texto, poner] = useState(''), [rir, ponerRir] = useState<number | null>(null);
  const visto = interpretarGym(texto, plan.ejercicios) as Fin;
  const guardar = () => {
    const antes = interpretarGym(texto, plan.ejercicios) as Fin;
    accion('gym-rapido', { texto, rir });
    if (rir != null && antes.listos.length) poner(antes.quedan.map((q: Fin) => q.cruda).join('\n'));
  };
  return (
    <Box data-t="anotar-gym" sx={{ display: 'grid', gap: '8px', minWidth: 0, py: '10px' }}>
        <CampoLargo etiqueta="Ejercicio, peso y reps" id="anotar-gym-texto" filas={4} value={texto} enterKeyHint="done"
          placeholder={'press 80 10 10 9\ncurl 14kg 12 12'} onChange={(ev) => poner(ev.target.value)} />
        <Box role="group" data-t="anotar-gym-rir" aria-label="¿Cuántas te quedaban?" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', minWidth: 0, fontSize: 14, color: 'text.secondary' }}>
          <span>¿Cuántas te quedaban?</span>
          {[0, 1, 2, 3, 4].map((v) => { const si = rir === v; return <Chip key={v} clickable size="small" aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={v === 4 ? '4+' : v} onClick={() => ponerRir(v)} sx={{ minWidth: 44, minHeight: 44 }} />; })}
        </Box>
        {visto.listos.map((x: Fin) => <Box key={x.ejId} data-t="anotar-gym-lista" sx={{ fontSize: 14, minWidth: 0, overflowWrap: 'anywhere' }}>{x.texto}</Box>)}
        {visto.quedan.map((x: Fin) => <Box key={x.cruda} data-t="anotar-gym-queda" sx={{ fontSize: 14, color: 'warning.main', minWidth: 0, overflowWrap: 'anywhere' }}>{x.cruda} · {x.motivo}</Box>)}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Button data-t="anotar-gym-guardar" onClick={guardar} sx={{ minHeight: 44 }}>Guardar</Button>
          <Button color="secondary" data-t="anotar-gym-dia" onClick={() => accion('ir-dia', { dia: plan.id })} sx={{ minHeight: 44 }}>Abrir el día →</Button>
        </Box>
      <Box component="small" sx={{ color: 'text.secondary' }}>Un renglón por ejercicio. Si no escribes el peso, uso el de la última vez. Con poco peso, pon kg: curl 14kg 12 12. «Te quedaban» vale para todas. La biserie y los segundos se anotan en el día.</Box>
    </Box>
  );
}

const HOJA = { maxWidth: 560, mx: 'auto', borderRadius: '18px 18px 0 0', p: '6px 16px calc(16px + env(safe-area-inset-bottom))', maxHeight: '88vh' };

export default function Anotar() {
  const est = usarEstado() as Fin, [abierto, poner] = useState(false), [gymAbierto, ponerGym] = useState(false);
  useEffect(() => {
    const abrir = () => { ponerGym(false); poner(true); }, cerrar = () => { poner(false); ponerGym(false); };
    window.addEventListener('rutina:anotar', abrir);
    window.addEventListener('hashchange', cerrar);
    return () => { window.removeEventListener('rutina:anotar', abrir); window.removeEventListener('hashchange', cerrar); };
  }, []);
  const plan = ve('seccion', 'gym') ? gymRapidoDeHoy() as Fin : null;
  const hoy = iso(), d = (est.dias || {})[hoy] || {}, m = d.metas || {}, metas = est.config.metas || {};
  const ultimoPeso = Object.keys(est.dias || {}).filter((f) => f < hoy).sort().reverse().map((f) => est.dias[f].peso).find((p: number) => p > 0) as number | undefined;
  const comidas = ve('seccion', 'dieta') ? comidasDelDia(hoy, est) as Fin : null;
  const pasos = Number(m.pasos) || 0, agua = Number(m.agua) || 0;
  return (
    <>
    {plan ? <button type="button" id="boton-gym" className="boton-notas boton-gym" aria-label="Gym de hoy" title="Anotar el gym de hoy" onClick={() => { poner(false); ponerGym(true); }}>🏋️</button> : null}
    <Drawer anchor="bottom" open={abierto} onClose={() => poner(false)}
      slotProps={{ paper: { 'aria-label': 'Anotar rápido', sx: HOJA } as object }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', pt: '6px' }}>
        <Box component="h2" sx={{ m: 0, fontSize: 20 }}>＋ Anotar rápido</Box>
        <Button color="secondary" aria-label="Cerrar" onClick={() => poner(false)} sx={{ minWidth: 44 }}>✕</Button>
      </Box>
      {ve('seccion', 'finanzas') ? <GastoRapido est={est} /> : null}
      {ve('seccion', 'recordatorios') ? <RecordatorioRapido /> : null}
      {ve('seccion', 'dieta') ? (
        <Fila titulo={d.peso ? '⚖️ Peso de hoy: ' + f1(d.peso) + ' kg' : '⚖️ Peso de hoy'}>
          <Ajustar etiqueta="Peso de hoy" valor={d.peso || null} base={ultimoPeso || ((est.dieta || {}).config || {}).pesoBase} paso={0.1} decimales={1} min={20} max={300} unidad="kg" accion="dieta-peso"
            fichas={ultimoPeso && !d.peso ? [[ultimoPeso, 'Igual que la última · ' + f1(ultimoPeso) + ' kg']] : []} />
        </Fila>
      ) : null}
      {comidas && comidas.plan ? (
        <Fila titulo={'🍽️ Comida del plan: ' + comidas.hechas + ' de ' + comidas.plan}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {comidas.hechas < comidas.plan ? <Button color="secondary" data-accion="dieta-comer-todo">✓ Comí como el plan</Button> : null}
            <Button color="secondary" href="#dieta">Marcar una por una →</Button>
          </Box>
        </Fila>
      ) : null}
      {ve('seccion', 'metas') ? (
        <>
          <Fila titulo={'👟 Pasos: ' + pasos.toLocaleString('es-CO') + (metas.pasos ? ' de ' + Number(metas.pasos).toLocaleString('es-CO') : '')}>
            <Ajustar etiqueta="Pasos de hoy" valor={pasos || null} base={0} paso={1000} max={100000} accion="meta" datos={{ k: 'pasos' }}
              fichas={[['+2.000', 2000], ['+5.000', 5000]].map(([t, n]) => [pasos + (n as number), t] as [number, string])} />
          </Fila>
          <Fila titulo={'💧 Agua: ' + agua.toLocaleString('es-CO') + ' ml' + (metas.agua ? ' de ' + Number(metas.agua).toLocaleString('es-CO') : '')}>
            <Ajustar etiqueta="Agua de hoy" valor={agua || null} base={0} paso={250} max={10000} unidad="ml" accion="meta" datos={{ k: 'agua' }}
              fichas={[['+250 ml', 250], ['+500 ml', 500]].map(([t, n]) => [agua + (n as number), t] as [number, string])} />
          </Fila>
        </>
      ) : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', pt: '12px' }}>
        {ve('seccion', 'recordatorios') ? <Button color="secondary" href="#recordatorios" data-t="anotar-recordatorios">🔔 Recordatorios</Button> : null}
        {ve('seccion', 'notas') ? <Button color="secondary" href="#notas" data-t="anotar-nota">📝 Notas</Button> : null}
      </Box>
    </Drawer>
    <Drawer anchor="bottom" open={!!plan && gymAbierto} onClose={() => ponerGym(false)}
      slotProps={{ paper: { 'aria-label': 'Gym de hoy', sx: HOJA } as object }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', pt: '6px', minWidth: 0 }}>
        <Box component="h2" sx={{ m: 0, fontSize: 20, minWidth: 0, overflowWrap: 'anywhere' }}>{'🏋️ Gym de hoy: ' + (plan ? plan.nombre : '')}</Box>
        <Button color="secondary" aria-label="Cerrar" onClick={() => ponerGym(false)} sx={{ minWidth: 44 }}>✕</Button>
      </Box>
      {plan && gymAbierto ? <GymRapido plan={plan} /> : null}
    </Drawer>
    </>
  );
}
