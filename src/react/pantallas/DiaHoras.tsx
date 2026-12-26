// 🗓️ Mi día por horas (tarjeta de Hoy): lo que va ahora y lo que sigue; «Ver todo el día» muestra el resto. Tocar un bloque
// deja moverle la hora (−/＋ 15 min) o quitarlo del día. Lógica en src/dia-horas.js; acciones dia-* en src/vistas/hoy.js.
import { useState } from 'react';
import { Box, Button, ButtonBase, Chip } from '@mui/material';
import { iso } from '../../fechas.js';
import { hayFutbol, sesionesDeFecha } from '../../estado.js';
import { gymDelDia } from '../../control.js';
import { AVISOS, HORAS_AVISOS, avisosDelDia, horaCama } from '../../registro.js';
import { recordatoriosConHoraHoy } from '../../recordatorios.js';
import { diaPorHoras, indiceAhora, BLOQUES } from '../../dia-horas.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Nota } from '../ui/Textos';
import { Hora } from '../ui/Rapido';
import { Tarjeta } from './HoyTarjetas';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const VER = 4; // lo que se ve sin abrir todo el día

export function datosDelDia(e: Fin, fecha = iso()) {
  const config = e.config || {}, g = gymDelDia(fecha, e), s = (sesionesDeFecha(fecha) as Fin[])[0];
  const horas = { ...HORAS_AVISOS, ...((config.avisos || {}).horas || {}) } as Record<string, string>;
  return diaPorHoras({
    config, fecha, futbol: hayFutbol(fecha), cama: horaCama(config), partido: horas.partido,
    gym: (g === 'pendiente' || g === 'hecho') && s ? { nombre: s.nombre || '' } : null,
    avisos: (avisosDelDia(config, fecha) as Fin[]).map((a) => ({ id: a.id, hora: a.hora, icono: a.icono, nombre: ((AVISOS as Fin)[a.id] || {}).nombre || a.texto })),
    recordatorios: recordatoriosConHoraHoy(e.recordatorios, fecha),
  }) as Fin;
}

export function DiaHoras({ e, ahora = new Date() }: { e: Fin; ahora?: Date }) {
  const [todo, ponerTodo] = useState(false), [abierto, abrir] = useState<string | null>(null);
  const r = datosDelDia(e, iso(ahora)), lista = r.lista as Fin[];
  const i = indiceAhora(lista, ahora.getHours() * 60 + ahora.getMinutes()) as number;
  const desde = Math.min(i, Math.max(0, lista.length - VER)), vistos = todo ? lista : lista.slice(desde, desde + VER);
  const nombre = (k: string) => (lista.find((x) => x.k === k) || {}).nombre || ((BLOQUES as Fin)[k] || [])[1];
  return (
    <Tarjeta titulo="🗓️ Mi día por horas">
      <Box data-t="dia-horas" sx={{ display: 'grid', gap: '6px' }}>
        {(r.cruces as [string, string][]).map(([a, b]) => <Nota key={a + b} sx={{ m: 0, color: 'warning.main' }}>⚠️ Se cruzan {nombre(a)} y {nombre(b)}: toca uno para moverlo.</Nota>)}
        {i >= lista.length && !todo ? <Nota sx={{ m: 0 }}>Ya pasó todo lo de hoy: a descansar. 🛏️</Nota> : null}
        {vistos.map((x) => {
          const n = lista.indexOf(x), paso = n < i, actual = n === i, abiertoEste = abierto === x.k;
          return (
            <Box key={x.k} data-bloque={x.k} sx={{ borderRadius: ESQUINA.boton, bgcolor: actual ? tokens.brandSoft : x.tipo === 'bloque' && !paso ? tokens.surface2 : 'transparent' }}>
              <ButtonBase disabled={!x.mover} onClick={() => abrir(abiertoEste ? null : x.k)} aria-expanded={x.mover ? abiertoEste : undefined}
                sx={{ width: '100%', display: 'grid', gridTemplateColumns: '52px minmax(0,1fr) auto', gap: '8px', alignItems: 'center', textAlign: 'left', minHeight: x.tipo === 'bloque' ? 44 : 36, p: '4px 10px', font: 'inherit', color: 'text.primary' }}>
                <Box component="b" sx={{ fontVariantNumeric: 'tabular-nums', fontSize: TAMANO.media, ...(paso ? { color: 'text.secondary', fontWeight: 400 } : null) }}>{x.hora}</Box>
                <Box component="span" sx={{ minWidth: 0, fontSize: x.tipo === 'bloque' ? 16 : 14, color: x.tipo === 'bloque' && !paso ? 'text.primary' : 'text.secondary' }}>
                  {x.icono} {x.nombre}{x.fin ? <Box component="small" sx={{ color: 'text.secondary' }}> · hasta {x.fin}</Box> : null}{actual ? <Box component="small" sx={{ color: 'primary.main', fontWeight: 700 }}> · ahora</Box> : null}
                </Box>
                {x.mover ? <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>{abiertoEste ? '▴' : '✎'}</Box> : <span />}
              </ButtonBase>
              {abiertoEste ? <Box sx={{ display: 'grid', gap: '6px', p: '4px 10px 10px' }}>
                <Hora etiqueta={'Hora de: ' + x.nombre} valor={x.hora} porDefecto={x.hora} accion="dia-hora" datos={{ k: x.k }} />
                {x.k === 'futbol' || x.k === 'cama' ? <Nota sx={{ m: 0 }}>Cambia también la hora de sus avisos.</Nota> : null}
                {x.k !== 'cama' ? <Button variant="text" data-accion="dia-quitar" data-k={x.k} sx={{ justifySelf: 'start', color: 'text.secondary', fontWeight: 400, fontSize: TAMANO.nota }}>Quitar de mi día</Button> : null}
              </Box> : null}
            </Box>
          );
        })}
        {todo && r.ocultos.length ? <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <Nota sx={{ m: 0 }}>Quitados:</Nota>
          {(r.ocultos as string[]).map((k) => <Chip key={k} clickable size="small" variant="outlined" data-accion="dia-poner" data-k={k} label={'＋ ' + (BLOQUES as Fin)[k][1]} sx={{ minHeight: 36 }} />)}
        </Box> : null}
        {lista.length > VER ? <Button color="secondary" data-t="dia-todo" onClick={() => ponerTodo(!todo)} sx={{ justifySelf: 'start' }}>{todo ? 'Solo lo que sigue' : 'Todo mi día (' + lista.length + ')'}</Button> : null}
      </Box>
    </Tarjeta>
  );
}
