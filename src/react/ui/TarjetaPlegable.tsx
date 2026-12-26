// Tarjeta con título que se abre y se cierra tocando el título. Recuerda en este equipo cuáles están cerradas,
// con las mismas claves de las pantallas de antes (src/plegables.js): lo que el usuario ya tenía cerrado sigue cerrado
import { ESQUINA } from '../tema';
import { useState, type ReactNode } from 'react';
import { Box, ButtonBase, Card, Collapse, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import { leerPlegadas, alternarPlegada, basePlegable } from '../../plegables.js';
import { Flecha } from './Flecha';

type Props = {
  vista: string;
  /** El título como texto: con él se recuerda si está cerrada */
  clave: string;
  titulo: ReactNode;
  /** Lo que va a la derecha del título, en la misma fila */
  lado?: ReactNode;
  sx?: SxProps<Theme>;
  children: ReactNode;
  /** De inicio cerrada (una fila por tema): se recuerda cuando el usuario la abre */
  cerradaAlInicio?: boolean;
  /** Abierta a la fuerza mientras sea true (lo que acabas de abrir o agregar está adentro); no cambia lo recordado */
  abierta?: boolean;
};

export function TarjetaPlegable({ vista, clave, titulo, lado, sx, children, cerradaAlInicio = false, abierta = false }: Props) {
  const k = basePlegable(vista, clave), [, repintar] = useState(0);
  // Las cerradas de inicio guardan al revés: '+clave' = la abrió
  const marca = cerradaAlInicio ? '+' + k : k, marcada = leerPlegadas().has(marca);
  const cerrada = !abierta && (cerradaAlInicio ? !marcada : marcada);
  const alternar = () => { alternarPlegada(marca); repintar((n) => n + 1); };
  // ⚡ Lo de adentro se pinta la primera vez que se abre y luego queda (en Progreso el 89 % de la página estaba en
  // tarjetas cerradas, medido 2026-12-15)
  const [vista_, ponerVista] = useState(!cerrada);
  if (!cerrada && !vista_) ponerVista(true);
  return (
    <Card component="section" data-t="tarjeta" data-plegable={k} data-estado={cerrada ? 'cerrada' : 'abierta'} sx={[{ mb: '14px' }, cerrada ? { py: '4px', mb: '10px' } : null, ...(Array.isArray(sx) ? sx : [sx])]}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0 10px' }}>
        <Typography component="h2" variant="h2" sx={{ flex: '1 1 120px', minWidth: 0, m: 0, hyphens: 'auto' }}>
          <ButtonBase data-t="plegar" aria-expanded={!cerrada} onClick={alternar}
            sx={{ width: '100%', justifyContent: 'flex-start', gap: '4px', font: 'inherit', color: 'inherit', textAlign: 'left', borderRadius: ESQUINA.chico, minHeight: 44, ml: '-6px', pl: '2px', pr: '6px',
              '&:hover .flecha': { color: 'text.primary' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
            <Flecha abierta={!cerrada} />
            <span>{titulo}</span>
          </ButtonBase>
        </Typography>
        {lado}
      </Box>
      <Collapse in={!cerrada} timeout={150}>
        <Box sx={{ pt: '6px' }}>{vista_ ? children : null}</Box>
      </Collapse>
    </Card>
  );
}
