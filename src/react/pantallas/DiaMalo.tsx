// 🌧️ Día malo en 🏠 Hoy: una línea discreta que, al tocarla, deja solo lo mínimo del día. La lógica está en src/dia-malo.js
import { Box, Button, ButtonBase, Card } from '@mui/material';
import { toast } from '../../ui.js';
import { MINIMO, esMalo, hechosMalo, alternarMalo, marcarMinimo } from '../../dia-malo.js';
import { tokens, TAMANO } from '../tema';
import { Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;

export function DiaMalo({ estado }: { estado: Fin }) {
  const malo = esMalo(undefined, estado), h = hechosMalo(undefined, estado) as Record<string, boolean>;
  const alternar = () => { const si = alternarMalo(); (toast as Fin)(si ? "🌧️ Hoy solo lo mínimo. Un día malo no rompe nada" : "Día normal otra vez", si ? () => alternarMalo() : null); };
  if (!malo) return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', m: '-4px 0 8px' }}>
      <Button color="secondary" data-t="dia-malo" onClick={alternar} sx={{ minHeight: 40, fontSize: TAMANO.nota }}>🌧️ ¿Día malo? Solo lo mínimo</Button>
    </Box>
  );
  const n = MINIMO.filter((_, i) => h[i]).length;
  return (
    <Card component="section" data-t="minimo" sx={{ mb: '14px', borderLeft: '5px solid', borderLeftColor: tokens.amarillo, display: 'grid', gap: '6px' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <b>🌧️ Día malo: solo lo mínimo ({n}/{MINIMO.length})</b>
        <Button color="secondary" onClick={alternar} sx={{ minHeight: 40, flex: 'none' }}>Ya estoy bien</Button>
      </Box>
      {MINIMO.map((x, i) => (
        <ButtonBase key={i} data-t="minimo-item" aria-pressed={!!h[i]} onClick={() => marcarMinimo(i)}
          sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-start', gap: '10px', minHeight: 44, p: '6px 0', font: 'inherit', textAlign: 'left', color: h[i] ? 'text.secondary' : 'text.primary', borderBottom: '1px solid', borderColor: 'divider', '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
          <Box component="span" aria-hidden="true" sx={{ flex: 'none', width: 24, fontSize: TAMANO.destacado, textAlign: 'center' }}>{h[i] ? '✅' : x.ic}</Box>
          <Box component="span" sx={{ minWidth: 0 }}>
            <Box component="span" sx={{ display: 'block', fontWeight: 600, textDecoration: h[i] ? 'line-through' : 'none' }}>{x.t}</Box>
            <Box component="small" sx={{ display: 'block', color: 'text.secondary', fontSize: TAMANO.chica }}>{x.d}</Box>
          </Box>
        </ButtonBase>
      ))}
      <Nota sx={{ m: 0 }}>Hacer lo mínimo en un día malo es lo que separa a quien sigue de quien abandona. Lo demás de abajo puede esperar.</Nota>
    </Card>
  );
}
