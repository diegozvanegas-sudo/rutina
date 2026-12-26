// 📋 Lo de cada día dentro de ＋ Anotar rápido: un desplegable con lo que se llena a diario (peso, comida, pasos, agua,
// sueño, ánimo, dolor y hábitos). Cada cosa usa la acción de su sección (dieta-peso, meta, sueno, animo, dolor-manana,
// marcar), así que se guarda igual que allá. 🏍️ El kilometraje va aparte (rec-km de Recordatorios).
import { TAMANO } from '../tema';
import type { ReactNode } from 'react';
import { Box, Button, Chip } from '@mui/material';
import { iso } from '../../fechas.js';
import { ve } from '../../permisos.js';
import { comidasDelDia } from '../../control.js';
import { horasSueno } from '../../registro.js';
import { CARAS } from '../../mivida.js';
import { planesActivos, tituloZona } from '../../dolor.js';
import { kmActual } from '../../finanzas.js';
import { accion } from '../acciones';
import { Campo } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { Opciones } from '../ui/Varios';
import { Ajustar, Hora, horasDeSiempre } from '../ui/Rapido';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const f1 = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });

export function Fila({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gap: '6px', py: '10px', borderBottom: '1px solid', borderColor: 'divider', minWidth: 0 }}>
      <Box component="b" sx={{ fontSize: TAMANO.base, minWidth: 0, overflowWrap: 'anywhere' }}>{titulo}</Box>
      {children}
    </Box>
  );
}

const escala = (n: number, valor: Fin, datos: (v: string) => Record<`data-${string}`, string>, nombre: string) => (
  <Opciones nombre={nombre} activa={valor != null ? String(valor) : null} opciones={Array.from({ length: n }, (_, i) => [String(i + 1), String(i + 1)] as [string, string])} datos={datos} envolver />
);

