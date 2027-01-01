// 🎯 Metas de la semana: una fila por meta con sus 7 días. Las cuentas son de src/metas-semana.js y las acciones
// (meta-semana, conf-meta) están en src/vistas/metas.js y ajustes.js
import { Box } from '@mui/material';
import { semanaDeMetas, configSemana, METAS_SEMANA, INCLINADA } from '../../metas-semana.js';
import { iso, sumarDias, fechaCorta } from '../../fechas.js';
import { miles } from '../../ui.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { usarEstado } from '../usarEstado';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Desplegable } from '../ui/Desplegable';
import { Nota, Detalle } from '../ui/Textos';
import { Ajustar } from '../ui/Rapido';

type Fila = { k: string; icono: string; nombre: string; meta: number; llevas: number; faltan: number; quedan: number; marcas: (boolean | null)[]; estado: string };
type Semana = { lunes: string; domingo: string; kcal: number; kcalHoy: number; mini: boolean; filas: Fila[]; listas: number };
const LETRAS = 'LMMJVSD';
const dias = (n: number) => n + (n === 1 ? ' día' : ' días');
const mensaje = (x: Fila) => (x.estado === 'lista' ? '✅ Cumplida' : x.estado === 'no' ? 'Aún puedes llegar a ' + (x.llevas + x.quedan) + ' de ' + x.meta : 'Te ' + (x.faltan === 1 ? 'falta ' : 'faltan ') + x.faltan + ' y quedan ' + dias(x.quedan));

export function MetasSemana() {
  const est = usarEstado() as { config: { metas: Record<string, number> } }, s = semanaDeMetas() as Semana, c = configSemana() as { dias: Record<string, number>; kcal: number };
  const antes = semanaDeMetas(sumarDias(s.lunes, -1)) as Semana, m = est.config.metas;
  // Cuánto es cumplir un día, junto al nombre
  const cuanto: Record<string, string> = { pasos: miles(m.pasos) + ' al día', calorias: s.mini ? miles(s.kcalHoy) + ' kcal hoy (minicut)' : miles(s.kcal) + ' kcal al día', inclinada: INCLINADA.min + ' min o más', agua: (m.agua / 1000).toLocaleString('es-CO') + ' L al día', lectura: m.lectura + ' min al día' };
  return (
    <TarjetaPlegable vista="metas" clave="Esta semana" titulo="🎯 Esta semana"
      lado={<Box component="span" sx={{ fontWeight: 800 }}>{s.listas} de {s.filas.length}</Box>}>
      <Detalle>{fechaCorta(s.lunes)} al {fechaCorta(s.domingo)} · la semana pasada: {antes.listas} de {antes.filas.length}</Detalle>
      <Box sx={{ display: 'grid', gap: '14px', my: '10px' }}>
        {s.filas.map((x) => (
          <Box key={x.k} data-meta-semana={x.k}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
              <Box sx={{ minWidth: 0 }}><b>{x.icono} {x.nombre}</b>{cuanto[x.k] ? <Box component="span" sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}> · {cuanto[x.k]}</Box> : null}</Box>
              <Box component="b" sx={{ flex: 'none' }}>{x.llevas} / {x.meta}</Box>
            </Box>
            <Box role="img" aria-label={x.llevas + ' de ' + dias(x.meta)} sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', my: '6px' }}>
              {x.marcas.map((si, i) => (
                <Box key={i} sx={{ textAlign: 'center', fontSize: TAMANO.chica, fontWeight: 800, py: '4px', borderRadius: ESQUINA.mini, border: '1px solid', borderColor: sumarDias(s.lunes, i) === iso() ? 'text.primary' : 'transparent',
                  bgcolor: si ? tokens.verde : tokens.surface2, color: si ? 'primary.contrastText' : 'text.secondary' }}>{si ? '✓' : LETRAS[i]}</Box>
              ))}
            </Box>
            <Detalle>{mensaje(x)}</Detalle>
          </Box>
        ))}
        {s.filas.length ? null : <Nota>No tienes metas de la semana. Ponle días a una en «Cambiar mis metas».</Nota>}
      </Box>
      <Desplegable titulo="✏️ Cambiar mis metas">
        <Nota>Cuántos días a la semana quieres cumplir cada una. Con 0 no se muestra.</Nota>
        <Box sx={{ display: 'grid', gap: '14px', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {Object.entries(METAS_SEMANA).map(([k, [icono, nombre]]) => <Ajustar key={k} etiqueta={icono + ' ' + nombre + ' (días)'} valor={c.dias[k]} paso={1} max={7} accion="meta-semana" datos={{ k }} />)}
          <Ajustar etiqueta="👟 Pasos por día" valor={m.pasos} paso={500} max={100000} accion="conf-meta" datos={{ k: 'pasos' }} />
          <Ajustar etiqueta="🍽️ Calorías por día" valor={c.kcal} paso={50} min={800} max={6000} unidad="kcal" accion="meta-semana" datos={{ k: 'kcal' }} />
        </Box>
        <Nota>Se cuenta solo: el entreno al guardar series en Gym, la inclinada con el cardio del día en Gym ({INCLINADA.min} min o más y la inclinación anotada, de {INCLINADA.incl} en adelante), las calorías con lo que marcas en Dieta (vale hasta 10 % por encima o por debajo; en un minicut, contra lo que toca cada día) y el sueño con tus horas. Agua y lectura usan tu meta del día, que se cambia en Ajustes. Si un día del Gym no muestra cardio, escríbelo en Editar → Rutina para poder anotar la inclinada.</Nota>
      </Desplegable>
    </TarjetaPlegable>
  );
}
