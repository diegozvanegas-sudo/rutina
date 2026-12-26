// 🎯 Metas grandes: hasta 3 metas de meses con su avance y un paso por semana. En 🌱 Mi vida la tarjeta completa
// (crear, actualizar el número, el paso, lograda, borrar); en Hoy solo el paso de esta semana (y el domingo, el de la que
// viene). Lógica en src/metas-grandes.js; acciones meta-g-* en src/vistas/mivida.js.
import type { ReactNode } from 'react';
import { Box, Button, ButtonBase, Chip, Link } from '@mui/material';
import { iso, fechaCorta, sumarDias } from '../../fechas.js';
import { AREAS_META, MAX_METAS, iconoArea, metasGrandes, activas, avance, tiempo, ritmo, diasQuedan, semanaDePaso, esDomingo, pasoDe, constancia, pasosDeHoy } from '../../metas-grandes.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Campo, CampoLista } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { Nota } from '../ui/Textos';
import { Avance } from '../ui/Varios';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const mil = (n: number | null) => (n == null ? '—' : n.toLocaleString('es-CO'));
const conUnidad = (n: number | null, u: string) => mil(n) + (u ? ' ' + u : '');
const RITMO: Record<string, [string, string]> = {
  'a tiempo': ['✓ A tiempo', 'success.main'], atrasada: ['⚠️ Atrasada', 'warning.main'], vencida: ['⏰ Venció', 'error.main'], lograda: ['🏆 Lograda', 'success.main'],
};

// El paso de una semana: escribirlo y marcarlo (✓). lunes: la semana; etiqueta: "Paso de esta semana" o "de la próxima"
function Paso({ m, lunes, etiqueta, marcar = true }: { m: Fin; lunes: string; etiqueta: string; marcar?: boolean }) {
  const p = pasoDe(m, lunes) as Fin, hecho = !!(p && p.hecho);
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: marcar ? 'minmax(0,1fr) auto' : '1fr', gap: '8px', alignItems: 'end' }}>
      <Campo key={m.id + lunes} etiqueta={etiqueta} data-cambio="meta-g-paso" data-id={m.id} data-l={lunes} defaultValue={(p && p.texto) || ''} placeholder="Una cosa concreta que puedas terminar esta semana" />
      {marcar ? <Button data-accion="meta-g-marcar" data-id={m.id} data-l={lunes} aria-pressed={hecho} aria-label={(hecho ? 'Desmarcar' : 'Marcar hecho') + ' el paso de ' + m.texto}
        color={hecho ? 'success' : 'secondary'} sx={{ minWidth: 48, minHeight: 48, mb: '2px' }}>{hecho ? '✓' : '○'}</Button> : null}
    </Box>
  );
}