export function LoDeCadaDia({ est }: { est: Fin }) {
  const hoy = iso(), d = (est.dias || {})[hoy] || {}, m = d.metas || {}, metas = est.config.metas || {};
  const ultimoPeso = Object.keys(est.dias || {}).filter((f) => f < hoy).sort().reverse().map((f) => est.dias[f].peso).find((p: number) => p > 0) as number | undefined;
  const comidas = ve('seccion', 'dieta') ? comidasDelDia(hoy, est) as Fin : null;
  const pasos = Number(m.pasos) || 0, agua = Number(m.agua) || 0;
  const s = d.sueno || {}, h = horasSueno(s) as number | null, a = d.animo || {};
  const noches = Object.keys(est.dias || {}).filter((f) => f < hoy).sort().slice(-14).map((f) => est.dias[f].sueno || {});
  const planes = planesActivos(est, hoy) as Fin[], dm = d.dolorManana || {};
  const habitos = (est.habitos || []) as Fin[], marcados = d.habitos || {};
  const caras = (CARAS as string[]).slice(1).map((c, i) => [String(i + 1), c + ' ' + (i + 1)] as [string, string]);
  // Cuántas cosas del día ya están llenas (para el título)
  const piezas: boolean[] = [];
  if (ve('seccion', 'dieta')) piezas.push(!!d.peso);
  if (comidas && comidas.plan) piezas.push(comidas.hechas >= comidas.plan);
  if (ve('seccion', 'metas')) piezas.push(pasos > 0, agua > 0);
  piezas.push(h != null, !!a.animo);
  for (const p of planes) piezas.push(dm[p.zona] != null);
  for (const x of habitos) piezas.push(!!marcados[x.id]);
  const llenas = piezas.filter(Boolean).length;
  return (
    <Desplegable titulo={<Box component="b" data-t="anotar-dia" sx={{ fontSize: TAMANO.base }}>{'📋 Lo de cada día · ' + llenas + ' de ' + piezas.length}</Box>} sx={{ my: '8px' }}>
      <Box sx={{ display: 'grid', minWidth: 0 }}>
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
        <Fila titulo={'🌙 Sueño' + (h != null ? ': ' + f1(h) + ' h' : '')}>
          <Box sx={{ display: 'grid', gap: '10px', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', minWidth: 0 }}>
            <Hora etiqueta="Me acosté" valor={s.acoste} porDefecto="23:00" accion="sueno" datos={{ f: hoy, k: 'acoste' }} siempre={horasDeSiempre(noches.map((x: Fin) => x.acoste))} />
            <Hora etiqueta="Me levanté" valor={s.levante} porDefecto="06:00" accion="sueno" datos={{ f: hoy, k: 'levante' }} siempre={horasDeSiempre(noches.map((x: Fin) => x.levante))} />
          </Box>
          <Box component="small" sx={{ color: 'text.secondary' }}>¿Cómo dormiste? (1 = muy mal · 5 = excelente)</Box>
          {escala(5, s.calidad, (v) => ({ 'data-accion': 'sueno-calidad', 'data-f': hoy, 'data-v': v }), 'Calidad del sueño')}
        </Fila>
        <Fila titulo="😊 Ánimo y energía">
          <Opciones nombre="Ánimo de hoy" activa={a.animo ? String(a.animo) : null} opciones={caras} datos={(v) => ({ 'data-accion': 'animo', 'data-f': hoy, 'data-k': 'animo', 'data-v': v })} envolver />
          <Box component="small" sx={{ color: 'text.secondary' }}>Energía (1 = sin pila · 5 = a tope)</Box>
          {escala(5, a.energia, (v) => ({ 'data-accion': 'animo', 'data-f': hoy, 'data-k': 'energia', 'data-v': v }), 'Energía de hoy')}
        </Fila>
        <Fila titulo="🤕 Molestias y dolor">
          {planes.length ? planes.map((p) => (
            <Box key={p.zona} role="group" data-t="anotar-dolor" aria-label={'¿Cómo amaneció ' + tituloZona(p.zona) + '?'} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', minWidth: 0, fontSize: TAMANO.nota, color: 'text.secondary' }}>
              <Box component="span" sx={{ minWidth: 0, flexBasis: '100%' }}>{'🌅 ¿Cómo amaneció ' + tituloZona(p.zona) + '? (0 = nada · 10 = mucho)'}</Box>
              {Array.from({ length: 11 }, (_, n) => {
                const si = dm[p.zona] === n;
                return <Chip key={n} clickable size="small" aria-pressed={si} aria-label={'Dolor ' + n + ' de 10'} label={n} color={si ? (n >= 6 ? 'error' : n > 3 ? 'warning' : 'success') : 'default'} variant={si ? 'filled' : 'outlined'}
                  onClick={() => accion('dolor-manana', { zona: p.zona, v: n })} sx={{ minWidth: 40, minHeight: 40 }} />;
              })}
            </Box>
          )) : <Box component="small" sx={{ color: 'text.secondary', minWidth: 0 }}>Sin plan de cuidado activo. Si algo te duele al entrenar, márcalo con 🤕 en el ejercicio del día; si sigue, arma el plan en Gym.</Box>}
          <Button color="secondary" href="#gym" sx={{ justifySelf: 'start', minHeight: 44 }}>Ver dolor y plan de cuidado →</Button>
        </Fila>
        {habitos.length ? (
          <Fila titulo={'✅ Hábitos: ' + habitos.filter((x) => marcados[x.id]).length + ' de ' + habitos.length}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', minWidth: 0 }}>
              {habitos.map((x) => {
                const si = !!marcados[x.id];
                return <Chip key={x.id} clickable data-accion="marcar" data-id={x.id} aria-pressed={si} label={(si ? '✓ ' : '') + x.nombre} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'}
                  sx={{ minHeight: 44, maxWidth: '100%', '& .MuiChip-label': { whiteSpace: 'normal', overflowWrap: 'anywhere' } }} />;
              })}
            </Box>
          </Fila>
        ) : null}
      </Box>
    </Desplegable>
  );
}

// 🏍️ Km del odómetro de hoy, por vehículo (misma acción y mismo campo que en Recordatorios)
export function Kilometraje({ est }: { est: Fin }) {
  const vs = (((est.recordatorios || {}).vehiculos) || []) as Fin[];
  if (!vs.length) return null;
  return (
    <>
      {vs.map((v) => {
        const actual = kmActual(v.km) as number | null;
        return (
          <Fila key={v.id} titulo={v.icono + ' ' + v.nombre + ': ' + (actual != null ? actual.toLocaleString('es-CO') + ' km' : 'sin km')}>
            <Campo etiqueta="Km del odómetro hoy" inputMode="numeric" data-cambio="rec-km" data-v={v.id} data-t="anotar-km" enterKeyHint="done"
              onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); ev.currentTarget.blur(); } }} defaultValue="" placeholder={String(actual ?? 'km')} />
          </Fila>
        );
      })}
    </>
  );
}
