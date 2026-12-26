// 🖼️ Vista previa de toda imagen que crea la app: la ves en grande y eliges 📤 Compartir, ⬇️ Descargar o Cerrar.
// La pide entregarImagen (src/imagen.js) con src/vista-previa.js. Se monta con cada pantalla (react/montar.js).
import { TAMANO, ESQUINA } from '../tema';
import { useEffect, useState } from 'react';
import { Box, Button, Dialog } from '@mui/material';
import { escucharVistaPrevia } from '../../vista-previa.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Pedido = { url: string; titulo: string; puedeCompartir: boolean; responder: (r: string) => void };

export default function VistaPrevia() {
  const [p, poner] = useState<Pedido | null>(null);
  useEffect(() => escucharVistaPrevia((x: any) => poner(x)), []);
  // Si la pantalla se va con la vista abierta, cuenta como cerrar (la promesa no queda colgada)
  useEffect(() => () => { if (p) p.responder('cerrar'); }, [p]);
  if (!p) return null;
  const elegir = (r: string) => { p.responder(r); poner(null); };
  return (
    <Dialog open onClose={() => elegir('cerrar')} fullWidth maxWidth="sm" aria-label={'Vista previa: ' + p.titulo} data-t="vista-previa"
      slotProps={{ paper: { sx: { m: { xs: '12px', sm: '32px' }, width: { xs: 'calc(100% - 24px)', sm: undefined }, maxHeight: 'calc(100% - 24px)', p: '12px', display: 'flex', flexDirection: 'column', gap: '10px', bgcolor: 'background.paper' } } }}>
      <Box component="b" sx={{ fontSize: TAMANO.base, flexShrink: 0 }}>🖼️ {p.titulo}</Box>
      <Box sx={{ flex: '1 1 auto', minHeight: 0, overflow: 'auto', overscrollBehavior: 'contain', borderRadius: ESQUINA.campo, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
        <Box component="img" src={p.url} alt={'Vista previa de ' + p.titulo} sx={{ display: 'block', width: '100%', height: 'auto' }} />
      </Box>
      <Box sx={{ flexShrink: 0, display: 'grid', gridTemplateColumns: p.puedeCompartir ? '1fr 1fr' : '1fr', gap: '8px' }}>
        {p.puedeCompartir ? <Button onClick={() => elegir('compartir')} sx={{ minHeight: 48 }}>📤 Compartir</Button> : null}
        <Button color={p.puedeCompartir ? 'secondary' : 'primary'} onClick={() => elegir('descargar')} sx={{ minHeight: 48 }}>⬇️ Descargar</Button>
      </Box>
      <Button color="secondary" onClick={() => elegir('cerrar')} sx={{ flexShrink: 0, minHeight: 44 }}>Cerrar</Button>
    </Dialog>
  );
}