function Fila({ m, hoy }: { m: Fin; hoy: string }) {
  const a = avance(m) as number | null, t = tiempo(m, hoy) as number | null, r = ritmo(m, hoy) as string | null, q = diasQuedan(m, hoy) as number | null;
  const lunes = semanaDePaso(hoy), c = constancia(m, hoy) as Fin, rr = r ? RITMO[r] : null;
  return (
    <Box component="li" data-meta-g={m.id}>
      <Desplegable titulo={<Box component="span" sx={{ display: 'flex', gap: '8px', alignItems: 'baseline', minWidth: 0 }}>
        <Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.lograda ? '🏆' : iconoArea(m.area)} {m.texto}</Box>
        {a != null ? <Box component="small" sx={{ flexShrink: 0, color: rr ? rr[1] : 'text.secondary', fontWeight: 700 }}>{Math.round(a * 100)} %</Box> : null}
      </Box>}>
        <Box sx={{ display: 'grid', gap: '8px', pt: '4px' }}>
          {a != null ? <Box>
            <Avance parte={a} />
            <Nota sx={{ m: 0 }}>{conUnidad(m.actual, m.unidad)} de {conUnidad(m.objetivo, m.unidad)} (empezaste en {conUnidad(m.inicio, m.unidad)}){t != null ? ' · pasó el ' + Math.round(t * 100) + ' % del tiempo' : ''}</Nota>
          </Box> : null}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            {rr ? <Chip size="small" label={rr[0]} sx={{ fontWeight: 700, color: rr[1], bgcolor: tokens.surface2 }} /> : null}
            {m.limite ? <Nota sx={{ m: 0 }}>Hasta el {fechaCorta(m.limite)}{q != null && q >= 0 ? ' · faltan ' + q + (q === 1 ? ' día' : ' días') : ''}</Nota> : null}
            {c.total ? <Nota sx={{ m: 0 }}>{m.limite ? '· ' : ''}Pasos hechos: {c.hechas} de {c.total} semanas</Nota> : null}
          </Box>
          {r === 'atrasada' ? <Nota sx={{ m: 0 }}>Vas detrás del calendario: haz el paso de esta semana un poco más grande, o mueve la fecha si era muy corta.</Nota> : null}
          {!m.lograda ? <>
            {m.objetivo != null ? <Campo key={'act' + m.id + m.actual} etiqueta={'¿Cuánto llevas hoy?' + (m.unidad ? ' (' + m.unidad + ')' : '')} inputMode="decimal" data-cambio="meta-g-actual" data-id={m.id} defaultValue={m.actual == null ? '' : mil(m.actual)} /> : null}
            <Paso m={m} lunes={lunes} etiqueta="👣 Paso de esta semana" />
            {esDomingo(hoy) ? <Paso m={m} lunes={sumarDias(lunes, 7)} etiqueta="👣 Paso de la semana que viene" marcar={false} /> : null}
          </> : <Nota sx={{ m: 0 }}>La lograste el {fechaCorta(m.lograda)}. 🏆</Nota>}
          <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Button variant="text" data-accion="meta-g-lograda" data-id={m.id} sx={{ fontWeight: 400, fontSize: TAMANO.nota }}>{m.lograda ? '↺ No la he logrado' : '🏆 La logré'}</Button>
            <Button variant="text" data-accion="meta-g-borrar" data-id={m.id} sx={{ color: 'text.secondary', fontWeight: 400, fontSize: TAMANO.nota }}>🗑 Borrar</Button>
          </Box>
        </Box>
      </Desplegable>
    </Box>
  );
}

