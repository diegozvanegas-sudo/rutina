// 📋 Resumen de la semana del gym (en 📊 Resumen): totales, cada ejercicio en una fila (cómo le fue contra la semana
// anterior) y, al tocarla, lo de antes y qué hacer la próxima vez; «📋 Copiar» lo deja listo para WhatsApp.
// La lógica está en src/resumen-semana-gym.js
import { useState } from 'react';
import { Box, Button, ButtonBase } from '@mui/material';
import { esDescarga, filaDe } from '../../descarga.js';
import { semanaMiniGym } from '../../minicut-gym.js';
import { extrasDeSemana, rutinaConExtras } from '../../dia-extra.js';
import { formatoPeso } from '../../gym.js';
import { copiarTexto } from '../../ui.js';
import { resumenSemanaGym, textoResumen, lineaPeso, CAMBIOS } from '../../resumen-semana-gym.js';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { tokens, TAMANO, ESQUINA } from '../tema';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;

const Ficha = ({ n, t }: { n: string | number; t: string }) => (
  <Box sx={{ display: 'grid', textAlign: 'center', p: '8px 4px', borderRadius: ESQUINA.campo, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider' }}>
    <Box component="b" sx={{ fontSize: TAMANO.destacado }}>{n}</Box><Box component="small" sx={{ fontSize: TAMANO.mini, color: 'text.secondary' }}>{t}</Box>
  </Box>
);

function Fila({ x }: { x: Fin }) {
  const [abierta, abrir] = useState(false), c = x.cambio === 'descarga' ? { icono: '🔻', texto: 'Descarga' } : (CAMBIOS as Fin)[x.cambio];
  return (
    <Box sx={{ minWidth: 0, borderTop: '1px solid', borderColor: 'divider', '&:first-of-type': { borderTop: 0 } }}>
      <ButtonBase onClick={() => abrir(!abierta)} aria-expanded={abierta} aria-label={x.nombre + ': ' + (c ? c.texto : '')}
        sx={{ display: 'flex', width: '100%', gap: '8px', alignItems: 'center', textAlign: 'left', font: 'inherit', fontSize: TAMANO.nota, minHeight: 44, p: '6px 4px' }}>
        <Box component="span" title={c ? c.texto : ''} sx={{ width: 22, textAlign: 'center' }}>{c ? c.icono : ''}</Box>
        <Box component="span" sx={{ flex: 1, minWidth: 0, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.nombre}{x.tipo ? <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}> · {x.tipo}</Box> : null}{x.record ? ' 🏆' : ''}</Box>
        <Box component="span" sx={{ flexShrink: 0, whiteSpace: 'nowrap', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{lineaPeso(x)}</Box>
      </ButtonBase>
      {abierta ? (
        <Box sx={{ display: 'grid', gap: '4px', p: '0 4px 10px 34px', fontSize: TAMANO.nota }}>
          <span>{c ? c.texto : ''}{x.antes ? ' · antes ' + formatoPeso(x.antes.peso) + ' ' + x.unidad + ' × ' + x.antes.reps + ' (mejor serie)' : ''}</span>
          {x.entrenosIgual >= 2 ? <Box component="span" sx={{ color: 'text.secondary' }}>Llevas {x.entrenosIgual} entrenos con {formatoPeso(x.peso)} {x.unidad}.</Box> : null}
          {x.proxima ? <Box sx={{ p: '6px 8px', borderRadius: ESQUINA.chico, bgcolor: x.proxima.tipo === 'sube' ? tokens.subeFondo : 'background.default', borderLeft: '3px solid', borderLeftColor: x.proxima.tipo === 'sube' ? tokens.azul : x.proxima.tipo === 'baja' ? tokens.amarillo : 'divider' }}>
            <b>Próxima:</b> {x.proxima.icono} {x.proxima.texto}
          </Box> : null}
        </Box>
      ) : null}
    </Box>
  );
}

export function ResumenSemanaGym({ estado, sem }: { estado: Fin; sem: number }) {
  const r = (resumenSemanaGym as Fin)({ rutina: [...estado.rutina, ...extrasDeSemana(estado, sem)], todas: rutinaConExtras(estado), semanas: estado.semanas || {}, sem, esDescarga: (n: number) => esDescarga(n, estado), filaEn: (f: Fin) => filaDe(f, sem, estado) }) as Fin;
  return (
    <TarjetaPlegable vista="gym" clave="📋 Resumen de la semana" titulo={'📋 Resumen de la semana ' + sem}>
      {!r.filas.length ? <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>Esta semana todavía no tiene series anotadas.</Box> : (
        <Box data-t="resumen-semana" sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px' }}>
          {r.descarga ? <Box sx={{ fontSize: TAMANO.nota }}>🔻 Fue semana de descarga: menos series a propósito, no se compara con la anterior.</Box> : null}
          {!r.descarga && semanaMiniGym(sem, estado) ? <Box data-t="resumen-mini" sx={{ fontSize: TAMANO.nota }}>⚡ Semana de minicut: menos series a propósito. Mantener el peso ya es ganar.</Box> : null}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            <Ficha n={r.series} t="series" />
            <Ficha n={r.kg.toLocaleString('es-CO')} t="kg movidos" />
            <Ficha n={r.descarga ? '—' : r.mejoran + '/' + r.filas.length} t="mejoran" />
            <Ficha n={r.suben} t="suben la próxima" />
          </Box>
          {!r.descarga && (r.empeoran || r.records) ? (
            <Box sx={{ fontSize: TAMANO.nota }}>{r.records ? '🏆 ' + r.records + ' récord' + (r.records > 1 ? 's' : '') + '. ' : ''}{r.empeoran ? '🔽 ' + r.empeoran + ' bajaron: mira el sueño, la comida y el fútbol de esa semana.' : ''}</Box>
          ) : null}
          <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>Toca un ejercicio para ver lo de antes y qué hacer la próxima vez. Sube solo cuando todas las series lleguen al tope del rango, un salto a la vez.</Box>
          <Box sx={{ minWidth: 0 }}>{r.filas.map((x: Fin) => <Fila key={x.id} x={x} />)}</Box>
          <Button color="secondary" onClick={() => copiarTexto(textoResumen(r), '📋 Resumen copiado')} sx={{ minHeight: 44 }}>📋 Copiar el resumen</Button>
        </Box>
      )}
    </TarjetaPlegable>
  );
}
