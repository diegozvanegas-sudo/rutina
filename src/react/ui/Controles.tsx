// Subir, bajar, duplicar y borrar un elemento de una lista (acciones ed-mover, ed-duplicar y ed-borrar).
// Lo usan Editar, Dieta y Finanzas
import { Box, IconButton } from '@mui/material';
import { tokens, TAMANO } from '../tema';

const ICONO = { minWidth: 44, minHeight: 44, bgcolor: tokens.surface2, border: '1px solid', borderColor: 'divider', fontSize: TAMANO.destacado, '&.Mui-disabled': { opacity: 0.3, color: 'text.primary' } };

/** lista: la ruta de la lista en el estado. nombre: sale en la pregunta antes de borrar. borrar: el nombre del botón de borrar */
export function Controles({ lista, i, total, nombre, borrar = 'Borrar', duplicar = false }: { lista: string; i: number; total: number; nombre: string; borrar?: string; duplicar?: boolean }) {
  return (
    <Box component="span" sx={{ display: 'flex', gap: '4px', flex: 'none' }}>
      <IconButton data-accion="ed-mover" data-lista={lista} data-i={i} data-n="-1" aria-label="Subir" title={'Subir ' + nombre} disabled={i === 0} sx={ICONO}>↑</IconButton>
      <IconButton data-accion="ed-mover" data-lista={lista} data-i={i} data-n="1" aria-label="Bajar" title={'Bajar ' + nombre} disabled={i >= total - 1} sx={ICONO}>↓</IconButton>
      {duplicar ? <IconButton data-accion="ed-duplicar" data-lista={lista} data-i={i} aria-label="Duplicar" title={'Duplicar ' + nombre} sx={ICONO}>⧉</IconButton> : null}
      <IconButton data-accion="ed-borrar" data-lista={lista} data-i={i} data-nombre={nombre} aria-label={borrar} title={borrar + (nombre ? ' ' + nombre : '')} sx={{ ...ICONO, color: 'error.main' }}>🗑</IconButton>
    </Box>
  );
}
