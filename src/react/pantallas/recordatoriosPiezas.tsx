// Piezas de 🔔 Recordatorios que usan la pantalla (Recordatorios.tsx) y el panel de ＋ Nuevo (recordatoriosNuevo.tsx):
// la fila de una línea con su detalle al tocar, la etiqueta de estado, el botón ✓ y los textos cortos.
import { useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, Checkbox, Chip, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { piezasRecordatorios } from '../../vistas/recordatorios.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Fin = any;
export const VISTA = 'recordatorios';
export const R = piezasRecordatorios as Fin;
export const FILA = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' };
export const PC = 'md'; // desde 900 px: rejillas de tarjetas
// '21:00' → '9:00 p. m.'
export const horaBonita = (h: string) => { const [a, m] = h.split(':').map(Number); return (a % 12 || 12) + ':' + String(m).padStart(2, '0') + (a < 12 ? ' a. m.' : ' p. m.'); };

// Etiqueta de estado y el color del borde de la fila
const COLOR: Record<string, { bgcolor: string; color: string }> = {
  pronto: { bgcolor: tokens.amarilloFondo, color: tokens.amarillo }, vencido: { bgcolor: tokens.rojoFondo, color: tokens.rojoSuave },
  'al-dia': { bgcolor: tokens.brandSoft, color: tokens.brand }, gris: { bgcolor: tokens.surface2, color: tokens.muted },
};
export const BORDE: Record<string, string> = { vencido: tokens.rojo, pronto: tokens.amarillo, pendiente: tokens.amarillo, 'al-dia': tokens.brand, programado: tokens.azul };
export const BARRA: Record<string, string> = { vencido: 'error.main', pronto: 'warning.main' };
export const Estado = ({ estado, children, sx }: { estado: string; children: ReactNode; sx?: object }) => (
  <Box component="span" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap', ...(COLOR[estado] || COLOR.gris), ...sx }}>{children}</Box>
);
export const TituloGrupo = ({ children, sx }: { children: ReactNode; sx?: object }) => (
  <Typography component="h2" sx={{ m: '18px 0 8px', color: 'text.secondary', fontSize: TAMANO.media, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', ...sx }}>{children}</Typography>
);
export const Titulo = ({ children }: { children: ReactNode }) => <Box component="p" sx={{ m: 0, fontSize: TAMANO.titulo, fontWeight: 700, '& small': { fontSize: TAMANO.nota, fontWeight: 400 } }}>{children}</Box>;
export const Corta = ({ children }: { children: ReactNode }) => <Nota sx={{ m: 0 }}>{children}</Nota>;
// Casilla con su texto al lado: guarda al cambiar con data-cambio o se lee por su id
export const Interruptor = ({ texto, marcado, datos }: { texto: string; marcado?: boolean; datos: Record<string, string | undefined> }) => (
  <Box component="label" sx={{ display: 'flex', gap: '12px', alignItems: 'center', cursor: 'pointer', fontSize: TAMANO.base }}>
    <Checkbox key={String(!!marcado)} defaultChecked={!!marcado} slotProps={{ input: datos as object }} sx={{ p: '4px', ml: '-4px' }} />{texto}
  </Box>
);
// Rejilla de tarjetas en el computador; una tras otra en el celular
export const REJILLA = { display: { [PC]: 'grid' }, gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '14px', alignItems: 'start', mb: { [PC]: '14px' }, '& > *': { [PC]: { m: 0 } } };
// Botón de un toque a la derecha de la fila: solo ✓ en el celular, con texto en el computador
export const OK = { minWidth: { xs: 48, [PC]: 136 }, minHeight: 44, p: '8px 12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontWeight: 700 };
export const TextoOk = ({ children }: { children: ReactNode }) => <Box component="span" sx={{ display: { xs: 'none', [PC]: 'inline' } }}>{children}</Box>;
export const Borrar = (props: Record<string, string | number>) => (
  <IconButton {...props} data-accion={String(props['data-accion'] || 'ed-borrar')} sx={{ minWidth: 40, minHeight: 40, color: 'error.main', fontSize: TAMANO.base }}>🗑</IconButton>
);
export const BotonBorrar = ({ children, ...datos }: { children: ReactNode } & Record<string, string | number | ReactNode>) => (
  <Button color="secondary" {...(datos as object)} sx={{ color: 'error.main', justifySelf: 'start' }}>{children}</Button>
);
export const ListaSimple = ({ filas }: { filas: { k: string; izq: ReactNode; der: ReactNode }[] }) => (
  <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: '4px' }}>
    {filas.map((x) => <Box component="li" key={x.k} sx={{ ...FILA, p: '6px 0', borderBottom: '1px solid', borderColor: 'divider' }}><span>{x.izq}</span><Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>{x.der}</Box></Box>)}
  </Box>
);
export const QUITAR = { minWidth: 40, minHeight: 44, fontSize: TAMANO.base, color: 'text.secondary', bgcolor: tokens.surface2, border: '1px solid', borderColor: 'divider' };

// ---------- Una fila: qué es, cuándo toca, estado y lo de la derecha; al tocarla se abre el detalle ----------
export type FilaDatos = { id: string; estado: string; activa: boolean; abrir: boolean; ic: ReactNode; nombre: ReactNode; etiqueta: ReactNode; cuando: ReactNode; lado?: ReactNode; detalle?: ReactNode; sug?: boolean };
export function fila(f: FilaDatos) {
  const celda = { gridArea: 'ic', fontSize: TAMANO.cifra, textAlign: 'center' };
  const rejilla = f.sug
    // Sugerencias (panel ＋ Nuevo, angosto también en el computador): el nombre y debajo la idea
    ? { gridTemplateColumns: '30px minmax(0, 1fr)', gridTemplateAreas: '"ic nombre" "ic cuando"', rowGap: '2px' }
    // En el celular sin la flecha ▸ (la fila se toca igual y al lado está ⋯): más espacio para el texto
    : { gridTemplateColumns: { xs: '26px minmax(0, 1fr)', [PC]: '30px minmax(0, 1.2fr) minmax(0, 1.2fr) 110px 14px' }, gridTemplateAreas: { xs: '"ic nombre" "ic cuando"', [PC]: '"ic nombre cuando estado flecha"' } };
  const cuerpo = (
    <>
      <Box component="span" aria-hidden="true" sx={celda}>{f.ic}</Box>
      <Box component="b" sx={{ gridArea: 'nombre', minWidth: 0, overflowWrap: 'anywhere', '& small': { fontWeight: 400, color: 'text.secondary' } }}>{f.nombre}</Box>
      {/* En el celular la etiqueta y el detalle van en el mismo renglón de texto, no en dos columnas angostas */}
      <Box component="span" sx={{ gridArea: 'cuando', minWidth: 0, display: f.sug ? 'block' : { [PC]: 'contents' } }}>
      <Box component="span" sx={f.sug ? { display: { xs: 'none', [PC]: 'block' }, mb: '2px' } : { gridArea: 'estado', justifySelf: 'start', display: 'inline-block', mr: { xs: '8px', [PC]: 0 } }}>{f.etiqueta}</Box>
      <Box component="span" title={f.sug && typeof f.cuando === 'string' ? f.cuando : undefined}
        sx={{ gridArea: 'cuando', color: 'text.secondary', fontSize: f.sug ? 13 : 14, minWidth: 0, overflowWrap: 'break-word', '& b': { color: 'text.primary' },
          ...(f.sug ? { display: '-webkit-box', WebkitLineClamp: { xs: 1, [PC]: 2 }, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : null) }}>{f.cuando}</Box>
      </Box>
      {f.abrir ? <Box component="span" aria-hidden="true" sx={{ gridArea: 'flecha', color: 'text.secondary', display: { xs: 'none', [PC]: 'inline' } }}>{f.activa ? '▾' : '▸'}</Box> : null}
    </>
  );
  const base = { ...rejilla, display: 'grid', alignItems: 'center', columnGap: { xs: '8px', [PC]: '12px' }, rowGap: '2px', minHeight: 48, p: '4px 6px', borderRadius: ESQUINA.chico, color: 'text.primary', font: 'inherit', textAlign: 'left', justifyContent: 'stretch' };
  return (
    // 📱 Deslizar a la derecha es «✓ Hecho hoy»; a la izquierda abre el detalle (main.js, data-deslizar)
    <Box component="section" key={f.id} data-rec-id={f.abrir ? f.id : undefined} data-deslizar="[data-accion=rec-hoy]" data-deslizar-izq={f.abrir ? '[data-accion=rec-abrir]' : undefined}
      sx={[{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderLeft: '4px solid', borderLeftColor: f.sug ? tokens.line : BORDE[f.estado] || tokens.line, borderRadius: ESQUINA.boton },
        f.activa ? { borderColor: 'primary.main', boxShadow: '0 0 0 2px ' + tokens.brand + ', 0 10px 30px rgba(0, 0, 0, .45)', position: 'relative', zIndex: 1 } : null]}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: f.sug ? { xs: 'start', [PC]: 'center' } : 'center', gap: '8px', p: '6px 8px 6px 4px' }}>
        {f.abrir
          ? <ButtonBase data-accion="rec-abrir" data-id={f.id} aria-expanded={f.activa} sx={[base, { '&:hover': { bgcolor: tokens.surface2 }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '1px' } }]}>{cuerpo}</ButtonBase>
          : <Box sx={base}>{cuerpo}</Box>}
        {f.lado}
      </Box>
      {f.activa && f.detalle ? <Box sx={{ display: 'grid', gap: '8px', p: { xs: '6px 12px 12px', [PC]: '6px 12px 12px 54px' }, borderTop: '1px solid', borderColor: 'divider' }}>{f.detalle}</Box> : null}
    </Box>
  );
}
// Pestañas del detalle (Otra fecha, Historial, Editar): tocar la abierta la cierra
export const Pestana = ({ id, q, que, children }: { id: string; q: string; que: string | null; children: ReactNode }) => (
  <Chip clickable label={children} data-accion="rec-panel" data-id={id} data-q={q} aria-expanded={que === q} color={que === q ? 'primary' : 'default'} variant={que === q ? 'filled' : 'outlined'} sx={{ fontSize: TAMANO.nota }} />
);
export const Pestanas = ({ children }: { children: ReactNode }) => <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{children}</Box>;

