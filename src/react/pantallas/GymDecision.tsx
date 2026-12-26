// 🎯 La decisión de cada fila del Gym (src/decision-gym.js): qué hacer hoy, con cuánto y por qué, en una tarjeta.
// Icono + texto (nunca solo color), una línea con el porqué y «Ver por qué» plegado con los factores, la confianza y el
// plan B. «Usar este peso» lo pone en el campo; el campo se sigue pudiendo cambiar a mano. corta: la versión del modo Entrenando.
// directo: solo la orden de hoy. El porqué se abre con «Ver por qué». Si la máquina no da más, la línea corta sigue a la vista.
import { useState } from 'react';
import { Box, Button, ButtonBase } from '@mui/material';
import { formatoPeso } from '../../gym.js';
import { reloj } from '../../fechas.js';
import { accion } from '../acciones';
import { tokens, TAMANO, ESQUINA } from '../tema';

type Fin = any; // eslint-disable-line @typescript-eslint/no-explicit-any

// Color por acción: verde sube, azul suma reps o mantén, amarillo/naranja atención, rojo baja, morado descarga, gris sin datos
const COLOR: Record<string, { c: string; bg: string }> = {
  sube: { c: 'success.main', bg: tokens.subeFondo }, reps: { c: 'info.main', bg: tokens.azulFondo }, mantener: { c: 'info.main', bg: tokens.azulFondo },
  atencion: { c: 'warning.main', bg: tokens.amarilloFondo }, baja: { c: 'error.main', bg: tokens.rojoFondo }, cuidado: { c: 'warning.main', bg: tokens.amarilloFondo },
  vuelta: { c: 'warning.main', bg: tokens.amarilloFondo }, descarga: { c: tokens.moradoInk, bg: tokens.moradoFondo }, sinDatos: { c: 'text.secondary', bg: 'transparent' },
};
const CONFIANZA: Record<string, string> = { alta: '🟢 Confianza alta', media: '🟡 Confianza media', baja: '⚪ Confianza baja (pocos datos)' };

