// 🛒 El mercado de tu plan: lo que comes en los próximos días según el plan de Dieta de cada día, sumado y listo para pasar
// a la lista del mercado. Va en 🛒 Compras (Mercado) y en 🧭 Vida adulta → Compras. La lógica está en src/mercado-plan.js
import { TAMANO } from '../tema';
import { useState } from 'react';
import { Box, Button, Chip } from '@mui/material';
import { e, guardar, planDieta, tipoDieta } from '../../estado.js';
import { iso, sumarDias } from '../../fechas.js';
import { toast } from '../../ui.js';
import { sumarPlanes, alMercado } from '../../mercado-plan.js';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const OPC = [3, 7, 14];

export function MercadoPlan({ vista, estado }: { vista: string; estado: Fin }) {
  const [dias, ponerDias] = useState(7);
  if (!estado.dieta || !estado.dieta.planes) return null;
  const hoy = iso(), fechas = Array.from({ length: dias }, (_, i) => sumarDias(hoy, i));
  const lista = sumarPlanes(fechas.map((f) => planDieta(f)), estado.dieta.alimentos) as Fin[];
  if (!lista.length) return null;
  const tipos: Record<string, number> = {};
  for (const f of fechas) { const p = estado.dieta.planes[tipoDieta(f) as string]; const n = (p && p.nombre) || tipoDieta(f); tipos[n] = (tipos[n] || 0) + 1; }
  const pasar = () => {
    const est = e() as Fin, r = alMercado((est.compras ??= { lista: [], veces: {} }), lista, hoy) as Fin;
    guardar();
    toast(r.nuevos || r.cambiados ? '🛒 ' + (r.nuevos ? r.nuevos + ' a la lista' : '') + (r.nuevos && r.cambiados ? ' y ' : '') + (r.cambiados ? r.cambiados + ' con la cantidad al día' : '') : 'Tu lista ya tenía todo');
  };
  return (
    <TarjetaPlegable vista={vista} clave="🥗 El mercado de tu plan de Dieta" titulo="🥗 El mercado de tu plan de Dieta" cerradaAlInicio>
      <Box data-t="mercado-plan" sx={{ display: 'grid', gap: '8px', fontSize: TAMANO.media }}>
        <Box role="group" aria-label="Días" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <Box component="span" sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>Para</Box>
          {OPC.map((n) => <Chip key={n} clickable aria-pressed={dias === n} color={dias === n ? 'primary' : 'default'} variant={dias === n ? 'filled' : 'outlined'} label={n + ' días'} onClick={() => ponerDias(n)} sx={{ minHeight: 36 }} />)}
        </Box>
        <Nota sx={{ m: 0 }}>Desde hoy, con el plan que toca cada día: {Object.entries(tipos).map(([n, c]) => c + ' ' + n.toLowerCase()).join(', ')}.</Nota>
        <Box>
          {lista.map((x) => (
            <Box key={x.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: '10px', py: '6px', borderBottom: '1px solid', borderColor: 'divider' }}>
              <span>{x.nombre}</span><Box component="b" sx={{ whiteSpace: 'nowrap' }}>{x.texto}</Box>
            </Box>
          ))}
        </Box>
        <Button fullWidth data-t="plan-al-mercado" onClick={pasar} sx={{ minHeight: 44 }}>🛒 Pasar a la lista del mercado</Button>
        <Nota sx={{ m: 0 }}>Son las cantidades del plan, sin contar lo que ya tienes en casa: quita de la lista lo que no necesites. Si cambias el plan, vuelve a tocar el botón y la cantidad se actualiza.</Nota>
      </Box>
    </TarjetaPlegable>
  );
}