export function MetasGrandes({ e, Plegable }: { e: Fin; Plegable: (p: { titulo: string; lado?: ReactNode; children: ReactNode }) => ReactNode }) {
  const hoy = iso(), todas = metasGrandes(e) as Fin[], act = activas(e) as Fin[], logradas = todas.filter((m) => m.lograda);
  const sinPaso = act.filter((m) => !pasoDe(m, semanaDePaso(hoy))).length;
  return (
    <Plegable titulo="🎯 Metas grandes" lado={act.length ? <Chip size="small" label={sinPaso ? sinPaso + ' sin paso' : act.length + ' / ' + MAX_METAS} sx={sinPaso ? { bgcolor: tokens.amarilloFondo, color: 'warning.main', fontWeight: 700 } : { fontWeight: 700 }} /> : null}>
      <Nota sx={{ mt: 0 }}>Máximo {MAX_METAS} metas de meses (plata, cuerpo, carrera) y <b>un paso por semana</b> para cada una. El domingo eliges el de la semana que viene; en Hoy lo marcas cuando lo hagas.</Nota>
      {act.length || logradas.length ? <Box component="ul" sx={{ listStyle: 'none', m: '8px 0', p: 0, display: 'grid', gap: '8px', '& > li': { p: '8px 12px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2 } }}>
        {[...act, ...logradas].map((m) => <Fila key={m.id} m={m} hoy={hoy} />)}
      </Box> : null}
      {act.length < MAX_METAS ? <Box data-meta-g-nueva="" key={'nueva' + todas.length} sx={{ display: 'grid', gap: '8px', mt: '8px', p: '10px 12px', borderRadius: ESQUINA.boton, border: '1px dashed', borderColor: 'divider' }}>
        <Box component="b">＋ Nueva meta</Box>
        <CampoLista etiqueta="Área" name="area" defaultValue={AREAS_META[act.length] ? AREAS_META[act.length][0] : 'otra'} opciones={AREAS_META.map(([k, i, n]) => [k, i + ' ' + n] as [string, string])} />
        <Campo etiqueta="¿Qué quieres lograr?" name="texto" placeholder="Ej.: ahorrar 5 millones para el colchón" />
        <Campo etiqueta="¿Para cuándo?" name="limite" type="date" />
        <Box sx={{ display: 'grid', gap: '8px', gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
          <Campo etiqueta="Hoy estás en" name="inicio" inputMode="decimal" placeholder="0" />
          <Campo etiqueta="La meta" name="objetivo" inputMode="decimal" placeholder="5.000.000" />
          <Campo etiqueta="Unidad" name="unidad" placeholder="$, kg…" />
        </Box>
        <Nota sx={{ m: 0 }}>El número es opcional: con él ves el avance y si vas a tiempo.</Nota>
        <Button data-accion="meta-g-agregar" sx={{ justifySelf: 'start' }}>Guardar meta</Button>
      </Box> : <Nota sx={{ mb: 0 }}>Ya tienes {MAX_METAS}: para agregar otra, termina o borra una.</Nota>}
    </Plegable>
  );
}

// En Hoy: una fila por meta con el paso de esta semana y ✓ (null si no hay metas)
export function MetasGrandesHoy({ e, Tarjeta }: { e: Fin; Tarjeta: (p: { titulo?: string; lado?: ReactNode; children: ReactNode }) => ReactNode }) {
  const hoy = iso(), l = pasosDeHoy(hoy, e) as Fin[];
  if (!l.length) return null;
  const hechos = l.filter((x) => x.paso && x.paso.hecho).length;
  return (
    <Tarjeta titulo="🎯 Metas grandes" lado={<Link href="#vida" sx={{ fontSize: TAMANO.nota, color: 'text.secondary' }}>{hechos} / {l.length} esta semana</Link>}>
      <Box sx={{ display: 'grid', gap: '8px' }} data-t="metas-grandes-hoy">
        {l.map(({ m, lunes, paso, proxima, pasoProxima }) => {
          const hecho = !!(paso && paso.hecho), a = avance(m) as number | null;
          return (
            <Box key={m.id} sx={{ display: 'grid', gap: '6px' }}>
              {paso ? <ButtonBase data-accion="meta-g-marcar" data-id={m.id} data-l={lunes} aria-pressed={hecho}
                sx={{ display: 'grid', gridTemplateColumns: '28px minmax(0,1fr)', gap: '8px', alignItems: 'center', textAlign: 'left', minHeight: 48, p: '6px 10px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2, font: 'inherit', color: 'text.primary' }}>
                <Box component="span" sx={{ fontSize: TAMANO.cifra, color: hecho ? 'success.main' : 'text.secondary' }}>{hecho ? '✓' : '○'}</Box>
                <Box component="span" sx={{ minWidth: 0 }}>
                  <Box component="span" sx={{ display: 'block', textDecoration: hecho ? 'line-through' : 'none', color: hecho ? 'text.secondary' : 'text.primary' }}>{paso.texto}</Box>
                  <Box component="small" sx={{ color: 'text.secondary' }}>{iconoArea(m.area)} {m.texto}{a != null ? ' · ' + Math.round(a * 100) + ' %' : ''}</Box>
                </Box>
              </ButtonBase> : <Campo key={m.id + lunes} etiqueta={<>{iconoArea(m.area)} {m.texto}: ¿cuál es el paso de esta semana?</>} data-cambio="meta-g-paso" data-id={m.id} data-l={lunes} placeholder="Una cosa concreta que termines esta semana" />}
              {proxima ? <Campo key={m.id + proxima} etiqueta="👣 Domingo: el paso de la semana que viene" data-cambio="meta-g-paso" data-id={m.id} data-l={proxima} defaultValue={(pasoProxima && pasoProxima.texto) || ''} placeholder="Lo eliges hoy, lo haces desde el lunes" /> : null}
            </Box>
          );
        })}
      </Box>
    </Tarjeta>
  );
}