// ⋯ Lo secundario de una fila en un menú. Cada opción es un botón de verdad con data-accion (main.js lo despacha);
// el menú se pinta dentro de #vista para que las pruebas y el clic de afuera lo vean como parte de la pantalla
export type OpcionMenu = { texto: string; datos: Record<string, string | number> } | null;
export function MenuMas({ nombre, opciones }: { nombre: string; opciones: OpcionMenu[] }) {
  const [ancla, poner] = useState<HTMLElement | null>(null);
  return (
    <>
      <IconButton aria-label={'Más opciones: ' + nombre} aria-haspopup="menu" aria-expanded={!!ancla} data-t="rec-mas" onClick={(ev) => { ev.stopPropagation(); poner(ev.currentTarget); }}
        sx={{ minWidth: 36, minHeight: 44, px: '4px', color: 'text.secondary', fontSize: TAMANO.destacado }}>⋯</IconButton>
      <Menu anchorEl={ancla} open={!!ancla} onClose={() => poner(null)} container={() => document.getElementById('vista')} disableScrollLock>
        {opciones.filter(Boolean).map((o) => {
          const op = o as Exclude<OpcionMenu, null>;
          return <MenuItem key={op.texto} {...(Object.fromEntries(Object.entries(op.datos).map(([k, v]) => [k, String(v)])) as object)} onClick={() => poner(null)} sx={{ minHeight: 44, fontSize: TAMANO.media }}>{op.texto}</MenuItem>;
        })}
      </Menu>
    </>
  );
}
