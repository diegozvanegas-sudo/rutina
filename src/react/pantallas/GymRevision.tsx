// 🧭 Revisión de la semana (en 📊 Resumen del gym): cuánto llevas por músculo, cuánto falta, si con lo que queda llegas y
// qué hacer; cada sesión contra 15-25 series, el reparto de cada músculo por sesión, las series que se caen y si subir
// la próxima semana (solo si progresas y recuperas bien). En Hoy sale corta después del último entreno de la semana
// (RevisionGymHoy). La lógica está en src/revision-gym.js
import { TAMANO, ESQUINA } from '../tema';
import { Box, Button } from '@mui/material';
import { iso } from '../../fechas.js';
import { semanaActual, sesionesDeFecha } from '../../estado.js';
import { rutinaDe } from '../../descarga.js';
import { objetivosDe, tocaSemana } from '../../minicut-gym.js';
import { progresoMes } from '../../gym.js';
import { revisionSemana, porVenir, subirOQuedarse, recuperacionSemana, nivelDe, baseDe, NIVELES } from '../../revision-gym.js';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Nota } from '../ui/Textos';
import { Avance } from '../ui/Varios';
import { Tarjeta } from './HoyTarjetas';
import { cargaArticulaciones } from '../../progresion.js';
import { molestiasRecientes, ARTICULACIONES } from '../../articulaciones.js';
import { rutinaConExtras, semanaConExtras, extrasDeSemana } from '../../dia-extra.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const ICONO: Record<string, string> = { corto: '🔴', pasado: '🟠', va: '🔵', listo: '✅' };
const ETIQUETA: Record<string, string> = { corto: 'corto', pasado: 'pasado', va: 'va', listo: 'listo' };
const COLOR_SESION: Record<string, string> = { mucha: 'warning.main', alta: 'warning.main', bien: 'success.main', corta: 'text.secondary' };
const FILA = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', py: '6px', borderBottom: '1px solid', borderColor: 'divider' };
const NOMBRE_NIVEL = Object.fromEntries(NIVELES as [string, string][]);

