// 🗺️ Mapa muscular de la semana (📈 Progreso): frente y espalda en SVG, cada zona coloreada por cómo van sus series
// (src/mapa-musculos.js + src/revision-gym.js). Tocar una zona muestra sus series y el rango; la leyenda dice el estado
// con texto (nunca solo color) y «Ver datos» trae la tabla.
import { TAMANO, ESQUINA } from '../tema';
import { useState } from 'react';
import { Box, useTheme } from '@mui/material';
import { ZONAS, SILUETA, mapaSemana } from '../../mapa-musculos.js';
import { TablaDatos } from './Graficos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
// [estado, texto, color del tema]
const ESTADOS: [string, string, 'warning' | 'info' | 'primary' | 'error'][] = [['corto', 'Te faltan', 'warning'], ['va', 'Vas bien', 'info'], ['listo', 'En rango', 'primary'], ['pasado', 'Te pasaste', 'error']];
const PALETA = Object.fromEntries(ESTADOS.map(([k, , c]) => [k, c])), NOMBRE = Object.fromEntries(ESTADOS.map(([k, t]) => [k, t]));

function Forma({ f, ...props }: { f: Fin[] } & Record<string, unknown>) {
  return f[0] === 'r' ? <rect x={f[1]} y={f[2]} width={f[3]} height={f[4]} rx={f[5]} {...props} /> : <ellipse cx={f[1]} cy={f[2]} rx={f[3]} ry={f[4]} {...props} />;
}

function Figura({ vista, zonas, elegida, elegir }: { vista: string; zonas: Fin; elegida: string | null; elegir: (z: string) => void }) {
  const t = useTheme() as Fin;
  return (
    <Box component="figure" sx={{ m: 0, display: 'grid', justifyItems: 'center', gap: '2px' }}>
      <svg viewBox="0 0 100 210" width="100%" style={{ maxWidth: 150, display: 'block' }} aria-label={'Cuerpo de ' + vista}>
        {SILUETA.map((f, i) => <Forma key={i} f={f} fill="currentColor" fillOpacity={0.12} />)}
        {Object.entries(ZONAS).map(([id, z]: [string, Fin]) => {
          const formas = z.formas.filter((f: Fin[]) => f[0] === vista);
          if (!formas.length) return null;
          const x = zonas[id], color = x ? t.palette[PALETA[x.estado]].main : null, si = elegida === id;
          return (
            <g key={id} role={x ? 'button' : undefined} tabIndex={x ? 0 : undefined} data-zona={id} data-estado={x ? x.estado : 'sin'}
              aria-label={x ? z.nombre + ': ' + x.hechas + ' de ' + x.plan + ' series, ' + NOMBRE[x.estado].toLowerCase() : undefined}
              onClick={x ? () => elegir(id) : undefined} onKeyDown={x ? (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); elegir(id); } } : undefined}
              style={{ cursor: x ? 'pointer' : 'default', outline: 'none' }}>
              {formas.map((f: Fin[], i: number) => <Forma key={i} f={f.slice(1)} fill={color || 'currentColor'} fillOpacity={color ? (si ? 1 : 0.78) : 0.2}
                stroke={si ? t.palette.text.primary : t.palette.background.paper} strokeWidth={si ? 1.6 : 1} />)}
            </g>
          );
        })}
      </svg>
      <Box component="figcaption" sx={{ fontSize: TAMANO.chica, color: 'text.secondary' }}>{vista === 'frente' ? 'Frente' : 'Espalda'}</Box>
    </Box>
  );
}

export function MapaMuscular({ musculos }: { musculos: Fin[] }) {
  const { zonas, otros } = mapaSemana(musculos) as Fin, [elegida, elegir] = useState<string | null>(null), x = elegida ? zonas[elegida] : null;
  if (!Object.keys(zonas).length) return <Box sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>Cuando tu rutina tenga ejercicios con su músculo, aquí ves cuáles van cortos o pasados esta semana.</Box>;
  return (
    <Box data-t="mapa-muscular" sx={{ display: 'grid', gap: '8px', color: 'text.primary' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxWidth: 360, justifySelf: 'center', width: '100%' }}>
        <Figura vista="frente" zonas={zonas} elegida={elegida} elegir={elegir} />
        <Figura vista="espalda" zonas={zonas} elegida={elegida} elegir={elegir} />
      </Box>
      <Box component="ul" aria-label="Leyenda" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: '4px 14px', justifyContent: 'center', fontSize: TAMANO.chica }}>
        {ESTADOS.map(([k, t, c]) => <Box component="li" key={k} sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Box component="span" sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: c + '.main' }} />{t}</Box>)}
      </Box>
      <Box data-t="mapa-detalle" aria-live="polite" sx={{ fontSize: TAMANO.nota, minHeight: 40, p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: 'action.hover' }}>
        {x ? <><b>{x.nombre}</b>{x.musculos.length > 1 ? ' (' + x.musculos.join(', ') + ')' : ''}: {x.hechas} de {x.plan} series · rango {x.min}-{x.max} · <b>{NOMBRE[x.estado]}</b>{x.consejos[0] ? <Box component="span" sx={{ display: 'block', color: 'text.secondary', mt: '2px' }}>{x.consejos[0]}</Box> : null}</>
          : <Box component="span" sx={{ color: 'text.secondary' }}>Toca un músculo para ver sus series. Es estimado: cada ejercicio cuenta para su músculo principal.</Box>}
      </Box>
      <TablaDatos columnas={['Músculo', 'Series', 'Rango', 'Estado']} filas={[...Object.values(zonas), ...otros.map((m: Fin) => ({ nombre: m.musculo, hechas: m.hechas, plan: m.plan, min: m.min, max: m.max, estado: m.estado }))].map((z: Fin) => [z.nombre, z.hechas + '/' + z.plan, z.min + '-' + z.max, NOMBRE[z.estado]])} />
    </Box>
  );
}
