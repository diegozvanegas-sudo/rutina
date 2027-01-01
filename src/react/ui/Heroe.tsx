// 🔥 Noche: el dato principal de la pantalla, uno solo, grande y arriba, directamente sobre la foto
import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { TAMANO, tokens } from '../tema';
import { Avance } from './Varios';

export function Heroe({ arriba, valor, de, abajo, parte }: { arriba?: ReactNode; valor: ReactNode; de?: ReactNode; abajo?: ReactNode; parte?: number }) {
  return (
    <Box data-t="heroe" sx={{ p: '16px 0 24px', minWidth: 0 }}>
      {arriba}
      <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0 8px', mt: arriba ? '16px' : 0 }}>
        <Box component="b" sx={{ fontSize: TAMANO.enorme, lineHeight: 1, fontWeight: 800, letterSpacing: '-.02em', color: 'primary.main', fontVariantNumeric: 'tabular-nums', textShadow: '0 0 32px ' + tokens.brilloCalido }}>{valor}</Box>
        {de ? <Box component="span" sx={{ fontSize: TAMANO.cifra, color: 'text.secondary', minWidth: 0 }}>{de}</Box> : null}
      </Box>
      {abajo ? <Box sx={{ color: 'text.secondary', fontSize: TAMANO.nota, mt: '8px' }}>{abajo}</Box> : null}
      {parte == null ? null : <Box sx={{ mt: '16px', '& [role=progressbar]': { m: 0 } }}><Avance parte={parte} /></Box>}
    </Box>
  );
}
