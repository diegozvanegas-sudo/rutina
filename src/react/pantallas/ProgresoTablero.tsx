// 📊 Tablero del deportista (📈 Progreso, debajo de 🧠): 6 fichas con la cifra, una nota y su mini gráfico de 8 semanas.
// Las cuentas están en src/tablero.js. El estado va con ícono y color (nunca solo color); el texto, en los colores de texto.
import { Box } from '@mui/material';
import { tablero } from '../../tablero.js';
import { puedeAbrir } from '../../permisos.js';
import { faseDe } from '../../analisis.js';
import { iso } from '../../fechas.js';
import { tokens, TAMANO, VIDRIO } from '../tema';
import { Sparkline, Anillo } from '../ui/Graficos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const ESTADO: Record<string, [string, string, string]> = {
  bien: ['✓', 'bien', 'primary.main'], ojo: ['⚠', 'ojo', 'warning.main'], mal: ['✕', 'para mejorar', 'error.main'], 'sin-dato': ['·', 'sin dato', 'text.disabled'],
};

function Ficha({ x }: { x: Fin }) {
  const [ic, nombre, color] = ESTADO[x.estado];
  const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
  const serie = (x.serie || []) as (number | null)[], conDatos = serie.filter((v) => v != null);
  return (
    <Box component="a" href={x.ir} data-t="tablero-ficha" data-id={x.id} data-estado={x.estado}
      sx={{ bgcolor: tokens.surface, ...VIDRIO, border: '1px solid', borderColor: 'divider', borderRadius: tokens.radio + 'px', p: '10px 12px', display: 'grid', gap: '2px', alignContent: 'start', minWidth: 0, color: 'text.primary', textDecoration: 'none', minHeight: 44 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '6px', fontSize: TAMANO.chica, color: 'text.secondary' }}>
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'break-word', hyphens: 'auto', '@media (max-width: 400px)': { fontSize: TAMANO.mini } }}>{x.titulo}</Box>
        <Box component="span" title={nombre} aria-label={'Estado: ' + nombre} sx={{ color, fontWeight: 700 }}>{ic}</Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: 0 }}>
        <Box component="b" sx={{ fontSize: { xs: 20, sm: 24 }, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', lineHeight: 1.15 }}>{x.valor}</Box>
        {x.anillo != null ? <Box sx={{ color }}><Anillo valor={x.anillo} texto={x.titulo + ': ' + Math.round(x.anillo * 100) + ' %'} /></Box> : null}
      </Box>
      <Box component="span" sx={{ fontSize: TAMANO.chica, color: 'text.secondary', overflowWrap: 'anywhere' }}>{x.nota}</Box>
      {conDatos.length >= 2 && x.estado !== 'sin-dato' ? (
        <Box sx={{ color, mt: '4px' }}>
          <Sparkline puntos={serie} texto={x.titulo + ', últimas 8 semanas: ' + conDatos.map(fmt).join(', ')} />
        </Box>
      ) : null}
    </Box>
  );
}

export function TableroDeportista({ e }: { e: Fin }) {
  const hoy = iso(), lista = tablero(e, hoy, { fase: faseDe(hoy, e) }).filter((x: Fin) => puedeAbrir(x.ir)) as Fin[];
  return (
    <Box component="section" data-t="tablero" aria-label="Tablero del deportista"
      sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: '8px', mb: '14px' }}>
      {lista.map((x) => <Ficha key={x.id} x={x} />)}
    </Box>
  );
}
