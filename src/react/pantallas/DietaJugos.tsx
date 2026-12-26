// 🥤 Jugos (Dieta): 10 mezclas de redes con ingredientes, preparación y lo que de verdad hacen. Filtro por cuándo tomarlas
// y una fila por jugo que se abre al tocarla. Los datos están en src/jugos.js; no se guarda nada.
import { useState } from 'react';
import { Box, ButtonBase, Card, Chip, Collapse } from '@mui/material';
import { JUGOS, MOMENTOS, EVIDENCIA, jugosPara } from '../../jugos.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Nota } from '../ui/Textos';
import { Flecha } from '../ui/Flecha';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const CAJA = { p: '10px 12px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2, display: 'grid', gap: '4px' } as const;
const chip = (si: boolean) => ({ clickable: true, 'aria-pressed': si, color: si ? 'primary' as const : 'default' as const, variant: si ? 'filled' as const : 'outlined' as const, sx: { minHeight: 40, fontSize: TAMANO.media } });
const momentoDe = (id: string) => MOMENTOS.find((m) => m.id === id);

function Detalle({ j }: { j: Fin }) {
  const ev = (EVIDENCIA as Fin)[j.evidencia];
  return (
    <Box data-t="jugo-detalle" sx={{ display: 'grid', gap: '8px', p: '4px 0 12px' }}>
      <Box sx={CAJA}>
        <b>🧺 Ingredientes</b>
        <Box component="ul" sx={{ m: 0, pl: '20px' }}>{j.ingredientes.map((x: string) => <li key={x}>{x}</li>)}</Box>
        <span>{j.preparacion} · ~{j.kcal} kcal</span>
      </Box>
      <Box sx={CAJA}><b>{ev.icono} Para qué sirve ({ev.nombre.toLowerCase()})</b><span>{j.sirve}</span></Box>
      <Box sx={CAJA}><b>🕐 Cuándo</b><span>{j.cuando}</span></Box>
      <Box sx={CAJA}><b>⚠️ Ojo</b><span>{j.ojo}</span></Box>
      <Nota sx={{ m: 0 }}>📱 Lo que promete la imagen: {j.promesa}</Nota>
    </Box>
  );
}

export function Jugos() {
  const [momento, ponerMomento] = useState('todos'), [abierto, ponerAbierto] = useState<string | null>(null);
  const lista = jugosPara(momento) as Fin[];
  return (
    <Card component="section" data-t="jugos" sx={{ mb: '14px' }}>
      <Box component="h2" sx={{ m: '0 0 4px', fontSize: TAMANO.destacado }}>🥤 Jugos</Box>
      <Nota sx={{ mt: 0 }}>{JUGOS.length} mezclas de redes con lo que de verdad hacen. Ninguna sube la testosterona por sí sola: eso lo hacen dormir bien, entrenar, comer suficiente y no tener grasa de más.</Nota>
      <Box role="group" aria-label="Cuándo tomarlo" sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mb: '10px' }}>
        <Chip label="Todos" onClick={() => ponerMomento('todos')} {...chip(momento === 'todos')} />
        {MOMENTOS.map((m) => <Chip key={m.id} label={m.icono + ' ' + m.nombre} onClick={() => ponerMomento(m.id)} {...chip(momento === m.id)} />)}
      </Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {lista.map((j) => {
          const si = abierto === j.id, ev = (EVIDENCIA as Fin)[j.evidencia];
          return (
            <Box component="li" key={j.id} data-jugo={j.id} sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
              <ButtonBase onClick={() => ponerAbierto(si ? null : j.id)} aria-expanded={si} sx={{ width: '100%', minHeight: 48, py: '8px', display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left', justifyContent: 'flex-start' }}>
                <Box component="span" aria-hidden sx={{ fontSize: TAMANO.cifraGrande }}>{j.icono}</Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ fontWeight: 600 }}>{j.nombre}</Box>
                  <Box sx={{ fontSize: TAMANO.chica, color: 'text.secondary' }}>{ev.icono} {ev.nombre} · {j.momentos.map((m: string) => momentoDe(m)?.icono).join(' ')} {momentoDe(j.momentos[0])?.nombre}</Box>
                </Box>
                <Flecha abierta={si} />
              </ButtonBase>
              <Collapse in={si} unmountOnExit><Detalle j={j} /></Collapse>
            </Box>
          );
        })}
      </Box>
    </Card>
  );
}
