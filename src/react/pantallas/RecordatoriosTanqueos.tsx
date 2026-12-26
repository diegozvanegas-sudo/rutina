// ⛽ Los tanqueos dentro de la tarjeta de la moto (🔔 Recordatorios): cuánto rinde, la gasolina del mes, km por galón de
// cada tanque y la lista. Se anotan en ＋ Anotar (armazon/AnotarMoto.tsx); las reglas están en src/tanqueos.js.
import { Box } from '@mui/material';
import { fechaCorta } from '../../fechas.js';
import { pesos } from '../../finanzas.js';
import { resumenTanqueos } from '../../tanqueos.js';
import { TAMANO } from '../tema';
import { Desplegable } from '../ui/Desplegable';
import { Cifras } from '../ui/Varios';
import { BarrasH } from '../ui/Graficos';
import { Borrar, Corta, ListaSimple, R, type Fin } from './recordatoriosPiezas';

const n0 = (n: number) => Math.round(n).toLocaleString('es-CO');
const n1 = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 });
const A_LA_VISTA = 5;

export function Tanqueos({ v, fin }: { v: Fin; fin: Fin }) {
  const r = resumenTanqueos(v, fin) as Fin;
  if (!r.lista.length) return <Corta>⛽ Cuando tanquees, anota los km y los galones en ＋ Anotar: aquí verás cuánto rinde.</Corta>;
  const filas = (r.lista as Fin[]).map((t) => ({
    k: t.id as string,
    izq: <>{fechaCorta(t.fecha)} · {R.km(t.km)}<Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{t.rinde ? n0(t.rinde) + ' km por galón' : t.lleno ? 'tanque lleno' : 'sin llenar'}</Box></>,
    der: <><Box component="span" sx={{ textAlign: 'right' }}>{n1(t.gal)} gal{t.pagado ? <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{pesos(t.pagado)}</Box> : null}</Box>
      <Borrar data-accion="rec-borrar-tanqueo" data-v={v.id} data-id={t.id} aria-label={'Borrar el tanqueo del ' + fechaCorta(t.fecha)} /></>,
  }));
  const barras = (r.tramos as Fin[]).slice(-6);
  return (
    <Box data-t="tanqueos" sx={{ display: 'grid', gap: '6px', mt: '6px', minWidth: 0 }}>
      <Cifras datos={[
        { titulo: 'Rinde en promedio', valor: r.promedio ? n0(r.promedio) : '—', nota: r.promedio ? 'km por galón' : 'sale con dos tanques llenos' },
        { titulo: 'Gasolina este mes', valor: pesos(r.mes.pago), nota: n1(r.mes.gal) + (r.mes.gal === 1 ? ' galón' : ' galones') },
      ]} />
      {barras.length > 1 ? <>
        <Box component="b" sx={{ fontSize: TAMANO.nota }}>Km por galón, cada tanque</Box>
        <BarrasH datos={barras.map((t) => ({ etiqueta: fechaCorta(t.fecha), v: t.rinde, tip: n0(t.km) + ' km con ' + n1(t.gal) + ' gal' }))} formato={n0} />
      </> : null}
      <Box component="b" sx={{ fontSize: TAMANO.nota }}>Últimos tanqueos</Box>
      <ListaSimple filas={filas.slice(0, A_LA_VISTA)} />
      {filas.length > A_LA_VISTA ? <Desplegable titulo={'Ver los otros ' + (filas.length - A_LA_VISTA)}><ListaSimple filas={filas.slice(A_LA_VISTA)} /></Desplegable> : null}
    </Box>
  );
}