// usar: mostrar «Usar» (solo antes de la primera serie: el peso es uno para todas las series del ejercicio)
export function GymDecision({ d, clave, pesoAnotado, corta = false, usar = true, directo = false }: { d: Fin; clave: string; pesoAnotado?: number | null; corta?: boolean; usar?: boolean; directo?: boolean }) {
  const [abierto, abrir] = useState(false);
  if (!d) return null;
  const col = COLOR[d.accion] || COLOR.sinDatos, u = d.unidad || 'kg';
  const dif = !directo && d.diferencia ? (d.diferencia > 0 ? '+' : '−') + formatoPeso(Math.abs(d.diferencia)) + ' ' + u + (d.pct ? ' (' + (d.pct > 0 ? '+' : '−') + String(Math.abs(d.pct)).replace('.', ',') + ' %)' : '') : '';
  const porqueALaVista = !!d.porque && (!directo || !!d.topeMaquina);
  const yaPuesto = pesoAnotado != null && d.peso != null && Math.abs(pesoAnotado - d.peso) < 0.01;
  return (
    <Box data-t="decision" data-decision={d.accion} data-confianza={d.confianza}
      sx={{ display: 'grid', gap: '4px', p: '8px 10px', borderRadius: ESQUINA.campo, border: '1px solid', borderColor: 'divider', bgcolor: col.bg, fontSize: TAMANO.nota }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 8px' }}>
        <Box component="b" sx={{ color: col.c, textTransform: 'uppercase', fontSize: TAMANO.chica, letterSpacing: '.02em' }}>{d.icono} {d.titulo}{d.accion === 'atencion' && d.sinAvanzar ? ': ' + d.sinAvanzar + ' entrenos' : ''}</Box>
        {d.texto ? <Box component="b" sx={{ color: 'text.primary' }}>Hoy: {d.texto}</Box> : null}
        {dif ? <Box component="span" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>{dif}</Box> : null}
      </Box>
      {d.topeMaquina ? (
        <Box data-t="plan-b" sx={{ overflowWrap: 'anywhere', minWidth: 0 }}>
          <Box component="b" sx={{ display: 'block' }}>Plan B</Box>
          <Box component="span" sx={{ display: 'block' }}>{d.porque}</Box>
          {!directo && d.planB ? <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{d.planB}</Box> : null}
        </Box>
      ) : porqueALaVista ? <Box component="small" data-t="decision-porque" sx={{ color: 'text.secondary', display: 'block', overflowWrap: 'anywhere', minWidth: 0 }}>{d.porque}</Box> : null}
      {d.preguntaTope != null ? (
        <Box role="group" data-t="tope-maquina" aria-label="¿La máquina tiene más peso?" sx={{ display: 'grid', gap: '6px', minWidth: 0 }}>
          <Box component="span" sx={{ overflowWrap: 'anywhere', minWidth: 0 }}>¿La máquina tiene más de {formatoPeso(d.preguntaTope)} {u}?</Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Button size="small" variant="outlined" data-t="tope-si" onClick={() => accion('gym-tope', { fila: clave, v: 'si' })} sx={{ minHeight: 44 }}>Sí, hay más</Button>
            <Button size="small" variant="contained" data-t="tope-no" onClick={() => accion('gym-tope', { fila: clave, v: 'no', peso: d.preguntaTope, unidad: u })} sx={{ minHeight: 44, whiteSpace: 'normal', lineHeight: 1.2, overflowWrap: 'anywhere' }}>La máquina no tiene más peso</Button>
          </Box>
        </Box>
      ) : null}
      {d.opcionTope != null ? (
        <Button fullWidth data-t="tope-opcion" variant="contained" onClick={() => accion('gym-tope', { fila: clave, v: 'no', peso: d.opcionTope, unidad: u })}
          sx={{ minHeight: 44, whiteSpace: 'normal', lineHeight: 1.2, overflowWrap: 'anywhere' }}>La máquina no tiene más peso</Button>
      ) : null}
      {!corta && !directo && d.sinDolor ? <Box component="small" data-t="sin-dolor" sx={{ display: 'block', color: 'success.main' }}>🩹 Último peso sin dolor: <b>{formatoPeso(d.sinDolor.peso)} {u} × {d.sinDolor.reps}</b></Box> : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px' }}>
        {usar && d.peso != null && !yaPuesto && !d.corporal && d.preguntaTope == null ? (
          <Button size="small" variant="outlined" data-t="usar-meta" onClick={() => accion('gym-usar-meta', { fila: clave, peso: d.peso, unidad: u })} sx={{ minHeight: 44 }}>Usar {formatoPeso(d.peso)} {u}</Button>
        ) : null}
        {d.topeMaquina ? (
          <Button size="small" variant="text" data-t="tope-si" onClick={() => accion('gym-tope', { fila: clave, v: 'si' })} sx={{ minHeight: 44, justifyContent: 'flex-start', overflowWrap: 'anywhere' }}>Sí tiene más peso</Button>
        ) : null}
        {!corta ? (
          <ButtonBase aria-expanded={abierto} onClick={() => abrir(!abierto)} sx={{ minHeight: 40, px: '4px', color: 'primary.main', fontSize: TAMANO.chica, fontWeight: 700 }}>{abierto ? '▾' : '▸'} Ver por qué</ButtonBase>
        ) : null}
        {directo ? null : <Box component="span" sx={{ color: 'text.secondary', fontSize: TAMANO.mini }}>RIR {d.rir.min}-{d.rir.max}{d.descanso ? ' · descanso ' + reloj(d.descanso) : ''}</Box>}
      </Box>
      {abierto && !corta ? (
        <Box data-t="decision-detalle" component="ul" sx={{ m: 0, pl: '18px', fontSize: TAMANO.chica, color: 'text.secondary', display: 'grid', gap: '2px' }}>
          {directo && d.porque && !d.topeMaquina ? <li data-t="decision-porque">{d.porque}</li> : null}
          {(d.factores as string[]).map((x) => <li key={x}>{x}</li>)}
          <li>{CONFIANZA[d.confianza]}</li>
          {d.planB ? <li><b>Plan B:</b> {d.planB}</li> : null}
        </Box>
      ) : null}
    </Box>
  );
}

// 🔁 Tras cada serie: qué hacer en la siguiente (siguienteSerie)
export function SiguienteSerie({ s }: { s: Fin }) {
  if (!s) return null;
  return (
    <Box data-t="siguiente-serie" data-tipo={s.tipo} sx={{ fontSize: TAMANO.nota, p: '6px 10px', borderRadius: ESQUINA.campo, bgcolor: s.tipo === 'mas' ? tokens.subeFondo : tokens.amarilloFondo }}>
      {s.icono} {s.texto}
    </Box>
  );
}
