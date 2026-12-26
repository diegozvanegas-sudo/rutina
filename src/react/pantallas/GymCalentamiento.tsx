// 🔥 Calentamiento del día de gym. La cuenta cliente ve el botón y la aproximación, sin el texto para aprender.
import { TAMANO, ESQUINA } from '../tema';
import { Box, Button } from '@mui/material';
import { e } from '../../estado.js';
import { aproximacion, formatoPeso } from '../../gym.js';
import { piezasGym, sesionCalentamiento, extrasCalentamiento } from '../../vistas/gym.js';
import { esCuentaCliente } from '../../permisos.js';
import { Movilidad } from './GymMovilidad';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { CampoLargoSolo } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const G = piezasGym as Fin;
const ICONO_SESION: Record<string, string> = { checklist: '✅', calentamiento: '🔥', estiramiento: '🧘', fortalecimiento: '🦵', mente: '🧠' };

function BotonSesion({ id, primario = false, texto = '' }: { id: string; primario?: boolean; texto?: string }) {
  const s = (e() as Fin).sesiones.find((x: Fin) => x.id === id);
  if (!s) return null;
  return <Button color={primario ? 'primary' : 'secondary'} data-accion="sesion" data-sesion={s.id} sx={{ minHeight: 56, fontSize: TAMANO.titulo }}>{(ICONO_SESION[s.tipo] || '▶') + ' ' + (texto || s.nombre)}</Button>;
}

export function calentamiento(d: Fin, sem: number) {
  if (!d.calentamiento) return null;
  const plan = G.pesoPlaneado(d, sem), aprox = plan ? aproximacion(plan.peso, plan.unidad) as Fin[] : [];
  const lista = aprox.length ? aprox : [[50, 8], [70, 5], [85, 2]].map(([p, reps]) => ({ pct: p, reps }));
  const corto = esCuentaCliente();
  return (
    <TarjetaPlegable vista="gym" clave="🔥 Calentamiento" titulo="🔥 Calentamiento">
      <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap', my: '8px' }}>
        <BotonSesion id={sesionCalentamiento(d)} primario texto="Calentamiento guiado" />
        {corto ? null : (extrasCalentamiento(d) as string[]).map((id) => <BotonSesion key={id} id={id} />)}
      </Box>
      {corto || !d.previo ? null : <Nota>{d.previo}</Nota>}
      {corto ? null : <Movilidad sem={sem} />}
      <Nota>{plan ? <>Aproximación para <b>{plan.nombre}</b> (top set {formatoPeso(plan.peso)} {plan.unidad}):</> : 'Aproximación: escribe el peso del primer top set para calcularla.'}</Nota>
      <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {lista.map((x: Fin) => <Box component="span" key={x.pct} sx={{ bgcolor: 'background.default', borderRadius: ESQUINA.campo, p: '8px 12px', display: 'grid', textAlign: 'center' }}><small>{x.pct} %</small><b>{x.peso ? formatoPeso(x.peso) : '—'}</b> × {x.reps}</Box>)}
      </Box>
      {corto ? null : (
        <Desplegable titulo="Notas" abiertoAlInicio={!!d.notaCalentamiento} sx={{ mt: '8px' }}>
          <CampoLargoSolo aria-label="Notas del calentamiento" data-cambio="nota-calentamiento" data-dia={d.id} defaultValue={d.notaCalentamiento || ''} placeholder="Molestias, movilidad extra, cómo me sentí…" />
        </Desplegable>
      )}
    </TarjetaPlegable>
  );
}