// Todo lo de la semana `sem`: la revisión, la recuperación y si subir
function datos(estado: Fin, sem: number) {
  const rutina = rutinaDe([...estado.rutina, ...extrasDeSemana(estado, sem)], sem, estado) as Fin[], hoy = iso(), vienen = porVenir(rutina, sem, semanaActual(), hoy, sesionesDeFecha) as string[];
  const r = (revisionSemana as Fin)({ rutina, registros: estado.semanas[sem] || {}, objetivos: objetivosDe(sem, estado), mini: tocaSemana(sem, estado), porVenir: vienen }) as Fin;
  const subir = tocaSemana(sem, estado) ? { estado: 'quedarse', texto: '⚡ Minicut: no sumes series. Con menos comida no las recuperas; al terminar vuelven las tuyas.' } : (subirOQuedarse as Fin)(r.musculos, recuperacionSemana(estado.dias, sem, hoy), progresoMes(estado.semanas, rutinaConExtras(estado), sem)) as Fin;
  return { r, subir, vienen };
}
const Subir = ({ s }: { s: Fin }) => (
  <Box data-t="revision-subir" sx={{ display: 'grid', gap: '4px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: 'background.default' }}>
    <b>¿Subir la próxima semana?</b><span>{s.texto}</span>
  </Box>
);

export function RevisionSemana({ estado, sem }: { estado: Fin; sem: number }) {
  const { r, subir } = datos(estado, sem);
  if (!r.musculos.length) return null;
  const malos = r.musculos.filter((x: Fin) => x.estado === 'corto' || x.estado === 'pasado').length;
  return (
    <TarjetaPlegable vista="gym" clave="🧭 Revisión de la semana" titulo={<>🧭 Revisión de la semana{malos ? ' · ' + malos + ' por ajustar' : ' · vas bien'}</>} sx={{ mb: '14px' }}>
      <Box data-t="revision" sx={{ display: 'grid', gap: '10px', fontSize: TAMANO.nota }}>
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '10px', mb: '4px' }}>
            <span>Llevas <b>{r.hechas}</b> de {r.plan} series efectivas</span>
            <span>{r.quedan ? <>quedan <b>{r.quedan}</b></> : sem < semanaActual() ? 'semana cerrada' : ''}</span>
          </Box>
          <Avance parte={r.plan ? r.hechas / r.plan : 0} />
        </Box>

        <Box data-t="revision-consejos" sx={{ display: 'grid', gap: '6px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: 'background.default' }}>
          <b>Qué hacer</b>
          {(r.consejos as string[]).map((c) => <span key={c}>{c}</span>)}
        </Box>
        <Subir s={subir} />

        <Box>
          <b>Por músculo</b> <Box component="span" sx={{ color: 'text.secondary' }}>(hechas · rango por semana)</Box>
          {(r.musculos as Fin[]).map((x) => {
            const nivel = nivelDe([x.min, x.max], baseDe(x.musculo)) as string | null;
            return (
              <Box key={x.musculo} sx={FILA}>
                <Box component="span" sx={{ minWidth: 0 }}>{ICONO[x.estado]} {x.musculo}
                  {x.estado === 'listo' && !x.sobra ? null : <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{x.consejo}</Box>}
                  {x.reparto ? <Box component="small" data-t="revision-reparto" sx={{ display: 'block', color: 'warning.main' }}>⚖️ {x.reparto}</Box> : null}
                </Box>
                <Box component="span" sx={{ whiteSpace: 'nowrap', textAlign: 'right' }}><b>{x.hechas}</b> · {x.min}-{x.max}
                  <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{x.falta ? 'faltan ' + x.falta : ETIQUETA[x.estado]}{nivel ? ' · ' + NOMBRE_NIVEL[nivel].split(' ')[1].toLowerCase() : ''}</Box>
                </Box>
              </Box>
            );
          })}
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

        <CargaArticulaciones estado={estado} sem={sem} />

        <Nota sx={{ m: 0 }}>Cuenta la serie que haces cerca del fallo (te quedan 0-3 reps). Por semana y músculo: ~6-8 series mantienen, 10-20 hacen crecer y más de 20 solo si recuperas bien. Por sesión, 15-25 en total y ~6-8 de cada músculo (máximo ~10); si en las últimas series el peso o las reps se caen mucho, ya sobra. Empieza por abajo del rango y sube solo si progresas, duermes bien y tienes ganas de entrenar. El nivel de cada músculo (🛡️ mantener, 🌱 crecer, 🚀 avanzado) se elige en ✏️ Editar objetivos.</Nota>
      </Box>
    </TarjetaPlegable>
  );
}

// 🦴 Carga por articulación (src/progresion.js): series de la semana que cargan cada una, el fútbol como series estimadas
// (1 cada 15 minutos) y el promedio de las 4 semanas anteriores. ⚠️ si subió más de 30 % y te molestó en 14 días
function CargaArticulaciones({ estado, sem }: { estado: Fin; sem: number }) {
  const hoy = iso(), c = cargaArticulaciones(estado, sem, (s: number) => semanaConExtras(estado, s), molestiasRecientes(estado, hoy)) as Fin;
  if (!c.zonas.length) return null;
  const A = ARTICULACIONES as Record<string, string>;
  return (
    <Box data-t="revision-carga">
      <b>Carga por articulación</b> <Box component="span" sx={{ color: 'text.secondary' }}>(series · ⚽ estimado · promedio de 4 semanas)</Box>
      {(c.zonas as Fin[]).map((x) => (
        <Box key={x.zona} sx={FILA}>
          <Box component="span" sx={{ minWidth: 0 }}>{x.alerta ? '⚠️' : x.molestia ? '🤕' : '·'} {A[x.zona]}
            {x.alerta ? <Box component="small" sx={{ display: 'block', color: 'warning.main' }}>Subió {Math.round(x.sube * 100)} % y te molestó: baja 2-4 series que la carguen esta semana.</Box> : null}
          </Box>
          <Box component="span" sx={{ whiteSpace: 'nowrap', textAlign: 'right' }}><b>{x.series}</b>{x.futbol ? ' +⚽ ' + x.futbol : ''}
            <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{x.prom != null ? 'prom. ' + Math.round(x.prom) + (x.sube != null ? ' · ' + (x.sube >= 0 ? '+' : '') + Math.round(x.sube * 100) + ' %' : '') : 'sin historial'}</Box>
          </Box>
        </Box>
      ))}
      {c.partidos ? <Box component="small" sx={{ display: 'block', color: 'text.secondary', mt: '4px' }}>⚽ {c.partidos} {c.partidos === 1 ? 'partido' : 'partidos'} ({c.minutos} min) cuentan para rodilla, tobillo y cadera.</Box> : null}
    </Box>
  );
}

// En Hoy: después del último entreno de la semana (ya no queda ninguna sesión, sin contar el core), corta y con el enlace
export function RevisionGymHoy({ estado }: { estado: Fin }) {
  const sem = semanaActual(), { r, subir, vienen } = datos(estado, sem);
  if (!r.musculos.length || !r.hechas || vienen.some((id) => id !== 'core')) return null;
  const malos = r.musculos.filter((x: Fin) => x.estado === 'corto' || x.estado === 'pasado').length;
  return (
    <Tarjeta titulo="🧭 Tu semana de gym" datos={{ 'data-t': 'revision-gym-hoy' }} lado={<Box component="small" sx={{ color: malos ? 'warning.main' : 'success.main', fontWeight: 700 }}>{malos ? malos + ' por ajustar' : 'vas bien'}</Box>}>
      <span>Hiciste <b>{r.hechas}</b> de {r.plan} series efectivas.</span>
      <Avance parte={r.plan ? r.hechas / r.plan : 0} />
      {(r.consejos as string[]).slice(0, 2).map((c) => <span key={c}>{c}</span>)}
      <Subir s={subir} />
      <Button color="secondary" href="#gym/resumen" sx={{ justifySelf: 'start' }}>Ver la revisión completa →</Button>
    </Tarjeta>
  );
}
