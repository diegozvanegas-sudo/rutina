// 🏍️ La moto en ＋ Anotar: km y galones al lado, cuánto pagaste, si llenaste y cuánto rindió. Solo con los km se guardan los km.
// Reglas en src/tanqueos.js; guarda con guardarTanqueo (vistas/recordatorios.js), que también anota el gasto en Finanzas.
import { useEffect, useRef, useState } from 'react';
import { Box, Button } from '@mui/material';
import { kmActual, pesos } from '../../finanzas.js';
import { leerTanqueo, previaTanqueo, resumenTanqueos } from '../../tanqueos.js';
import { ve } from '../../permisos.js';
import { guardarTanqueo } from '../../vistas/recordatorios.js';
import { ESQUINA, TAMANO } from '../tema';
import { accion } from '../acciones';
import { Campo } from '../ui/Campo';
import { Fila } from './AnotarDia';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const n0 = (n: number) => Math.round(n).toLocaleString('es-CO');
const VACIO = { km: '', gal: '', pago: '', lleno: true };
const DOS_COLUMNAS = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px', alignItems: 'end' };

// Lo que se lee en el recuadro verde: [título, detalle]
function enPalabras(v: Fin, est: Fin, x: Fin, vacio: boolean): [string, string] {
  if (vacio) {
    const u = resumenTanqueos(v, est.finanzas).ultimo as Fin;
    return u ? ['Último: ' + n0(u.rinde) + ' km por galón', n0(u.km) + ' km con ese tanque'] : ['¿Tanqueaste?', 'Escribe los km y los galones para saber cuánto rinde. Solo con los km también sirve.'];
  }
  const p = previaTanqueo(v, x, est.finanzas) as Fin, t = p.tramo;
  if (p.tipo === 'rinde') return [n0(t.rinde) + ' km por galón', n0(t.km) + ' km desde el último tanque lleno' + (t.pago ? ' · ' + pesos(t.pago / t.km) + ' por km' : '')];
  return ({
    'sin-km': ['Escribe los km', 'Los que marca el odómetro ahora.'],
    'galones-mal': ['Revisa los galones', 'Por ejemplo: 2,1'],
    'solo-km': ['Se guardan solo los km', 'Escribe los galones si tanqueaste.'],
    'sin-llenar': ['Se guarda sin calcular', 'Como no llenaste, estos galones se suman al próximo tanque lleno.'],
    'revisa-km': ['Revisa los km', 'Tienen que ser más que los del último tanqueo.'],
    primero: ['Primer tanque lleno', 'Desde el próximo te digo cuánto rinde.'],
  } as Record<string, [string, string]>)[p.tipo];
}

function Moto({ v, est, alIr }: { v: Fin; est: Fin; alIr: () => void }) {
  const [x, poner] = useState(VACIO), actual = kmActual(v.km) as number | null;
  const cambia = (k: string) => (ev: { target: { value: string } }) => poner({ ...x, [k]: ev.target.value });
  const leido = leerTanqueo(x), conGalones = !!x.gal.trim(), [titulo, detalle] = enPalabras(v, est, leido, !x.km && !x.gal);
  const guardar = () => { if (guardarTanqueo({ v: v.id, ...x })) poner(VACIO); };
  // Si cierras la hoja con solo los km escritos, se guardan (como cuando este campo se guardaba solo)
  const ahora = useRef(x), listo = useRef({ actual, id: v.id });
  ahora.current = x;
  listo.current = { actual, id: v.id };
  useEffect(() => () => {
    const y = ahora.current, km = leerTanqueo(y).km as number | null;
    if (km && !y.gal.trim() && !y.pago.trim() && km > (listo.current.actual ?? 0)) guardarTanqueo({ v: listo.current.id, km });
  }, []);
  const enter = (ev: { key: string; preventDefault: () => void; stopPropagation: () => void }) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); guardar(); } };
  return (
    <Fila titulo={v.icono + ' ' + v.nombre + ': ' + (actual != null ? n0(actual) + ' km' : 'sin km')}>
      <Box sx={DOS_COLUMNAS}>
        <Campo etiqueta="Km del odómetro" inputMode="numeric" data-t="anotar-km" enterKeyHint="done" value={x.km} onChange={cambia('km')} onKeyDown={enter} placeholder={String(actual ?? 'km')} />
        <Campo etiqueta="Galones" inputMode="decimal" data-t="anotar-galones" enterKeyHint="done" value={x.gal} onChange={cambia('gal')} onKeyDown={enter} placeholder="Ej.: 2,1" />
        <Campo etiqueta="Cuánto pagaste" inputMode="numeric" data-t="anotar-pago" enterKeyHint="done" value={x.pago} onChange={cambia('pago')} onKeyDown={enter} placeholder="Ej.: 33.600" />
        <Button color={x.lleno ? 'primary' : 'secondary'} variant={x.lleno ? 'outlined' : undefined} aria-pressed={x.lleno} data-t="anotar-lleno" onClick={() => poner({ ...x, lleno: !x.lleno })} sx={{ minHeight: 48, px: '6px' }}>{(x.lleno ? '✓ ' : '') + 'Tanque lleno'}</Button>
      </Box>
      <Button fullWidth data-t="anotar-tanqueo" onClick={guardar} sx={{ minHeight: 44 }}>{conGalones || !x.km ? '⛽ Guardar tanqueo' : 'Guardar km'}</Button>
      <Box data-t="anotar-rinde" aria-live="polite" sx={{ display: 'grid', bgcolor: 'background.default', border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, p: '8px 12px', minWidth: 0 }}>
        <b>{titulo}</b>
        <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>{detalle + (conGalones && x.pago && ve('seccion', 'finanzas') ? ' · el pago queda en Finanzas' : '')}</Box>
      </Box>
      <Button variant="text" data-t="anotar-moto-ver" onClick={() => { alIr(); accion('rec-ver-vehiculo', { v: v.id }); }} sx={{ justifySelf: 'start', minHeight: 44, px: 0 }}>Ver más →</Button>
    </Fila>
  );
}

export function AnotarMoto({ est, alIr }: { est: Fin; alIr: () => void }) {
  return <>{((((est.recordatorios || {}).vehiculos) || []) as Fin[]).map((v) => <Moto key={v.id} v={v} est={est} alIr={alIr} />)}</>;
}
