// 🧭 Revisión de la semana (en 📊 Resumen del gym): cuánto llevas por músculo, cuánto falta, si con lo que queda llegas y
// qué hacer; cada sesión contra 10-20 series y las series que se caen. La lógica está en src/revision-gym.js
import { Box } from '@mui/material';
import { iso } from '../../fechas.js';
import { semanaActual, sesionesDeFecha } from '../../estado.js';
import { rutinaDe } from '../../descarga.js';
import { revisionSemana, porVenir } from '../../revision-gym.js';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Nota } from '../ui/Textos';
import { Avance } from '../ui/Varios';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const ICONO: Record<string, string> = { corto: '🔴', pasado: '🟠', va: '🔵', listo: '✅' };
const ETIQUETA: Record<string, string> = { corto: 'corto', pasado: 'pasado', va: 'va', listo: 'listo' };
const COLOR_SESION: Record<string, string> = { mucha: 'warning.main', alta: 'warning.main', bien: 'success.main', corta: 'text.secondary' };
const FILA = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', py: '6px', borderBottom: '1px solid', borderColor: 'divider' };

export function RevisionSemana({ estado, sem }: { estado: Fin; sem: number }) {
  const rutina = rutinaDe(estado.rutina, sem, estado) as Fin[];
  const r = (revisionSemana as Fin)({ rutina, registros: estado.semanas[sem] || {}, objetivos: estado.config.objetivos,
    porVenir: porVenir(rutina, sem, semanaActual(), iso(), sesionesDeFecha) }) as Fin;
  if (!r.musculos.length) return null;
  const malos = r.musculos.filter((x: Fin) => x.estado === 'corto' || x.estado === 'pasado').length;
  return (
    <TarjetaPlegable vista="gym" clave="🧭 Revisión de la semana" titulo={<>🧭 Revisión de la semana{malos ? ' · ' + malos + ' por ajustar' : ' · vas bien'}</>} sx={{ mb: '14px' }}>
      <Box data-t="revision" sx={{ display: 'grid', gap: '10px', fontSize: 14 }}>
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '10px', mb: '4px' }}>
            <span>Llevas <b>{r.hechas}</b> de {r.plan} series efectivas</span>
            <span>{r.quedan ? <>quedan <b>{r.quedan}</b></> : sem < semanaActual() ? 'semana cerrada' : ''}</span>
          </Box>
          <Avance parte={r.plan ? r.hechas / r.plan : 0} />
        </Box>

        <Box data-t="revision-consejos" sx={{ display: 'grid', gap: '6px', p: '8px 10px', borderRadius: '10px', bgcolor: 'background.default' }}>
          <b>Qué hacer</b>
          {(r.consejos as string[]).map((c) => <span key={c}>{c}</span>)}
        </Box>

        <Box>
          <b>Por músculo</b> <Box component="span" sx={{ color: 'text.secondary' }}>(hechas · rango por semana)</Box>
          {(r.musculos as Fin[]).map((x) => (
            <Box key={x.musculo} sx={FILA}>
              <Box component="span" sx={{ minWidth: 0 }}>{ICONO[x.estado]} {x.musculo}
                {x.estado === 'listo' && !x.sobra ? null : <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{x.consejo}</Box>}
              </Box>
              <Box component="span" sx={{ whiteSpace: 'nowrap', textAlign: 'right' }}><b>{x.hechas}</b> · {x.min}-{x.max}
                <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{x.falta ? 'faltan ' + x.falta : ETIQUETA[x.estado]}</Box>
              </Box>
            </Box>
          ))}
        </Box>

        <Box>
          <b>Por sesión</b> <Box component="span" sx={{ color: 'text.secondary' }}>(series efectivas, sin calentamiento)</Box>
          {(r.sesiones as Fin[]).map((s) => (
            <Box key={s.id} sx={FILA}>
              <Box component="span" sx={{ minWidth: 0 }}>{s.nombre}<Box component="small" sx={{ display: 'block', color: COLOR_SESION[s.estado] }}>{s.texto}</Box></Box>
              <Box component="span" sx={{ whiteSpace: 'nowrap' }}><b>{s.hechas}</b>/{s.plan}</Box>
            </Box>
          ))}
        </Box>

        <Nota sx={{ m: 0 }}>Cuenta la serie que haces cerca del fallo (te quedan 0-3 reps). Por semana y músculo: ~6-8 series mantienen, 10-20 hacen crecer y más de 20 solo si recuperas bien. Por sesión, 10-20; si en las últimas series el peso o las reps se caen mucho, ya sobra. Empieza por abajo del rango y sube solo si progresas, duermes bien y tienes ganas de entrenar. El rango de cada músculo se cambia en ✏️ Editar objetivos.</Nota>
      </Box>
    </TarjetaPlegable>
  );
}
