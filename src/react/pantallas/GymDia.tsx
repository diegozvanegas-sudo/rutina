// 🏋️ Gym → un día de entreno: calentamiento, el ejercicio en el que vas (abierto, con el cursor listo), los demás en una
// fila, biseries, core, cardio, copiar el resumen y el análisis. React pinta; anotar es de las acciones de siempre
// (src/vistas/gym.js: serie, reps, peso, gym-rir, gym-ronda…).
// "＋ Serie" y la ronda de la biserie leen su campo junto al botón: esos botones llevan data-accion (los despacha main.js con
// el botón de verdad) y el campo de la serie es un <input> hermano del botón (Enter en él toca ese botón, main.js)
import { useEffect, useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, Card, Chip, IconButton, NativeSelect, OutlinedInput } from '@mui/material';
import { e, semanaActual } from '../../estado.js';
import { reloj, fechaCorta, iso, sumarDias } from '../../fechas.js';
import { comoLlegas, planCorto, seriesCortas, chequeoMensual, videoValido, buscarVideo } from '../../entreno-hoy.js';
import { horasSueno, hayPartido } from '../../registro.js';
import { esDescarga, esDescanso, filaDe, sinDescargas, rutinaDe } from '../../descarga.js';
import { diaEnMini, fechaDeSesion, semanaMiniGym } from '../../minicut-gym.js';
import { inclinadaDe } from '../../metas-semana.js';
import { AvisoPesos, FutbolHoy, Esencial, Ocupadas, AproxEjercicio, HoyVsUltima, ComoTeFue, CuidaArticulaciones } from './GymExtras';
import { DolorYPlan, EscalaDolor } from './GymDolor';
import { zonaPlanDe } from '../../dolor.js';
import { DescansoDia } from './GymDescanso';
import { juegaEl } from '../../futbol.js';
import { estadoFila, ultimoRegistro, resumenSemana, numero, formatoPeso, historial, records, ultimaSubida, estancamiento, logroSemana, seriesRaras,
  consejoRir, esCorporal, pasoDe, rirDeSerie, gruposDia, nombresBiserie, bajonReps, tieneVariantes, varianteEn, nombreConVariante, repsDe, CAMPOS_CARDIO, claveCardio, hayCardio, textoCardio, tiemposDia, duracion, ENTRENO_RARO, tiemposEjercicios, minutosTexto, mmss, numerosDia, textoCaminada, caminadaPuesta } from '../../gym.js';
import { resumenEjercicios, ICONO_SEMAFORO } from '../../analisis.js';
import { ARTICULACIONES } from '../../articulaciones.js';
import { piezasGym, textoDia, entrenoHoy, minutosEntreno, entrenoQuieto, molestiaHoy, molestiaReciente, zonaMolestiaHoy, articulacionesDe, veredictoFila } from '../../vistas/gym.js';
import { calentamiento } from './GymCalentamiento';
import { analisis } from './GymAnalisis';
import { accion } from '../acciones';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Campo, CampoLargoSolo, CampoSolo } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { Nota } from '../ui/Textos';
import { Avance, Cifras, Opciones } from '../ui/Varios';
import { Linea, TablaDatos } from '../ui/Graficos';
import { diaDelEjercicio } from '../../rutina-versiones.js';
import { rutinaConExtras, semanaConExtras } from '../../dia-extra.js';
import { EditarExtra } from './GymDiaExtra';
import { EditorEjercicios } from './Editar';
import { esquemaDe } from '../../vistas/editar.js';
import { GymDecision, SiguienteSerie } from './GymDecision';
import { FASES } from '../../progresion.js';
import { textoTopeGuardado, topeConocido, topeDe, topeEnDiscos } from '../../maquinas-tope.js';
import { unidadParaHoja } from '../../gym-rapido.js';
import { modoFoco, cuantosPendientes } from '../../gym-foco.js';
import { modoGym, puedeElegirModo } from '../../gym-modo.js';
import { miRol, correoSesion, esCuentaCliente } from '../../permisos.js';
import GymFoco from './GymFoco';
import { GymToque } from './GymToque';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const G = piezasGym as Fin;
const directoHoy = () => esCuentaCliente() || modoGym((e() as Fin).config, miRol(), correoSesion()) === 'directo';
// 👆 Directo en la semana de hoy: la tarjeta corta (lo demás en «Más») y anotar de un toque. Una semana pasada se ve completa
const cortoEn = (sem: number) => sem === semanaActual() && directoHoy();
// Lo que todavía se anota como siempre: segundos y peso corporal (la biserie no llega aquí: va por rondas)
const conToque = (f: Fin, ej: Fin) => f.unidad !== 's' && !ej.calentamiento && !esCorporal(ej);
const VISTA = 'gym';
const FILA = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' };
const GRIS = { fontSize: TAMANO.nota, color: 'text.secondary', '& b': { color: 'text.primary' } };
// Toques de 40 px como mínimo, también en los enlaces y botones chicos (se usan con el celular en la mano, sudando)
const ENLACE = { minHeight: 40, p: 0, minWidth: 0, color: 'info.main', fontWeight: 400, fontSize: TAMANO.nota, textDecoration: 'underline', justifyContent: 'flex-start', textAlign: 'left', '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' } };
const MINI = { minHeight: 40, borderRadius: 999, fontSize: TAMANO.chica };
// Color de la fila según cómo va: falta (amarillo), completo (verde), sube peso (azul)
const BORDE: Record<string, string> = { falta: tokens.amarillo, completo: tokens.verde, sube: tokens.azul };
const CONTADOR: Record<string, { bgcolor: string; color: string }> = {
  falta: { bgcolor: tokens.amarillo, color: tokens.amarilloInk }, completo: { bgcolor: tokens.verde, color: tokens.brandInk }, sube: { bgcolor: tokens.azul, color: tokens.azulInk },
};
const Contador = ({ color, children, sx }: { color?: string; children: ReactNode; sx?: object }) => (
  <Box component="span" sx={{ fontWeight: 800, fontSize: TAMANO.base, p: '2px 10px', borderRadius: 999, bgcolor: tokens.surface2, fontVariantNumeric: 'tabular-nums', ...(color ? CONTADOR[color] : null), ...sx }}>{children}</Box>
);
const TIPO: Record<string, { bgcolor: string; color: string }> = { top: { bgcolor: tokens.topFondo, color: tokens.topInk }, 'back-off': { bgcolor: tokens.azulFondo, color: tokens.backoffInk } };

// 🗂️ El día de un ejercicio: en la rutina de ahora o, en una semana pasada, en la de ese momento (src/rutina-versiones.js)
// o en un ＋ día extra
const diaDe = (ej: Fin) => (((diaDelEjercicio(e(), ej) as Fin) || {}).d || (rutinaConExtras(e()) as Fin[]).find((d) => d.ejercicios.includes(ej))) as Fin;
const regs = (sem: number) => (e() as Fin).semanas[sem] || {};
// ⏱ Cuánto tomó cada ejercicio ese día (gym.js tiemposEjercicios: con la hora de cada serie anotada en vivo)
const tiemposDe = (d: Fin, sem: number) => { const f = (tiemposDia(d, sem, e()) as Fin).fuerza; return tiemposEjercicios(d.ejercicios, regs(sem), f ? f.inicio : null) as Record<string, Fin>; };
// Con una sola serie y nada antes no hay tiempo que mostrar
const conTiempo = (t: Fin) => !!t && !(t.aproximado && t.series < 2);
function lineaTiempo(ej: Fin, d: Fin, sem: number) {
  const t = tiemposDe(d, sem)[ej.id];
  if (!conTiempo(t)) return null;
  const antes = sem > 1 ? tiemposDe(d, sem - 1)[ej.id] : null;
  return (
    <Box data-t="tiempo-ej" sx={{ fontSize: TAMANO.chica, color: 'text.secondary', m: '2px 0 6px' }}>
      ⏱ <b>{minutosTexto(t.ms)}</b>{t.aproximado ? ' desde la 1.ª serie' : ''}{t.descanso ? ' · descanso medio ' + mmss(t.descanso) : ''}{conTiempo(antes) ? ' · la semana pasada ' + minutosTexto(antes.ms) : ''}
      {t.descansos && t.descansos.length ? (
        <Box component="span" data-t="descansos-ej" sx={{ display: 'block' }}>
          😮‍💨 Descansos: {(t.descansos as Fin[]).map((x, i) => { const pasado = !!x.plan && x.seg > x.plan + 30; return <Box component="span" key={i} title={x.plan ? 'Plan ' + mmss(x.plan) : undefined} sx={{ color: pasado ? 'warning.main' : 'inherit', fontWeight: pasado ? 700 : 400 }}>{i ? ' · ' : ''}{mmss(x.seg)}{!t.plan && x.plan ? ' /' + mmss(x.plan) : ''}</Box>; })}{t.plan ? ' (plan ' + mmss(t.plan) + ')' : ''}
        </Box>
      ) : null}
    </Box>
  );
}
// ⏱ Los números del día: una línea siempre a la vista y, al abrir, todo (contra la semana pasada) y cada ejercicio
const kgTexto = (n: number) => n.toLocaleString('es-CO') + ' kg';
function compara(ahora: number | null, antes: number | null, menosEsMejor: boolean, fmt: (n: number) => string) {
  if (ahora == null || antes == null || !antes) return undefined;
  const dif = ahora - antes;
  if (Math.abs(dif) / antes < 0.03) return 'igual que la semana pasada';
  const mejor = menosEsMejor ? dif < 0 : dif > 0;
  return (mejor ? '✓ ' : '') + (dif > 0 ? '+' : '−') + fmt(Math.abs(dif)) + ' vs la semana pasada';
}
function TiemposPorEjercicio({ d, sem }: { d: Fin; sem: number }) {
  const t = tiemposDe(d, sem), filas = (d.ejercicios as Fin[]).filter((ej) => conTiempo(t[ej.id]));
  const n = numerosDia(d.ejercicios, regs(sem)) as Fin, a = sem > 1 ? numerosDia(d.ejercicios, regs(sem - 1)) as Fin : null;
  if (!n.series) return null;
  const total = filas.reduce((x, ej) => x + t[ej.id].ms, 0), conTiempos = n.conHora > 1;
  const min = (ms: number) => minutosTexto(ms), ms = (x: number) => minutosTexto(x * 60000);
  const pct = (x: number) => (n.trabajoMs ? Math.round((x / n.trabajoMs) * 100) + ' %' : '');
  const linea = [conTiempos ? '⏱ ' + min(n.trabajoMs) + ' entrenando' : null, conTiempos && n.descansoMs ? '😮‍💨 ' + min(n.descansoMs) + ' descansando' : null, n.series + ' series', n.kg ? kgTexto(n.kg) : null].filter(Boolean).join(' · ');
  return (
    <Box data-t="numeros-dia" sx={{ mb: '12px' }}>
      <Box component="p" data-t="numeros-linea" sx={{ m: '0 0 4px', fontSize: TAMANO.nota }}>{linea}</Box>
      <Desplegable titulo={'📊 Tiempos y números de hoy' + (filas.length ? ' (' + filas.length + ' ejercicios)' : '')}>
        {conTiempos ? <Cifras datos={[
          { titulo: '⏱ Entrenando', valor: min(n.trabajoMs), nota: compara(n.trabajoMs / 60000, a && a.conHora > 1 ? a.trabajoMs / 60000 : null, true, ms) || 'de la 1.ª a la última serie' },
          { titulo: '😮‍💨 Descansando', valor: min(n.descansoMs), nota: pct(n.descansoMs) + ' del entreno · ' + n.descansos + ' descansos' },
          { titulo: 'Descanso medio', valor: n.descansoMedio != null ? mmss(n.descansoMedio) : '—', nota: [n.pasados ? '⚠️ ' + n.pasados + ' de ' + n.descansos + ' pasados (+30 s del plan)' : n.descansos ? '✓ todos dentro del plan' : '', compara(n.descansoMedio, a ? a.descansoMedio : null, true, (x) => mmss(Math.round(x)))].filter(Boolean).join(' · '), color: n.pasados > n.descansos / 3 ? tokens.amarillo : undefined },
          { titulo: '🔁 Cambiando de ejercicio', valor: n.cambios ? min(n.cambioMs) : '—', nota: n.cambios ? n.cambios + ' cambios · ' + mmss(n.cambioMedio) + ' cada uno' : undefined },
          { titulo: 'Ritmo', valor: n.seriesHora != null ? n.seriesHora.toLocaleString('es-CO') + ' series/h' : '—', nota: n.kgMinuto ? n.kgMinuto.toLocaleString('es-CO') + ' kg por minuto' : undefined },
        ]} /> : <Nota sx={{ mt: 0 }}>Los tiempos salen con las series que anotas en vivo (cada una guarda su hora).</Nota>}
        <Cifras datos={[
          { titulo: 'Series', valor: n.series, nota: compara(n.series, a ? a.series : null, false, (x) => String(Math.round(x))) },
          { titulo: 'Reps', valor: n.reps.toLocaleString('es-CO'), nota: compara(n.reps, a ? a.reps : null, false, (x) => String(Math.round(x))) },
          { titulo: 'Kg levantados', valor: n.kg ? kgTexto(n.kg) : '—', nota: compara(n.kg, a ? a.kg : null, false, (x) => kgTexto(Math.round(x))) || 'peso × reps (los discos no se suman)' },
          { titulo: 'Ejercicios', valor: n.ejercicios + ' de ' + (d.ejercicios as Fin[]).length },
        ]} />
        {n.pausas ? <Nota>⏸ {n.pausas === 1 ? '1 pausa' : n.pausas + ' pausas'} de más de 15 min (no cuentan como descanso).</Nota> : null}
        {filas.length ? <Box component="h3" sx={{ fontSize: TAMANO.media, m: '8px 0 4px' }}>⏱ Por ejercicio</Box> : null}
      <Box component="ul" data-t="tiempos-ej" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '2px' }}>
        {filas.map((ej) => { const x = t[ej.id]; return (
          <Box component="li" key={ej.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: '10px', p: '6px 0', borderBottom: '1px solid', borderColor: 'divider', fontSize: TAMANO.nota }}>
            <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{ej.nombre} <Box component="small" sx={{ color: 'text.secondary' }}>· {x.series} {x.series === 1 ? 'serie' : 'series'}{x.descanso ? ' · desc. ' + mmss(x.descanso) : ''}</Box></Box>
            <b style={{ whiteSpace: 'nowrap' }}>{minutosTexto(x.ms)}{x.aproximado ? '*' : ''}</b>
          </Box>
        ); })}
      </Box>
      {filas.length ? <Box component="p" sx={{ fontSize: TAMANO.chica, color: 'text.secondary', m: '6px 0 0' }}>Suman {minutosTexto(total)}. Cada uno cuenta desde que terminaste el anterior: montar, series y descansos.{filas.some((ej) => t[ej.id].aproximado) ? ' * Desde su primera serie (antes no hubo nada cerca).' : ''}</Box> : null}
      </Desplegable>
    </Box>
  );
}

// ---------- 🚦 Antes de entrenar: cómo llegas hoy (src/entreno-hoy.js) ----------
const datosHoy = (d: Fin) => comoLlegas(e() as Fin, d) as Fin;
// ⏱ Series de menos hoy por la versión corta, en el día de ese ejercicio
const menosHoy = (ej: Fin, sem: number) => {
  const d = diaDe(ej), c = d && G.cortoHoy(d, sem);
  return c ? c.menos || 0 : 0;
};
const OPC_SUENO: [number, string][] = [[1, '😴 Poco'], [2, '😐 Normal'], [3, '😃 Bien']];
const OPC_ENERGIA: [number, string][] = [[1, '🪫 Baja'], [2, '🔋 Normal'], [3, '⚡ Alta']];
const OPC_TRAGO: [number, string][] = [[-1, 'No'], [1, '🍹 1-2 tragos'], [2, '🍻 3 o más']];
const OPC_ESTRES: [number, string][] = [[1, '😌 Bajo'], [2, '😐 Normal'], [3, '😫 Alto']];
const OPC_DOLOR: [number, string][] = [[1, 'Nada'], [2, '🙂 Algo'], [3, '🥵 Mucho']];
const OPC_GANAS: [number, string][] = [[1, '🙁 Pocas'], [2, '🙂 Normales'], [3, '🔥 Muchas']];
const OPC_MIN: number[] = [30, 45, 60];
function Fichas({ k, opciones, activa, nombre }: { k: string; opciones: [number, string][]; activa: number | null; nombre: string }) {
  return (
    <Box role="group" aria-label={nombre} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
      <Box component="span" sx={{ flexBasis: { xs: '100%', sm: 'auto' }, minWidth: { sm: 76 }, fontSize: TAMANO.nota, color: 'text.secondary' }}>{nombre}</Box>
      {opciones.map(([n, t]) => { const si = activa === n; return <Chip key={n} clickable aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={t} onClick={() => accion('gym-listo', { k, v: n })} sx={{ minHeight: 36 }} />; })}
    </Box>
  );
}
// Estrés, dolor muscular y ganas: opcionales, plegados en una fila (abiertos si ya respondiste alguno)
function MasDeHoy({ l }: { l: Fin }) {
  const algo = l.estres != null || l.dolor != null || l.motivacion != null, [ver, poner] = useState(algo);
  if (!ver) return <Chip clickable variant="outlined" data-t="antes-mas" label="＋ Estrés, dolor muscular y ganas" onClick={() => poner(true)} sx={{ justifySelf: 'start', minHeight: 36 }} />;
  return (
    <Box data-t="antes-mas-campos" sx={{ display: 'grid', gap: '8px' }}>
      <Fichas k="estres" nombre="Estrés" opciones={OPC_ESTRES} activa={l.estres ?? null} />
      <Fichas k="dolor" nombre="Dolor muscular" opciones={OPC_DOLOR} activa={l.dolor ?? null} />
      <Fichas k="motivacion" nombre="Ganas" opciones={OPC_GANAS} activa={l.motivacion ?? null} />
    </Box>
  );
}
const COLOR_NIVEL: Record<string, string> = { full: tokens.verde, normal: tokens.azul, suave: tokens.amarillo };
function AntesDeEntrenar({ d, sem }: { d: Fin; sem: number }) {
  const { l, horas, sueno, trago, tragoAntojo, lectura } = datosHoy(d), respondido = !!(l.energia && sueno), [abierto, ponerAbierto] = useState(!respondido);
  const directo = directoHoy(), cliente = esCuentaCliente();
  if (sem !== semanaActual()) return null;
  const corto = l.min ? G.cortoHoy(d, sem) as Fin : null, total = (planCorto(gruposDia(d.ejercicios), 999, regs(sem)) as Fin).total;
  const resumen = [cliente ? 'Antes de empezar' : lectura ? lectura.icono + ' ' + lectura.titulo : '🚦 ¿Cómo llegas hoy?', l.descarga ? '🔻 liviano' : null, l.min ? '⏱ ' + l.min + ' min' + (corto.fuera.length ? ' (' + corto.fuera.length + ' fuera)' : '') : null].filter(Boolean).join(' · ');
  return (
    <Card component="section" data-t="antes" sx={{ mb: '12px', p: 0, borderLeft: '5px solid', borderLeftColor: lectura ? COLOR_NIVEL[lectura.nivel] : 'divider' }}>
      <ButtonBase aria-expanded={abierto} onClick={() => ponerAbierto(!abierto)}
        sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', minHeight: 48, p: '8px 14px', font: 'inherit', color: 'text.primary', textAlign: 'left', gap: '10px', '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' } }}>
        <b>{resumen}</b><Box component="span" aria-hidden="true" sx={{ color: 'text.secondary' }}>{abierto ? '▾' : '▸'}</Box>
      </ButtonBase>
      {abierto ? (
        <Box sx={{ display: 'grid', gap: '8px', p: '0 14px 12px' }}>
          <Fichas k="sueno" nombre="Dormí" opciones={OPC_SUENO} activa={sueno} />
          {!cliente && horas != null && l.sueno == null ? <Box sx={{ ...GRIS, mt: '-4px' }}>Según Hoy dormiste <b>{String(horas).replace('.', ',')} h</b>: toca otra opción si no fue así.</Box> : null}
          <Fichas k="energia" nombre="Energía" opciones={OPC_ENERGIA} activa={l.energia ?? null} />
          <Fichas k="trago" nombre="Anoche tomé" opciones={OPC_TRAGO} activa={l.trago ?? (trago || null)} />
          {!cliente && tragoAntojo && l.trago == null ? <Box sx={{ ...GRIS, mt: '-4px' }}>Ayer anotaste un trago en 🍟 Antojos: toca otra opción si no fue así.</Box> : null}
          {cliente ? null : <MasDeHoy l={l} />}
          <Box role="group" aria-label="Tiempo que tengo" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <Box component="span" sx={{ flexBasis: { xs: '100%', sm: 'auto' }, minWidth: { sm: 76 }, fontSize: TAMANO.nota, color: 'text.secondary' }}>Tengo</Box>
            {OPC_MIN.map((n) => { const si = l.min === n; return <Chip key={n} clickable aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={n + ' min'} onClick={() => accion('gym-listo', { k: 'min', v: n })} sx={{ minHeight: 36 }} />; })}
            <Chip clickable aria-pressed={!l.min} color={!l.min ? 'primary' : 'default'} variant={!l.min ? 'filled' : 'outlined'} label="Todo" onClick={() => accion('gym-listo', { k: 'min', v: 0 })} sx={{ minHeight: 36 }} />
          </Box>
          {/* 🔻 Descargar hoy: 15 % menos de peso en cada ejercicio, solo hoy (src/descarga.js metaLiviana) */}
          {esDescarga(sem, e()) ? null : (
            <Box role="group" aria-label="Peso de hoy" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <Box component="span" sx={{ flexBasis: { xs: '100%', sm: 'auto' }, minWidth: { sm: 76 }, fontSize: TAMANO.nota, color: 'text.secondary' }}>Peso</Box>
              <Chip clickable data-t="liviano" aria-pressed={!!l.descarga} color={l.descarga ? 'primary' : 'default'} variant={l.descarga ? 'filled' : 'outlined'} label="🔻 Descargar hoy (−15 %)" onClick={() => accion('gym-listo', { k: 'descarga', v: 1 })} sx={{ minHeight: 36 }} />
              {!directo && l.descarga ? <Box component="span" sx={{ ...GRIS, flexBasis: '100%' }}>Cada ejercicio te dice su peso liviano: mismas series y reps, deja 3-4 en reserva. Mañana vuelves a lo normal.</Box>
                : !directo && lectura && lectura.nivel === 'suave' ? <Box component="span" sx={{ ...GRIS, flexBasis: '100%' }}>¿Muy cansado? Con 🔻 te bajo el peso de cada ejercicio solo por hoy.</Box> : null}
            </Box>
          )}
          {lectura && !directo ? (
            <Box data-t="lectura" sx={{ p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: lectura.nivel === 'suave' ? tokens.amarilloFondo : tokens.surface2, fontSize: TAMANO.nota, display: 'grid', gap: '4px' }}>
              <b>{lectura.icono} {lectura.titulo}</b><span>{lectura.texto}</span>
              {(lectura.consejos as string[]).map((c) => <Box component="span" key={c} sx={{ color: 'text.secondary' }}>• {c}</Box>)}
            </Box>
          ) : lectura && directo && lectura.nivel === 'suave' ? (
            <Box data-t="lectura" sx={{ fontSize: TAMANO.nota, overflowWrap: 'anywhere', minWidth: 0 }}>{l.descarga ? 'Hoy: 15 % menos de peso.' : 'Hoy: mismo peso de la última vez.'}</Box>
          ) : null}
          <Box sx={GRIS}>{corto
            ? (corto.fuera.length || corto.menos ? <>⏱ Versión de <b>~{corto.minutos} min</b> (todo son ~{total}):{corto.menos ? <> <b>{corto.menos === 1 ? 'una serie' : '2 series'} menos</b> en cada ejercicio (así entran todos los músculos)</> : null}{corto.fuera.length ? <>{corto.menos ? ' y' : ''} {corto.fuera.length} ejercicio{corto.fuera.length > 1 ? 's' : ''} pasa{corto.fuera.length > 1 ? 'n' : ''} al final como «Hoy no entra»</> : null}.</> : <>⏱ Todo cabe en {l.min} min (~{total}).</>)
            : <>Lo que falta del día: <b>~{total} min</b>. Si tienes menos, elige cuánto y dejo lo principal.</>}</Box>
        </Box>
      ) : null}
    </Card>
  );
}

// ⬆ Los ejercicios en los que hoy toca subir el peso (aún sin empezar), en una línea
function TocaSubir({ d, sem }: { d: Fin; sem: number }) {
  if (sem !== semanaActual() || directoHoy()) return null;
  const fuera = G.fueraHoy(d, sem) as Set<string>, lista = (d.ejercicios as Fin[]).filter((ej) => !fuera.has(ej.id) && ((r) => r.sube && !r.hechas)(G.resumenEj(ej, sem)));
  if (!lista.length) return null;
  const t = G.subidasDelDia(d, sem) as Fin, fase = (FASES as Fin)[t.fase];
  return (
    <Box data-t="toca-subir" sx={{ m: '0 0 12px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.subeFondo, borderLeft: '4px solid', borderLeftColor: tokens.azul, fontSize: TAMANO.nota }}>
      <Box component="b" sx={{ color: 'info.main' }}>⬆ Hoy toca subir en {lista.length}:</Box> {lista.map((ej) => ej.nombre).join(', ')}
      <Box component="small" data-t="tope-subidas" sx={{ display: 'block', color: 'text.secondary' }}>🎚️ {fase.nombre}: hoy suben máximo {t.tope}{t.candidatos > t.tope ? ' de ' + t.candidatos + ' (lo principal primero; los demás suman 1 rep)' : ''}. {fase.texto}{t.proteinaBaja ? ' Tu proteína va en ' + String(Math.round(t.gkg * 10) / 10).replace('.', ',') + ' g/kg (meta 1,6): por eso sube uno menos.' : ''}</Box>
    </Box>
  );
}

// 📏📸 Cada 4 semanas: medidas (en Dieta → Peso) y foto de progreso. Solo sale cuando toca
export function ChequeoMensual() {
  const c = chequeoMensual((e() as Fin).dias, iso()) as Fin;
  if (!c.medida.toca && !c.foto.toca) return null;
  const hace = (x: Fin) => (x.dias == null ? 'nunca' : 'hace ' + x.dias + ' días');
  return (
    <Box data-t="chequeo-mensual" sx={{ m: '0 0 12px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2, fontSize: TAMANO.nota, display: 'grid', gap: '6px' }}>
      <b>📅 Revisión de cada 4 semanas</b>
      {c.medida.toca ? <Box sx={FILA}><span>📏 Medidas: <Box component="span" sx={GRIS}>{hace(c.medida)}</Box></span><Button size="small" color="secondary" href="#dieta/peso" sx={MINI}>Medirme →</Button></Box> : null}
      {c.foto.toca ? <Box sx={FILA}><span>📸 Foto de frente, lado y espalda: <Box component="span" sx={GRIS}>{hace(c.foto)}</Box></span><Button size="small" color="secondary" onClick={() => accion('gym-foto')} sx={MINI}>✓ Ya me la tomé</Button></Box> : null}
      <Box component="small" sx={{ color: 'text.secondary' }}>El peso solo engaña cuando ganas músculo: la cintura y la foto dicen la verdad. La foto queda en tu celular, aquí solo la fecha.</Box>
    </Box>
  );
}
function textoRegistro(r: Fin) {
  if (!r) return '—';
  const p = numero(r.peso), peso = p != null ? formatoPeso(p) : String(r.peso || '').trim();
  return (peso ? peso + ' ' + (r.unidad || 'kg') : 'sin peso') + (r.reps ? ' · ' + r.reps : '');
}

// ---------- Una fila de series (Top, Back-off, Series) ----------
const cuando = (s: number, sem: number) => (s === 0 ? 'antes de la app' : s === sem ? 'esta semana' : 'semana ' + s + ' (hace ' + (sem - s) + ' sem)');
// ⚡ ¿El ejercicio se hace en un día de minicut? Ahí no se pide subir ni se dice que está estancado
const enMiniEj = (ej: Fin, sem: number) => !esDescarga(sem, e()) && diaEnMini(((semanaConExtras as Fin)(e(), sem) as Fin[]).find((d) => d.ejercicios.some((x: Fin) => x.id === ej.id)), sem, e());
function lineaFuerza(ej: Fin, i: number, sem: number, v: Fin, conMeta: boolean) {
  const est0 = e() as Fin, hist = historial(sinDescargas(est0.semanas, est0), rutinaConExtras(est0, sem), ej, i, sem, v) as Fin[];
  if (!hist.length) return null;
  const u = hist[0].unidad, rec = (records(hist) as Fin[]).find((p) => p.semana === sem && sem > 0);
  const sub = ultimaSubida(hist) as Fin, est = estancamiento(hist.filter((p) => p.semana < sem && !(p.semana && semanaMiniGym(p.semana, est0)))) as Fin, gris = { fontSize: TAMANO.nota, color: 'text.secondary', mt: '2px', '& b': { color: 'text.primary' } };
  if (rec) return <Box sx={{ fontSize: TAMANO.nota, fontWeight: 700, color: 'warning.main', mt: '2px' }}>🏆 Récord: 1RM estimado <b>{G.rm(rec.rm)} {u}</b> (antes {G.rm(rec.antes)})</Box>;
  // Logro apenas se anota: más peso que nunca o superaste la marca que te tenía quieto
  const logro = sem > 0 ? logroSemana(hist, sem) as Fin : null, verde = { fontSize: TAMANO.nota, fontWeight: 700, color: 'success.main', mt: '2px' };
  if (logro && logro.tipo === 'peso') return <Box data-t="logro" sx={verde}>⬆ Subiste a <b>{formatoPeso(logro.a)} {u}</b>: tu peso más alto (antes {formatoPeso(logro.de)})</Box>;
  if (logro) return <Box data-t="logro" sx={verde}>💪 Superaste tu marca: <b>{formatoPeso(logro.ahora.peso)} {u} × {logro.ahora.reps}</b> (antes {formatoPeso(logro.antes.peso)} × {logro.antes.reps})</Box>;
  // En la semana de descarga no se repite "haz una descarga": ya se está haciendo
  if (est && est.estancado && !esDescarga(sem, est0) && !enMiniEj(ej, sem)) return (
    <Box sx={{ ...gris, color: 'warning.main' }}>⏸ {est.semanas} entrenos sin superar <b>{formatoPeso(est.mejor.peso)} {u} × {est.mejor.reps}</b>
      <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{consejoRir(G.rirReciente(ej, i, sem, v), true) || G.consejo(ej, est.semanas)}</Box></Box>
  );
  if (sub) return <Box sx={gris}>📈 Última subida: {formatoPeso(sub.de)} → <b>{formatoPeso(sub.a)} {u}</b> · {cuando(sub.semana, sem)}</Box>;
  return hist.length >= 2 && !conMeta ? <Box sx={gris}>Aún no has subido el peso: llega al tope de reps en todas las series para subir.</Box> : null;
}

// ⚠️ Series que se salen del esquema: se pregunta si quedaron incompletas (así no cuentan en la fuerza)
function avisosRaros(f: Fin, sem: number, clave: string, reg: Fin, ult: Fin) {
  const chip = { ...MINI, p: '4px 10px', fontWeight: 700, bgcolor: 'background.paper', color: 'text.primary', border: '1px solid', borderColor: 'divider' };
  return (seriesRaras(f, reg, ult) as Fin[]).filter((x) => x.estado !== 'ok').map((x) => {
    const datos = { sem, clave, i: x.i };
    return x.estado === 'incompleta'
      ? <Box key={x.i} sx={{ mt: '6px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2, color: 'text.secondary', fontSize: TAMANO.nota }}>
          {x.i === 'p' ? 'Registro marcado como mal anotado' : 'Serie ' + (x.i + 1) + ' marcada como incompleta'}: no cuenta en la fuerza. <Button variant="text" onClick={() => accion('gym-raro', { ...datos, v: 'quitar' })} sx={ENLACE}>Deshacer</Button>
        </Box>
      : <Box key={x.i} sx={{ display: 'grid', gap: '6px', mt: '6px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.amarilloFondo, color: 'warning.main', fontSize: TAMANO.nota }}>
          <span>⚠️ {x.texto}. ¿{x.i === 'p' ? 'Peso mal anotado' : 'Registro incompleto'}?</span>
          <Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <Button size="small" onClick={() => accion('gym-raro', { ...datos, v: 'inc' })} sx={chip}>Sí, que no cuente</Button>
            <Button size="small" onClick={() => accion('gym-raro', { ...datos, v: 'ok' })} sx={chip}>No, está bien</Button>
          </Box>
        </Box>;
  });
}

// ⚖️ Una línea: qué hacer con el peso (src/veredicto.js) y, si algo dolió, el último peso sin dolor
const COLOR_VEREDICTO: Record<string, string> = { sube: 'info.main', mantener: 'text.secondary', igual: 'warning.main', baja: 'error.main', plan: 'text.secondary' };
function Veredicto({ v }: { v: Fin }) {
  const u = v.mismo.unidad;
  return (
    <Box data-t="veredicto" data-tipo={v.tipo} sx={{ fontSize: TAMANO.chica, color: COLOR_VEREDICTO[v.tipo] }}>
      {v.icono} {v.titulo ? <b>{v.titulo}</b> : null}{v.titulo ? ' · ' : '📅 '}<Box component="span" sx={v.tipo === 'mantener' || v.tipo === 'plan' ? null : { color: 'text.secondary' }}>{v.texto}</Box>
      {v.sinDolor ? <Box component="span" data-t="sin-dolor" sx={{ display: 'block', color: 'success.main' }}>🩹 Último peso sin dolor: <b>{formatoPeso(v.sinDolor.peso)} {u} × {v.sinDolor.reps}</b></Box> : null}
    </Box>
  );
}

// 🔋 «Te quedaban»: los chips van a la serie recién hecha; con 2 o más series, una línea con el RIR de cada una
// (tocar una la elige para corregirla). src/gym.js rirDeSerie / ponerRir
function RirSeries({ reg, clave }: { reg: Fin; clave: string }) {
  const n = repsDe(reg.reps).length, elegida = G.rirSerie(clave) as number | undefined, k = elegida != null && elegida < n ? elegida : n - 1;
  const actual = rirDeSerie(reg, k), cual = k === n - 1 && elegida == null ? 'la última serie' : 'la serie ' + (k + 1);
  return (
    <Box sx={{ display: 'grid', gap: '4px' }}>
      <Box role="group" aria-label={'¿Cuántas reps te quedaban en ' + cual + '?'} title={'¿Cuántas reps te quedaban en ' + cual + '?'} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 8px', fontSize: TAMANO.chica, color: 'text.secondary' }}>
        <span>Te quedaban{n > 1 ? ' (serie ' + (k + 1) + ')' : ''}:</span>
        <Box component="span" sx={{ display: 'flex', gap: '5px' }}>
          {[0, 1, 2, 3, 4].map((v) => { const si = actual === v; return <Chip key={v} clickable size="small" aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={v === 4 ? '4+' : v} onClick={() => accion('gym-rir', { fila: clave, v, serie: k })} sx={{ minWidth: 38 }} />; })}
        </Box>
      </Box>
      {n > 1 ? (
        <Box data-t="rir-series" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 6px', fontSize: TAMANO.mini, color: 'text.secondary' }}>
          <span>RIR por serie:</span>
          {Array.from({ length: n }, (_, j) => { const r = rirDeSerie(reg, j); return (
            <Chip key={j} clickable size="small" variant={j === k ? 'filled' : 'outlined'} aria-pressed={j === k} aria-label={'Serie ' + (j + 1) + ': ' + (r == null ? 'sin RIR' : 'te quedaban ' + r) + '. Tocar para corregir'}
              label={(j + 1) + ': ' + (r == null ? '—' : r === 4 ? '4+' : r)} onClick={() => accion('gym-rir-serie', { fila: clave, k: j })} sx={{ minHeight: 28, fontSize: TAMANO.mini }} />); })}
        </Box>
      ) : null}
    </Box>
  );
}

// «Te quedaban» de la serie que vas a anotar. Sin esto, «＋ Serie» no guarda. En segundos no se pide.
function RirAntes({ clave }: { clave: string }) {
  const actual = G.rirPorAnotar(clave) as number | undefined;
  return (
    <Box role="group" data-rir-antes={clave} aria-label="¿Cuántas te quedaban en la serie que vas a anotar?" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', minWidth: 0, fontSize: TAMANO.chica, color: 'text.secondary' }}>
      <span>Te quedaban:</span>
      {[0, 1, 2, 3, 4].map((v) => { const si = actual === v; return <Chip key={v} clickable size="small" aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={v === 4 ? '4+' : v} onClick={() => accion('gym-rir-antes', { fila: clave, v })} sx={{ minWidth: 44, minHeight: 44 }} />; })}
    </Box>
  );
}

// Si el peso escrito (sin reps) pasa el tope de la máquina, el campo muestra el tope. Al anotar la serie se guarda ese.
function pesoDelCampo(reg: Fin, meta: Fin) {
  const escrito = numero(reg.peso);
  const tope = meta && meta.topeMaquina ? numero(meta.peso) : null;
  if (tope != null && !repsDe(reg.reps).length && escrito != null && escrito > tope + 0.01) return String(tope).replace('.', ',');
  return reg.peso || '';
}

// sinRapida: en una biserie las series se anotan por ronda. En un ejercicio el botón va en la fila que sigue, o en la última si el plan ya se cumplió («＋ Otra serie»).
function fila(f: Fin, sem: number, clave: string, ej: Fin, i: number, sinRapida: boolean, simple = false, toque = false) {
  // 🔻 En descarga: la mitad de las series, el peso de la última semana normal y sin "sube" (src/descarga.js)
  const todo = e() as Fin, descarga = esDescarga(sem, todo), mini = !!ej && enMiniEj(ej, sem), fd = filaDe(f, sem, todo) as Fin;
  const reg = regs(sem)[clave] || {}, est = estadoFila(fd, reg) as Fin, filtro = ej && G.filtroEn(ej, sem, G.sufijoDe(clave));
  const ult = (ultimoRegistro as Fin)(sinDescargas(todo.semanas, todo), f, sem, filtro, rutinaConExtras(todo, sem)), meta = G.metaDe(f, ult, sem) as Fin;
  // El mismo peso que se guarda al anotar con el campo vacío
  const sug = G.pesoDeHoy(f, ej, sem, filtro) as Fin;
  const unidad = unidadParaHoja(reg, ult, sug), calent = !!(ej && ej.calentamiento), conCuerpo = calent || esCorporal(ej), corporal = conCuerpo ? G.pesoDelDia(clave, sem) : null;
  // ⬆ Sube la próxima: solo si con lo de hoy de verdad tocaría subir (nunca con peso corporal, ni si la máquina ya no tiene más peso)
  const pesoHoy = numero(reg.peso) ?? numero(ult && ult.peso);
  const topeEj = ej ? topeDe(ej, ((todo.config || {}).topesMaquina) || {}, unidad) : null;
  const sinMasPeso = !!(meta && meta.topeMaquina) || (topeEj != null && pesoHoy != null && pesoHoy + pasoDe(ej, unidad) > topeEj + 0.01);
  const subeProxima = est.color === 'sube' && !conCuerpo && !sinMasPeso && !!(G.sugerir(f, { ...reg, unidad }, ej) as Fin)?.sube;
  const descansoNuevo = meta && meta.topeMaquina && meta.topeMaquina.metodo === 'descanso' && meta.topeMaquina.descanso < f.descanso ? meta.topeMaquina.descanso : null;
  const tipo = f.tipo.toLowerCase(), directo = directoHoy();
  if (toque) {
    const activa = !sinRapida, dec = activa ? G.decisionFila(ej, f, i, sem, filtro ? filtro.v : null, meta, ult) as Fin : null, corta = ej && sem === semanaActual() ? seriesCortas(fd.series, menosHoy(ej, sem)) : fd.series;
    const hoy = meta ? meta.texto : sug ? sug.texto + ' × ' + f.esquema : '', lista = est.hechas >= est.plan;
    return (
      <Box component="section" key={clave} sx={{ display: 'grid', gap: '10px', mb: '12px', minWidth: 0, ...(i ? { borderTop: '1px solid', borderColor: 'divider', pt: '12px' } : null) }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px 8px', flexWrap: 'wrap', fontSize: TAMANO.nota }}>
          {ej.filas.length > 1 ? <Box component="span" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '3px 8px', borderRadius: ESQUINA.mini, textTransform: 'uppercase', ...(TIPO[tipo] || { bgcolor: tokens.surface2 }) }}>{f.tipo}</Box> : null}
          <Box component="b" data-t="toque-va" sx={{ fontSize: TAMANO.base }}>{lista ? '✓ ' + est.hechas + ' de ' + est.plan : 'Serie ' + (est.hechas + 1) + ' de ' + est.plan}</Box>
          <Box component="span" sx={{ color: 'text.secondary' }}>{f.esquema}</Box>
          {mini && fd.series < f.series ? <Box component="span" data-t="series-mini" sx={{ color: 'warning.main' }}>⚡ {fd.series} de {f.series}</Box> : null}
          {descarga && fd.series < f.series ? <Box component="span" data-t="series-descarga" sx={{ color: tokens.moradoInk }}>🔻 {fd.series} de {f.series}</Box> : null}
          {corta < fd.series ? <Box component="span" data-t="series-hoy" sx={{ color: 'warning.main' }}>⏱ hoy {corta}</Box> : null}
          <Box component="span" title="Descanso" sx={{ color: 'text.secondary', ml: 'auto' }}>⏱ {reloj(descansoNuevo || f.descanso)}</Box>
        </Box>
        {dec ? <GymDecision d={dec} clave={clave} pesoAnotado={numero(reg.peso)} usar={!est.hechas && numero(reg.peso) != null} directo /> : hoy && !lista ? <Box sx={{ fontSize: TAMANO.nota, overflowWrap: 'anywhere' }}>🎯 Hoy: <b>{hoy}</b></Box> : null}
        {activa && ult ? <Box sx={{ ...GRIS, mt: '-4px' }}>Último: <b>{textoRegistro(ult)}</b></Box> : null}
        {activa && meta && meta.suave ? <Box data-t="suave" sx={{ fontSize: TAMANO.nota, color: 'warning.main' }}>🟡 Hoy vas suave: repite <b>{textoRegistro(ult)}</b> y sube la próxima.</Box> : null}
        {avisosRaros(f, sem, clave, reg, ult)}
        {activa && bajonReps(fd, reg) ? <Box data-t="bajon" sx={{ fontSize: TAMANO.nota, p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.amarilloFondo, color: 'warning.main' }}>Si no llegas a {f.min}, pasa al siguiente.</Box> : null}
        {activa ? <SiguienteSerie s={G.siguienteDeFila(ej, f, reg, sem)} /> : null}
        <GymToque key={clave + '|' + est.hechas} clave={clave} fila={fd} reg={reg} ult={ult} sug={sug} unidad={unidad} paso={pasoDe(ej, unidad)} tope={topeEj} activa={activa} />
      </Box>
    );
  }
  return (
    <Box component="section" key={clave} sx={{ borderLeft: '5px solid', borderLeftColor: BORDE[est.color] || tokens.line, bgcolor: est.color === 'sube' ? tokens.subeFondo : 'background.default', borderRadius: ESQUINA.campo, p: '10px', mb: '8px', display: 'grid', gap: '8px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: TAMANO.nota }}>
        <Box component="span" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '3px 8px', borderRadius: ESQUINA.mini, textTransform: 'uppercase', ...(TIPO[tipo] || { bgcolor: tokens.surface2 }) }}>{f.tipo}</Box>
        <Box component="span" sx={{ fontWeight: 700 }}>{f.esquema}{f.unidad === 's' ? ' (seg)' : ''}</Box>
        {mini && fd.series < f.series ? <Box component="span" data-t="series-mini" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '2px 8px', borderRadius: 999, bgcolor: tokens.amarilloFondo, color: 'warning.main' }}>⚡ {fd.series} de {f.series}</Box> : null}
        {descarga && fd.series < f.series ? <Box component="span" data-t="series-descarga" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '2px 8px', borderRadius: 999, bgcolor: tokens.moradoFondo, color: tokens.moradoInk }}>🔻 {fd.series} de {f.series}</Box> : null}
        {(() => { const c = ej && sem === semanaActual() ? menosHoy(ej, sem) : 0, n = seriesCortas(fd.series, c); return c && n < fd.series ? <Box component="span" data-t="series-hoy" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '2px 8px', borderRadius: 999, bgcolor: tokens.amarilloFondo, color: 'warning.main' }}>⏱ hoy {n}</Box> : null; })()}
        <Box component="span" title="Descanso" sx={{ color: 'text.secondary' }}>⏱ {reloj(descansoNuevo || f.descanso)}{descansoNuevo ? ' (antes ' + reloj(f.descanso) + ')' : ''}</Box>
        <Contador color={est.color} sx={{ ml: 'auto' }}>{est.hechas} / {est.plan}</Contador>
      </Box>
      {!directo && subeProxima && !descarga && !mini && !sinMasPeso && !(meta && meta.cuidado && meta.cuidado.nivel !== 'verde') && !(meta && meta.plan) ? <Box sx={{ fontWeight: 800, color: 'info.main', fontSize: TAMANO.nota }}>⬆ SUBE PESO la próxima semana <span>(+{formatoPeso(pasoDe(ej, unidad))} {unidad === 'discos' ? 'disco' : 'kg'})</span></Box> : null}
      {(() => {
        // 🎯 Semana actual: una sola tarjeta con la decisión (src/decision-gym.js); antes y en el calentamiento, lo de siempre
        const dec = G.decisionFila(ej, f, i, sem, filtro ? filtro.v : null, meta, ult) as Fin;
        if (dec) return <><GymDecision d={dec} clave={clave} pesoAnotado={numero(reg.peso)} usar={!est.hechas} directo={directo} />{ult ? <Box sx={GRIS}>Último: <b>{textoRegistro(ult)}</b></Box> : null}</>;
        return <>{meta
          ? <Box sx={{ fontSize: TAMANO.nota, mt: '4px', overflowWrap: 'anywhere', minWidth: 0 }}>{meta.descarga || meta.liviano ? '🔻' : meta.cuidado && meta.cuidado.nivel !== 'verde' ? (ICONO_SEMAFORO as Fin)[meta.cuidado.nivel] : '🎯'} Hoy: <Box component="b" sx={{ color: meta.sube ? 'info.main' : 'primary.main' }}>{meta.texto}{meta.sube ? ' ⬆' : ''}</Box> <Box component="span" sx={GRIS}>· último <b>{textoRegistro(ult)}</b></Box>{directo ? null : <Box component="small" sx={{ display: 'block', color: 'text.secondary' }}>{meta.motivo}</Box>}</Box>
          : <Box sx={GRIS}>Último: <b>{textoRegistro(ult)}</b>{sug ? <> · Hoy: <Box component="b" sx={sug.sube ? { color: 'info.main !important' } : null}>{sug.texto}{sug.sube ? ' ⬆' : ''}</Box></> : null}</Box>}
          {directo ? null : (() => { const v = veredictoFila(ej, f, i, sem, filtro ? filtro.v : null, meta, ult) as Fin; return v ? <Veredicto v={v} /> : null; })()}</>;
      })()}
      {!directo && meta && meta.cuidado && meta.cuidado.nivel !== 'verde' ? <Box data-t="semaforo" sx={{ fontSize: TAMANO.chica, color: meta.cuidado.nivel === 'rojo' ? 'error.main' : 'warning.main' }}>🛡️ {meta.cuidado.nivel === 'rojo' ? 'Hoy cuida' : 'Hoy no subas peso'}: {meta.cuidado.razones.join(' · ')}</Box> : null}
      {/* También en Directo: dice por qué hoy no sube aunque la última vez llegaste al tope de reps */}
      {meta && meta.suave && !calent ? <Box data-t="suave" sx={{ fontSize: TAMANO.nota, color: 'warning.main' }}>🟡 Hoy vas suave: repite <b>{textoRegistro(ult)}</b> y sube la próxima.</Box> : null}
      {conCuerpo ? <Box sx={GRIS}>⚖️ {corporal ? <>Tu peso de ese día: <b>{G.kgCorporal(corporal)} kg</b> (se anota solo en cada serie)</> : 'Anota tu peso en Hoy (Sueño y peso) y se usa aquí solo'}</Box> : null}
      {!directo && ej ? lineaFuerza(ej, i, sem, filtro ? filtro.v : null, !!meta) : null}
      {avisosRaros(f, sem, clave, reg, ult)}
      {(() => { const b = bajonReps(fd, reg) as Fin; return b ? (
        <Box data-t="bajon" sx={{ fontSize: TAMANO.nota, p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.amarilloFondo, color: 'warning.main', overflowWrap: 'anywhere', minWidth: 0 }}>
          {directo ? <>Si no llegas a {f.min}, pasa al siguiente.</> : <>📉 Bajaste de {b.de} a {b.a} reps (−{Math.round(b.caida * 100)} %): el músculo ya recibió el trabajo. Si la próxima no llega a {f.min}, para aquí y pasa al siguiente.</>}
        </Box>) : null; })()}
      <SiguienteSerie s={G.siguienteDeFila(ej, f, reg, sem)} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 96px', sm: '90px 96px 1fr' }, gap: '8px', '& input::placeholder': { fontSize: TAMANO.nota } }}>
        <CampoSolo key={'peso|' + clave + '|' + (reg.peso || '')} noVaciar aria-label="Peso" inputMode="decimal" enterKeyHint="next" data-sig="[data-serie]" data-cambio="peso" data-fila={clave} defaultValue={pesoDelCampo(reg, meta)}
          placeholder={corporal ? G.kgCorporal(corporal) : calent ? 'Tu peso' : sug ? formatoPeso(sug.peso) : 'Peso'} />
        <NativeSelect key={unidad} defaultValue={unidad} input={<OutlinedInput />} inputProps={{ 'aria-label': 'Unidad', 'data-cambio': 'unidad', 'data-fila': clave } as object}>
          <option>kg</option><option>discos</option>
        </NativeSelect>
        <CampoSolo noVaciar aria-label="Repeticiones de cada serie, separadas por espacio" data-solo="reps" enterKeyHint="done" data-cambio="reps" data-fila={clave} defaultValue={reg.reps || ''} placeholder={'Reps: ' + repsDelPlan(f)} sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }} />
      </Box>
      {!sinRapida ? (
        <>
          {f.unidad !== 's' ? <RirAntes clave={clave} /> : null}
          <Box data-ancla={'serie-' + clave} sx={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: '8px', '& input': { minHeight: 44, minWidth: 0, boxSizing: 'border-box' } }}>
            <input type="text" inputMode="numeric" data-solo="reps" enterKeyHint="send" autoComplete="off" placeholder={repsDelPlan(f)} aria-label="Repeticiones de esta serie" title={'El plan es ' + repsDelPlan(f) + '. Vacío anota ' + f.min + '. Varias de una vez: 15 15'} data-serie={clave} />
            <Button data-accion="serie" data-fila={clave} data-t={simple && est.hechas < est.plan ? 'listo-serie' : undefined} sx={{ minHeight: simple ? 56 : 44, minWidth: 0, whiteSpace: 'normal', lineHeight: 1.2, fontSize: simple ? 17 : undefined, fontWeight: simple ? 800 : undefined }}>{est.hechas >= est.plan ? '＋ Otra serie' : simple && esCuentaCliente() ? 'Listo' : '＋ Serie ' + (est.hechas + 1) + ' y descanso'}</Button>
          </Box>
        </>
      ) : null}
      {est.hechas && f.unidad !== 's' ? <RirSeries reg={reg} clave={clave} /> : null}
    </Box>
  );
}

// ---------- Un ejercicio ----------
function chipsVariante(ej: Fin, sem: number, sufijo = '') {
  if (!tieneVariantes(ej)) return <Button variant="text" onClick={() => accion('gym-variante-nueva', { ej: ej.id, sufijo })} sx={{ ...ENLACE, fontSize: TAMANO.chica, color: 'text.secondary', mb: '6px' }}>⇄ Hoy lo hago de otra forma</Button>;
  const v = varianteEn(ej, regs(sem), sufijo);
  return (
    <Box role="group" aria-label={'Variante de ' + ej.nombre} sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', m: '2px 0 8px' }}>
      {(ej.variantes as string[]).map((x) => <Chip key={x} clickable size="small" aria-pressed={x === v} color={x === v ? 'primary' : 'default'} variant={x === v ? 'filled' : 'outlined'} label={x} onClick={() => accion('gym-variante', { ej: ej.id, sufijo, v: x })} />)}
      <Chip clickable size="small" variant="outlined" aria-label="Agregar variante" label="＋" onClick={() => accion('gym-variante-nueva', { ej: ej.id, sufijo })} />
    </Box>
  );
}
// El 1RM estimado de un ejercicio semana a semana, con su tabla (también en la tarjeta de Fuerza de Gym y Progreso)
// Filtros: 4, 8 o 12 semanas, 6 meses, 1 año o todo (se recuerda mientras la app está abierta)
const RANGOS_HIST: [string, string][] = [['4', '4 sem'], ['8', '8 sem'], ['12', '12 sem'], ['26', '6 meses'], ['52', '1 año'], ['0', 'Todo']];
let rangoHist = '12';
type Hist = { puntos: Fin[]; semanas: number[]; filas: Fin[][] };
// Solo los puntos de las últimas n semanas (n = 0: todos). Las filas de la tabla van de la más nueva a la más vieja
function recortar(h: Hist | null, n: number, sem: number): Hist | null {
  if (!h || !n) return h;
  const si = h.semanas.map((s) => s > 0 && s > sem - n), puntos = h.puntos.filter((_, i) => si[i]), filas = h.filas.filter((_, i) => si[h.semanas.length - 1 - i]);
  return { puntos, semanas: h.semanas.filter((_, i) => si[i]), filas };
}
export function HistorialEjercicio({ ej, sem, v }: { ej: Fin; sem: number; v: Fin }) {
  const [rango, ponerRango] = useState(rangoHist), n = Number(rango);
  const todo = G.datosHistorial(ej, sem, v) as Hist | null;
  if (!todo) return null;
  const h = recortar(todo, n, sem) as Hist, back = (ej.filas || []).length > 1 ? recortar(G.datosHistorial(ej, sem, v, 1) as Hist | null, n, sem) : null;
  const subida = h.puntos.length >= 2 ? h.puntos[h.puntos.length - 1].v - h.puntos[0].v : null;
  return (
    <Box data-t="historial-ej">
      <Opciones chica envolver nombre="Rango del historial" activa={rango} opciones={RANGOS_HIST} alElegir={(r) => { rangoHist = r; ponerRango(r); }} sx={{ mb: '6px' }} />
      <p className="nota-corta">1RM estimado de la mejor serie, semana a semana: así 60 × 10 y 65 × 7 se pueden comparar.{subida != null ? <> En este rango: <b>{(subida >= 0 ? '+' : '') + G.rm(subida)}</b>.</> : null}</p>
      {h.puntos.length ? <><Box component="h4" sx={{ m: '4px 0 0', fontSize: TAMANO.nota }}>{(ej.filas[0] && ej.filas[0].tipo) || 'Top set'}</Box><Linea puntos={h.puntos} formato={G.rm} margenEje={1} /></> : <Nota>Sin series en este rango.</Nota>}
      {back && back.puntos.length >= 2 ? <><Box component="h4" data-t="historial-backoff" sx={{ m: '8px 0 0', fontSize: TAMANO.nota }}>{ej.filas[1].tipo || 'Segunda fila'}</Box><Linea puntos={back.puntos} formato={G.rm} margenEje={1} /></> : null}
      <TablaDatos columnas={['Semana', 'Peso', 'Reps', '1RM est.', '']} filas={h.filas} />
    </Box>
  );
}
function historialPlegado(ej: Fin, sem: number, v: Fin) {
  const est = e() as Fin;
  if ((historial(est.semanas, rutinaConExtras(est, sem), ej, 0, sem, v) as Fin[]).length < 2) return null;
  return <Desplegable perezoso titulo={'📈 Historial' + (v ? ' · ' + v : '')} sx={{ mb: '6px' }}><HistorialEjercicio ej={ej} sem={sem} v={v} /></Desplegable>;
}
const notas = (ej: Fin) => (
  <>
    {tecnicaEditar(ej)}
    <Desplegable titulo="Notas" abiertoAlInicio={!!ej.nota}>
      <CampoLargoSolo aria-label={'Notas de ' + ej.nombre} data-cambio="nota" data-ej={ej.id} defaultValue={ej.nota || ''} placeholder="Agarre, asiento, molestias…" />
    </Desplegable>
  </>
);
// 🎯 Técnica: las claves cortas siempre a la vista y el video (o buscar uno) a un toque
function tecnica(ej: Fin) {
  const video = videoValido(ej.video) ? ej.video : null;
  return (
    <Box data-t="tecnica" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 12px', m: '0 0 8px', fontSize: TAMANO.nota }}>
      {ej.tecnica ? <Box component="span" sx={{ flex: '1 1 220px' }}>🎯 <b>{ej.tecnica}</b></Box> : null}
      <Box component="a" href={video || buscarVideo(ej.nombre)} target="_blank" rel="noopener noreferrer" sx={{ color: 'info.main', fontSize: TAMANO.chica, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{video ? '▶ Ver video' : '🔎 Buscar video de técnica'}</Box>
    </Box>
  );
}
function TopeMaquina({ ej }: { ej: Fin }) {
  if (!ej || ej.calentamiento || esCorporal(ej)) return null;
  const est = e() as Fin;
  const dia = (est.rutina || []).find((d: Fin) => (d.ejercicios || []).includes(ej));
  if (dia && dia.id === 'core') return null;
  const cfg = ((est.config || {}).topesMaquina) || {};
  const escrito = textoTopeGuardado(ej, cfg);
  const conocido = topeConocido(ej.nombre);
  return (
    <Box data-t="tope-numero" sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, mb: '8px' }}>
      <Box component="span" sx={{ fontSize: TAMANO.chica, color: 'text.secondary', minWidth: 0, overflowWrap: 'anywhere' }}>Máx. máquina</Box>
      <Box sx={{ width: 120, flex: 'none', minWidth: 0 }}>
        <CampoSolo aria-label={'Peso máximo de la máquina de ' + ej.nombre} inputMode="decimal" data-cambio="gym-tope-numero" data-ej={ej.id} defaultValue={escrito} placeholder={topeEnDiscos(ej, cfg) ? topeEnDiscos(ej, cfg) + ' discos' : !escrito && conocido != null ? String(conocido).replace('.', ',') : 'sin tope'} />
      </Box>
      <Box component="span" sx={{ fontSize: TAMANO.chica, color: 'text.secondary' }}>kg</Box>
    </Box>
  );
}
// kg o discos: en la tarjeta corta vive en «Más» (casi nunca cambia). Una por fila: el top y el back-off guardan su unidad aparte
function unidadPeso(ej: Fin, sem: number, f: Fin, sufijo: string) {
  const todo = e() as Fin, clave = f.id + sufijo, reg = regs(sem)[clave] || {}, filtro = G.filtroEn(ej, sem, sufijo);
  const ult = (ultimoRegistro as Fin)(sinDescargas(todo.semanas, todo), f, sem, filtro, rutinaConExtras(todo, sem)), unidad = unidadParaHoja(reg, ult, G.pesoDeHoy(f, ej, sem, filtro));
  return (
    <Box key={clave} sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '8px', fontSize: TAMANO.chica, color: 'text.secondary' }}>
      <span>El peso{ej.filas.length > 1 ? ' de ' + f.tipo : ''} va en</span>
      <NativeSelect key={unidad} defaultValue={unidad} input={<OutlinedInput />} inputProps={{ 'aria-label': 'Unidad', 'data-cambio': 'unidad', 'data-fila': clave } as object}><option>kg</option><option>discos</option></NativeSelect>
    </Box>
  );
}
const tecnicaEditar = (ej: Fin) => (
  <Desplegable titulo="🎯 Técnica" sx={{ mb: '6px' }}>
    <Box sx={{ display: 'grid', gap: '8px' }}>
      <Campo etiqueta="Claves (1 o 2, cortas)" data-cambio="gym-tecnica" data-ej={ej.id} data-k="tecnica" defaultValue={ej.tecnica || ''} placeholder="Ej.: codos pegados, pausa abajo" />
      <Campo etiqueta="Enlace del video" type="url" inputMode="url" data-cambio="gym-tecnica" data-ej={ej.id} data-k="video" defaultValue={ej.video || ''} placeholder="https://…" />
    </Box>
  </Desplegable>
);
function moverEj(ej: Fin) {
  const est = e() as Fin, d = est.rutina.find((x: Fin) => x.ejercicios.includes(ej));
  // Solo en la rutina de ahora (una semana pasada se ve como la hiciste)
  if (!d) return null;
  const i = d.ejercicios.indexOf(ej), n = d.ejercicios.length;
  if (n < 2) return null;
  const lista = 'rutina.' + est.rutina.indexOf(d) + '.ejercicios', sx = { minWidth: 40, minHeight: 40, fontSize: TAMANO.base, bgcolor: tokens.surface2, border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, '&.Mui-disabled': { opacity: 0.35, color: 'text.primary' } };
  return (
    <Box component="span" sx={{ display: 'flex', gap: '4px', alignSelf: 'center' }}>
      <IconButton aria-label={'Subir ' + ej.nombre} disabled={i === 0} onClick={() => accion('ed-mover', { lista, i, n: -1 })} sx={sx}>↑</IconButton>
      <IconButton aria-label={'Bajar ' + ej.nombre} disabled={i === n - 1} onClick={() => accion('ed-mover', { lista, i, n: 1 })} sx={sx}>↓</IconButton>
    </Box>
  );
}
const BotonPlegar = ({ clave, nombre }: { clave: string; nombre: string }) => (
  <IconButton aria-expanded="true" aria-label={'Plegar ' + nombre} onClick={() => accion('gym-plegar', { clave, abierto: '1' })}
    sx={{ minWidth: 40, minHeight: 40, fontSize: TAMANO.base, alignSelf: 'center', bgcolor: tokens.surface2, border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo }}>▾</IconButton>
);
const Ahora = () => <Box component="span" sx={{ flexBasis: '100%', color: 'primary.main', fontSize: TAMANO.mini, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase' }}>▶ Ahora</Box>;
const CABECERA = { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', mb: '8px', '& h3': { flex: 1, m: 0, fontSize: TAMANO.titulo } };
const Musculo = ({ children }: { children: ReactNode }) => <Box component="span" sx={{ color: 'text.secondary', fontSize: TAMANO.chica, whiteSpace: 'nowrap' }}>{children}</Box>;
const tarjeta = (actual: boolean) => ({ mb: '14px', scrollMarginTop: '90px', ...(actual ? { borderColor: 'primary.main', boxShadow: '0 0 0 1px ' + tokens.brand } : null) });

// Fila de un ejercicio plegado: se abre al tocarla
// fuera: hoy no entra en el tiempo elegido (⏱ versión corta): se ve apagado, y se puede abrir igual
function plegado(clave: string, titulo: ReactNode, sub: ReactNode, r: Fin, fuera = false, tiempo = '') {
  const listo = r.plan > 0 && r.hechas >= r.plan, color = listo ? 'completo' : r.hechas ? 'falta' : undefined;
  return (
    <Card component="article" key={clave} data-ancla={'ej-' + clave} data-fuera={fuera ? '' : undefined} sx={{ p: 0, mb: '8px', scrollMarginTop: '90px', ...(fuera ? { opacity: 0.55, borderStyle: 'dashed' } : null) }}>
      <ButtonBase aria-expanded="false" onClick={() => accion('gym-plegar', { clave, abierto: '0' })}
        sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto 14px', alignItems: 'center', gap: '10px', width: '100%', minHeight: 56, p: '8px 14px', color: 'text.primary', font: 'inherit', textAlign: 'left',
          '&:hover': { bgcolor: tokens.surface2 }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' } }}>
        <Box component="span" sx={{ display: 'grid', gap: '2px', minWidth: 0 }}>
          <span><b>{titulo}</b> <Box component="small" sx={{ color: 'text.secondary', fontWeight: 400, fontSize: TAMANO.chica }}>{sub}</Box></span>
          <Box component="span" sx={{ color: color ? 'text.primary' : 'text.secondary', fontSize: TAMANO.nota, overflowWrap: 'anywhere' }}>{fuera ? '⏭ Hoy no entra (poco tiempo) · ' : ''}{r.texto}{tiempo ? <Box component="span" sx={{ color: 'text.secondary' }}> · ⏱ {tiempo}</Box> : null}</Box>
        </Box>
        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {r.sube && !r.hechas && !fuera ? <Contador color="sube" sx={{ fontSize: TAMANO.chica, whiteSpace: 'nowrap', p: '2px 8px' }}>⬆ Sube</Contador> : null}
          <Contador color={color} sx={{ fontSize: TAMANO.nota, whiteSpace: 'nowrap' }}>{listo ? '✓ ' : ''}{r.hechas} / {r.plan}</Contador>
        </Box>
        <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary' }}>▸</Box>
      </ButtonBase>
    </Card>
  );
}

// 🤕 Molestia en este ejercicio hoy (leve o fuerte) y el aviso si la sentiste hace poco. Los chips salen cuando ya
// empezaste el ejercicio o si ya marcaste algo
const NIVEL: [number, string][] = [[1, 'Leve'], [2, 'Fuerte']];
function molestia(ej: Fin, empezado: boolean) {
  const hoy = molestiaHoy(ej.nombre) as number, antes = molestiaReciente(ej.nombre) as Fin;
  // 🛡️ Con plan de cuidado para lo que carga este ejercicio: dolor de 0 a 10 (src/dolor.js) en vez de leve/fuerte
  const zonaPlan = zonaPlanDe(e(), ej, iso()) as string | null;
  if (zonaPlan) {
    const v = ((((e() as Fin).dias || {})[iso()] || {}).dolor || {})[ej.nombre];
    if (!empezado && v == null) return null;
    return <EscalaDolor t="dolor-ej" titulo={'📏 Dolor 0-10 (' + (ARTICULACIONES as Record<string, string>)[zonaPlan] + ')'} valor={v} alElegir={(n) => accion('gym-dolor', { n: ej.nombre, v: n, zona: zonaPlan })} />;
  }
  return (
    <>
      {antes && !hoy ? <Box data-t="molestia-antes" sx={{ fontSize: TAMANO.nota, color: 'warning.main' }}>⚠️ Hace {antes.dias === 1 ? '1 día' : antes.dias + ' días'} sentiste molestia {antes.nivel === 2 ? 'fuerte' : 'leve'} aquí: calienta bien y baja un poco el peso si vuelve.</Box> : null}
      {empezado || hoy ? (
        <Box role="group" aria-label={'¿Molestia en ' + ej.nombre + '?'} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 8px', fontSize: TAMANO.chica, color: 'text.secondary' }}>
          <span>🤕 ¿Molestia?</span>
          {NIVEL.map(([n, t]) => { const si = hoy === n; return <Chip key={n} clickable size="small" aria-pressed={si} color={si ? (n === 2 ? 'error' : 'warning') : 'default'} variant={si ? 'filled' : 'outlined'} label={t} onClick={() => accion('gym-molestia', { n: ej.nombre, v: n })} />; })}
        </Box>
      ) : null}
      {hoy ? (() => {
        // 🛡️ Dónde dolió: primero las articulaciones que carga este ejercicio, el resto con «Otra»
        const propias = articulacionesDe(ej) as string[], z = zonaMolestiaHoy(ej.nombre) as string, todas = Object.keys(ARTICULACIONES);
        const ver = z && !propias.includes(z) ? [...propias, z] : propias, AR = ARTICULACIONES as Record<string, string>;
        const chip = (k: string) => { const si = z === k || (!z && propias.length === 1 && k === propias[0]); return <Chip key={k} clickable size="small" aria-pressed={si} color={si ? 'warning' : 'default'} variant={si ? 'filled' : 'outlined'} label={AR[k]} onClick={() => accion('gym-molestia-zona', { n: ej.nombre, z: k })} />; };
        return (
          <Box role="group" data-t="molestia-zona" aria-label={'¿Dónde te molestó ' + ej.nombre + '?'} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 8px', fontSize: TAMANO.chica, color: 'text.secondary' }}>
            <span>¿Dónde?</span>
            {ver.map(chip)}
            <Desplegable titulo="Otra">
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mt: '4px' }}>{todas.filter((k) => !ver.includes(k)).map(chip)}</Box>
            </Desplegable>
          </Box>
        );
      })() : null}
      {hoy === 2 ? <Box data-t="molestia-fuerte" sx={{ fontSize: TAMANO.nota, p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2, color: 'error.main' }}>Para con este ejercicio hoy: si duele, no suma. Prueba otra forma («Hoy lo hago de otra forma») o pasa al siguiente.</Box> : null}
    </>
  );
}

// abierto: siempre abierto (🎯 modo Entrenando: la única tarjeta que se ve)
function ejercicio(ej: Fin, sem: number, sufijo = '', abierto = false, simple = cortoEn(sem)) {
  const est = e() as Fin, { ultimoEj, actualId } = G.verDia(), d = diaDe(ej), nombres = nombresBiserie(ej.nombre) as string[] | null, es = !sufijo && ej.id === actualId;
  const proxima = (ej.filas as Fin[]).findIndex((f) => { const x = estadoFila(filaDe(f, sem, est), regs(sem)[f.id + sufijo] || {}) as Fin; return x.hechas < x.plan; });
  const donde = proxima >= 0 ? proxima : (ej.filas as Fin[]).length - 1;
  const clave = ej.id + sufijo, v = varianteEn(ej, regs(sem), sufijo), fuera = !sufijo && d && (G.fueraHoy(d, sem) as Set<string>).has(ej.id);
  if (!abierto && !G.estaAbierto(clave, !fuera && (es || (!sufijo && ej.id === ultimoEj && sem === semanaActual())))) { const t = d && !sufijo ? tiemposDe(d, sem)[ej.id] : null; return plegado(clave, nombreConVariante(ej, v), ej.musculo, G.resumenEj(ej, sem, sufijo), fuera, conTiempo(t) ? minutosTexto(t.ms) : ''); }
  return (
    <Card component="article" key={clave} data-ancla={'ej-' + clave} data-actual={es ? '' : undefined} sx={tarjeta(es)}>
      <Box component="header" sx={CABECERA}>
        {es ? <Ahora /> : null}<h3>{ej.nombre}</h3><Musculo>{ej.calentamiento ? '🔥 ' : ''}{ej.musculo}</Musculo>{moverEj(ej)}<BotonPlegar clave={clave} nombre={ej.nombre} />
      </Box>
      {simple || !(nombres && !sufijo && d && d.id !== 'core') ? null : <Button variant="text" onClick={() => accion('gym-biserie', { ej: ej.id })} sx={{ ...ENLACE, display: 'block', m: '2px 0 6px' }}>🔁 Separar en biserie: {nombres.join(' + ')}</Button>}
      {simple ? null : chipsVariante(ej, sem, sufijo)}
      {simple ? null : tecnica(ej)}
      {simple || sem !== semanaActual() ? null : <TopeMaquina ej={ej} />}
      {!sufijo ? <AproxEjercicio ej={ej} sem={sem} /> : null}
      {(ej.filas as Fin[]).map((f, i) => fila(f, sem, f.id + sufijo, ej, i, i !== donde, simple, simple && conToque(f, ej)))}
      {simple || !(!sufijo && d) ? null : lineaTiempo(ej, d, sem)}
      {!sufijo && sem === semanaActual() ? molestia(ej, G.avanceEj(ej, sem).hechas > 0) : null}
      {simple || !(es && !sufijo) ? null : <Button variant="text" onClick={() => accion('gym-ocupada', { ej: ej.id })} sx={{ ...ENLACE, display: 'block', mb: '4px' }}>⏭ Máquina ocupada: hago otro primero</Button>}
      {simple ? null : historialPlegado(ej, sem, v)}
      {simple ? null : notas(ej)}
      {simple ? (
        <Box data-t="mas-ejercicio"><Desplegable titulo="Más" sx={{ mt: '8px' }}>
          {nombres && !sufijo && d && d.id !== 'core' ? <Button variant="text" onClick={() => accion('gym-biserie', { ej: ej.id })} sx={{ ...ENLACE, display: 'block', m: '2px 0 6px' }}>🔁 Separar en biserie: {nombres.join(' + ')}</Button> : null}
          {chipsVariante(ej, sem, sufijo)}
          {tecnica(ej)}
          {(ej.filas as Fin[]).filter((f) => conToque(f, ej)).map((f) => unidadPeso(ej, sem, f, sufijo))}
          {sem === semanaActual() ? <TopeMaquina ej={ej} /> : null}
          {!sufijo && d ? lineaTiempo(ej, d, sem) : null}
          {es && !sufijo ? <Button variant="text" onClick={() => accion('gym-ocupada', { ej: ej.id })} sx={{ ...ENLACE, display: 'block', mb: '4px' }}>⏭ Máquina ocupada: hago otro primero</Button> : null}
          {historialPlegado(ej, sem, v)}
          {notas(ej)}
        </Desplegable></Box>
      ) : null}
    </Card>
  );
}

// Biserie: los dos ejercicios en una tarjeta (A1 y A2), cada uno con su peso, y una ronda que anota los dos y arranca el descanso
function biserie(a: Fin, b: Fin, sem: number, abierto = false, simple = cortoEn(sem)) {
  const { ultimoEj, actualId } = G.verDia(), ea = G.avanceEj(a, sem), eb = G.avanceEj(b, sem), fa = ea.fila, fb = eb.fila;
  const plan = Math.max(ea.plan, eb.plan), ronda = Math.min(ea.hechas, eb.hechas) + 1;
  const descanso = Math.max(...[fa, fb, a.filas[0], b.filas[0]].filter(Boolean).map((f: Fin) => f.descanso));
  const es = actualId === a.id || actualId === b.id, clave = 'bis-' + a.id, d = diaDe(a), fuera = !!d && (G.fueraHoy(d, sem) as Set<string>).has(a.id);
  if (!abierto && !G.estaAbierto(clave, !fuera && (es || ((ultimoEj === a.id || ultimoEj === b.id) && sem === semanaActual())))) {
    const ra = G.resumenEj(a, sem), rb = G.resumenEj(b, sem);
    return plegado(clave, '🔁 ' + a.nombre + ' + ' + b.nombre, 'biserie', { hechas: ra.hechas + rb.hechas, plan: ra.plan + rb.plan, sube: ra.sube || rb.sube, texto: ra.hechas + rb.hechas ? ra.texto + ' | ' + rb.texto : ra.texto }, fuera);
  }
  const parte = (ej: Fin, letra: string) => (
    <Box key={letra} sx={{ mt: '10px', pt: '10px', borderTop: '1px solid', borderColor: 'divider' }}>
      <Box component="h4" sx={{ display: 'flex', alignItems: 'center', gap: '8px', m: '0 0 6px', fontSize: TAMANO.base }}>
        <Box component="span" sx={{ display: 'inline-grid', placeItems: 'center', minWidth: 32, height: 24, borderRadius: ESQUINA.mini, bgcolor: tokens.azul, color: tokens.azulInk, fontSize: TAMANO.chica, fontWeight: 800 }}>{letra}</Box>{ej.nombre} <Box component="small" sx={{ color: 'text.secondary', fontWeight: 400 }}>{ej.musculo}</Box>
      </Box>
      {simple ? null : chipsVariante(ej, sem)}
      {simple ? null : tecnica(ej)}
      {simple || sem !== semanaActual() ? null : <TopeMaquina ej={ej} />}
      {(ej.filas as Fin[]).map((f, i) => fila(f, sem, f.id, ej, i, true, simple))}
      {simple ? (
        <Box data-t="mas-ejercicio"><Desplegable titulo="Más" sx={{ mt: '8px' }}>
          {letra === 'A1' ? <Button variant="text" onClick={() => accion('gym-biserie-quitar', { ej: a.id })} sx={ENLACE}>Ya no es biserie (separar las tarjetas)</Button> : null}
          {chipsVariante(ej, sem)}
          {tecnica(ej)}
          {sem === semanaActual() ? <TopeMaquina ej={ej} /> : null}
          {historialPlegado(ej, sem, varianteEn(ej, regs(sem)))}
          {notas(ej)}
        </Desplegable></Box>
      ) : <>
        {historialPlegado(ej, sem, varianteEn(ej, regs(sem)))}
        {notas(ej)}
      </>}
    </Box>
  );
  // Cada campo va a la fila pendiente de su ejercicio; si ese ya terminó, no aparece
  const campo = (f: Fin, ej: Fin, letra: string) => (f ? <Campo key={letra} etiqueta={letra + ' · ' + ej.nombre + (ej.filas.length > 1 ? ' (' + f.tipo + ' ' + f.esquema + ')' : '')} inputMode="numeric" placeholder="reps" data-serie={'ronda@' + f.id} /> : null);
  return (
    <Card component="article" key={clave} data-ancla={'ej-' + clave} data-actual={es ? '' : undefined} sx={tarjeta(es)}>
      <Box component="header" sx={CABECERA}>
        {es ? <Ahora /> : null}<h3>🔁 Biserie</h3><Musculo>sin descanso entre los dos · ⏱ {reloj(descanso)} después</Musculo><BotonPlegar clave={clave} nombre="la biserie" />
      </Box>
      {parte(a, 'A1')}{parte(b, 'A2')}
      {fa || fb
        ? <Box data-ronda="" sx={{ mt: '12px', p: '10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>{campo(fa, a, 'A1')}{campo(fb, b, 'A2')}</Box>
            <Button fullWidth data-accion="gym-ronda" data-a={a.id} data-b={b.id} data-t={simple ? 'listo-serie' : undefined} sx={{ mt: '6px', minHeight: simple ? 56 : undefined, fontSize: simple ? 17 : undefined, fontWeight: simple ? 800 : undefined }}>{simple && esCuentaCliente() ? 'Listo' : '＋ Ronda ' + Math.min(ronda, plan) + ' de ' + plan + ' y descanso'}</Button>
          </Box>
        : <Nota sx={{ textAlign: 'center' }}>✓ {plan} rondas hechas</Nota>}
      {simple ? null : <Button variant="text" onClick={() => accion('gym-biserie-quitar', { ej: a.id })} sx={ENLACE}>Ya no es biserie (separar las tarjetas)</Button>}
    </Card>
  );
}

// Core al final de cualquier día: se anota en el día que se hace y cuenta para el total de la semana
function core(d: Fin, sem: number) {
  const c = (e() as Fin).rutina.find((x: Fin) => x.id === 'core');
  if (!c) return null;
  const sufijo = '@' + d.id, r = regs(sem), hoyAlgo = Object.keys(r).some((k) => k.endsWith(sufijo) && (repsDe(r[k].reps) as Fin[]).length), semana = resumenSemana(rutinaDe([c], sem, e()), r) as Fin;
  return (
    <Desplegable abiertoAlInicio={hoyAlgo} titulo={<><b>💪 Core</b> · al final del día · {semana.hechas} / {semana.plan} series esta semana</>} sx={{ mb: '14px' }}>
      {(c.ejercicios as Fin[]).map((ej) => ejercicio(ej, sem, sufijo))}
    </Desplegable>
  );
}

// ⏱ Cronómetro del cardio (aparte del de fuerza): al terminar pone los minutos de abajo
const dosDig = (n: number) => String(n).padStart(2, '0');
const enReloj = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ':' + dosDig(m) : m) + ':' + dosDig(s % 60); };
function CronoCardio({ d, sem, c }: { d: Fin; sem: number; c: Fin }) {
  const corre = !!(c.inicio && !c.fin), [ahora, ponerAhora] = useState(Date.now()), actual = sem === semanaActual();
  useEffect(() => { if (!corre) return undefined; const t = setInterval(() => ponerAhora(Date.now()), 1000); return () => clearInterval(t); }, [corre]);
  const caja = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: 'background.default', border: '1px solid', borderColor: corre ? 'primary.main' : 'divider', fontSize: TAMANO.nota };
  if (corre) return (
    <Box data-t="crono-cardio" sx={caja}>
      <span>🏃 Cardio <Box component="b" role="timer" sx={{ fontSize: TAMANO.destacado, fontVariantNumeric: 'tabular-nums' }}>{enReloj(ahora - c.inicio)}</Box> <Box component="span" sx={GRIS}>· desde las {hora(c.inicio)}</Box></span>
      {actual ? <Button size="small" color="secondary" onClick={() => accion('cardio-terminar', { dia: d.id })} sx={MINI}>⏹ Terminar</Button> : null}
    </Box>
  );
  if (c.inicio && c.fin) return (
    <Box data-t="crono-cardio" sx={caja}>
      <span>✓ Cardio: <b>{c.min ?? Math.round((c.fin - c.inicio) / 60000)} min</b> <Box component="span" sx={GRIS}>({hora(c.inicio)} – {hora(c.fin)})</Box></span>
      {actual ? <Button size="small" color="secondary" onClick={() => accion('cardio-seguir', { dia: d.id })} sx={MINI}>↺ Seguir</Button> : null}
    </Box>
  );
  if (!actual || hayCardio(c)) return null;
  return (
    <Box data-t="crono-cardio" sx={caja}>
      <Box component="span" sx={GRIS}>⏱ Cronómetro del cardio, aparte de la fuerza</Box>
      <Button size="small" color="secondary" onClick={() => accion('cardio-empezar', { dia: d.id })} sx={MINI}>▶ Empezar cardio</Button>
    </Box>
  );
}

function cardio(d: Fin, sem: number) {
  // ⚡ En el minicut: si hoy toca inclinada y cuántos minutos (el mismo reparto de Dieta → 🔥 Corte)
  const fecha = sem === semanaActual() && diaEnMini(d, sem, e()) ? fechaDeSesion(d, sem, e()) as string : null, inclinada = fecha ? (inclinadaDe(fecha) as Fin).inclinada as string | null : null;
  if (!d.cardio && !inclinada) return null;
  const est = e() as Fin, c = regs(sem)[claveCardio(d)] || {}, ult = G.ultimoCardio(d, sem), i = est.rutina.indexOf(d), hecho = hayCardio(c), titulo = '🏃 ' + (d.cardio || 'Caminata inclinada');
  return (
    <TarjetaPlegable vista={VISTA} clave={titulo} titulo={titulo} sx={hecho ? { borderColor: 'primary.main' } : undefined}
      lado={hecho ? <Box component="span" sx={{ fontSize: TAMANO.mini, fontWeight: 800, p: '2px 8px', borderRadius: 999, bgcolor: tokens.brandSoft, color: tokens.brand, whiteSpace: 'nowrap' }}>✓ Hecho</Box> : null}>
      <Box sx={{ display: 'grid', gap: '8px' }}>
        <CronoCardio d={d} sem={sem} c={c} />
        {fecha ? <Box data-t="cardio-mini" sx={{ fontSize: TAMANO.nota, p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>{inclinada ? <><b>⚡ Hoy toca inclinada: {inclinada}</b>, después de las pesas.</> : <><b>⚡ Hoy no toca inclinada:</b> con tus pasos basta.</>}</Box> : null}
        {fecha && !inclinada ? null : <Nota sx={{ m: 0 }}>Plan: {G.planCardio()}</Nota>}
        {ult ? <Box component="p" sx={{ ...GRIS, m: 0 }}>Último (semana {ult.semana}): <b>{textoCardio(ult)}</b></Box> : null}
        {/* Los 7 datos y la nota, cerrados hasta que hay cardio anotado (el cronómetro pone los minutos solo) */}
        <Desplegable key={String(hecho)} abiertoAlInicio={hecho} titulo={hecho ? '📝 Datos del cardio' : '📝 Anotar minutos, velocidad, FC…'}>
          <Box sx={{ display: 'grid', gap: '8px' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '8px' }}>
              {(CAMPOS_CARDIO as [string, string, string][]).map(([k, t, paso]) => (
                <Campo key={k} etiqueta={t} inputMode="decimal" min="0" step={paso} data-cambio="cardio" data-dia={d.id} data-k={k} defaultValue={String(c[k] ?? '').replace('.', ',')} placeholder={ult && ult[k] != null && ult[k] !== '' ? String(ult[k]).replace('.', ',') : undefined} />
              ))}
            </Box>
            <Campo etiqueta="Nota" data-cambio="cardio" data-dia={d.id} data-k="nota" defaultValue={c.nota || ''} placeholder="Ej.: escaladora en vez de cinta, me sentí pesado…" />
          </Box>
        </Desplegable>
        {ult && !hecho ? <Button color="secondary" onClick={() => accion('cardio-repetir', { dia: d.id })} sx={{ justifySelf: 'start' }}>↻ Igual que la última vez</Button> : null}
        {i < 0 ? null : <Desplegable titulo="Editar plan del cardio">
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <Campo etiqueta="Cardio de este día" data-cambio="ed" data-ruta={'rutina.' + i + '.cardio'} defaultValue={d.cardio} />
            <Campo etiqueta="Parámetros (todos los días)" data-cambio="ed" data-ruta="config.cardioPlan" defaultValue={G.planCardio()} />
          </Box>
        </Desplegable>}
      </Box>
    </TarjetaPlegable>
  );
}

// ✅ Informe de la sesión (cuando el día queda completo): las cifras de un vistazo y lo que toca la próxima vez
function InformeSesion({ d, sem, hechas, plan }: { d: Fin; sem: number; hechas: number; plan: number }) {
  const lista = resumenEjercicios(d, sem) as Fin[], cuenta = (k: string) => lista.filter((x) => x.estado === k).length;
  const proxima = lista.filter((x) => x.meta && x.estado !== 'sin-dato').slice(0, 3);
  const veredicto = cuenta('record') ? '🏆 Sesión de récords' : cuenta('baja') >= 3 ? '🟡 Sesión floja: revisa sueño y comida' : cuenta('sube') ? '⬆️ Buena sesión: subiste' : '✅ Sesión completa';
  return (
    <Card component="section" data-t="informe-sesion" sx={{ mb: '12px', display: 'grid', gap: '8px', borderLeft: '5px solid', borderLeftColor: cuenta('baja') >= 3 ? tokens.amarillo : tokens.verde }}>
      <Box component="h3" sx={{ m: 0, fontSize: TAMANO.titulo }}>{veredicto}</Box>
      <Cifras datos={[
        { titulo: 'Series', valor: hechas + '/' + plan },
        { titulo: '🏆 Récords', valor: cuenta('record') },
        { titulo: '⬆️ Subieron', valor: cuenta('sube') },
        { titulo: '⬇️ Bajaron', valor: cuenta('baja') },
      ]} />
      {proxima.length ? (
        <Box sx={{ fontSize: TAMANO.nota, display: 'grid', gap: '2px' }}>
          <b>La próxima vez</b>
          {proxima.map((x) => <Box component="span" key={x.nombre} sx={{ color: 'text.secondary' }}>• {x.nombre}: <Box component="b" sx={{ color: 'text.primary' }}>{x.meta}</Box></Box>)}
        </Box>
      ) : null}
      <Button color="secondary" onClick={() => accion('gym-analisis', { dia: d.id })} sx={{ justifySelf: 'start', minHeight: 44 }}>📋 Copiar para Claude</Button>
    </Card>
  );
}

// Lo que muestra la casilla de la serie: el rango de la tentativa (8-12) o un solo número
const repsDelPlan = (f: Fin) => f.unidad === 's'
  ? (f.min === f.max ? f.min + ' s' : f.min + '-' + f.max + ' s')
  : (f.min === f.max ? String(f.min) : f.min + '-' + f.max);

// 📋 Antes de empezar: la rutina del día (se puede cambiar; vale desde esta semana) y la caminada a la vista
function PlanDelDia({ d, sem }: { d: Fin; sem: number }) {
  const [abierto, poner] = useState(false);
  if (sem !== semanaActual() || d.id === 'core') return null;
  const est = e() as Fin, i = est.rutina.indexOf(d);
  if (i < 0) return null;
  const puesta = caminadaPuesta(regs(sem)[claveCardio(d)]);
  return (
    <Box data-t="plan-dia" sx={{ mb: '12px', display: 'grid', gap: '8px' }}>
      <Button fullWidth color="secondary" aria-expanded={abierto} data-t="plan-dia-ver" onClick={() => poner(!abierto)} sx={{ minHeight: 44, justifyContent: 'flex-start' }}>
        {abierto ? '▾' : '▸'} Rutina de hoy · {d.ejercicios.length} {d.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}
      </Button>
      {abierto ? (
        <Card sx={{ p: '10px 12px', display: 'grid', gap: '10px' }}>
          <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary', minWidth: 0, overflowWrap: 'anywhere' }}>Tentativa de esta semana. Si la cambias, al anotar la serie partes de estos números. Vacío guarda el mínimo del rango. Las semanas pasadas quedan como las hiciste.</Box>
          {(d.ejercicios as Fin[]).map((ej, j) => (
            <Box key={ej.id} data-t="plan-ej" sx={{ display: 'grid', gap: '4px', minWidth: 0 }}>
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere', fontWeight: 700 }}>{j + 1}. {ej.nombre}{ej.musculo ? <Box component="span" sx={{ fontWeight: 400, color: 'text.secondary' }}> · {ej.musculo}</Box> : null}</Box>
              <Box component="input" key={esquemaDe(ej)} aria-label={'Series y reps de ' + ej.nombre} data-cambio="ed-esquema" data-ruta={'rutina.' + i + '.ejercicios.' + j} defaultValue={esquemaDe(ej)} autoComplete="off" />
            </Box>
          ))}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) auto' }, gap: '8px', alignItems: 'end' }}>
            <Campo dePaso id="plan-linea" etiqueta="Agregar en un renglón" placeholder="press banca 4×6-8 pecho" aria-label="Agregar ejercicio en un renglón" data-enter="gym-ej-linea" autoComplete="off" />
            <Button data-accion="gym-ej-linea" data-dia={d.id} sx={{ minHeight: 44 }}>Agregar</Button>
          </Box>
        </Card>
      ) : null}
      <Box data-t="caminada" sx={{ display: 'grid', gap: '6px', p: '10px 12px', borderRadius: ESQUINA.campo, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default', minWidth: 0 }}>
        <b>🚶 Caminada</b>
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{textoCaminada()}</Box>
        <Button data-accion="gym-caminada" data-dia={d.id} color={puesta ? 'secondary' : 'primary'} sx={{ minHeight: 44, justifySelf: 'start', maxWidth: '100%', whiteSpace: 'normal', textAlign: 'left' }}>{puesta ? '✓ Ya está en el cardio de hoy' : 'Agregar esta caminada'}</Button>
      </Box>
    </Box>
  );
}

// ⏱ Cuánto llevas de entreno hoy. Arranca solo con la primera serie (o con el botón); Terminar lo deja guardado
const hora = (ts: number) => new Date(ts).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
const hhmm = (ts: number) => { const f = new Date(ts); return String(f.getHours()).padStart(2, '0') + ':' + String(f.getMinutes()).padStart(2, '0'); };
// Cada día de la rutina muestra SU contador (el de la fecha en que se entrenó esa semana), no el de hoy: así al volver
// al lunes se ve cuánto duró. Solo el de hoy tiene botones; el cardio va aparte y aquí se suma al total
function ContadorEntreno({ d, sem }: { d: Fin; sem: number }) {
  const hoyX = entrenoHoy() as Fin, x = hoyX && hoyX.dia === d.id ? hoyX : null, [ahora, ponerAhora] = useState(Date.now()), corre = !!(x && !x.fin), [editar, ponerEditar] = useState(false);
  useEffect(() => { if (!corre) return undefined; const t = setInterval(() => ponerAhora(Date.now()), 1000); return () => clearInterval(t); }, [corre]);
  // Olvidaste tocar Terminar: después de 90 min sin series se cierra solo, 5 min después de la última
  const quieto = entrenoQuieto(x, ahora);
  useEffect(() => { if (quieto) accion('gym-entreno-terminar', { en: (x.ultimo || x.inicio) + 5 * 60000 }); }, [quieto]);
  const caja = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', m: '0 0 12px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider', fontSize: TAMANO.nota };
  const t = tiemposDia(d, sem, e(), ahora) as Fin, cardioYTotal = t.cardio && t.fuerza ? <Box component="span" sx={GRIS}> · 🏃 cardio {duracion(t.cardio.min)} · total <b>{duracion(t.total)}</b>{t.gym && t.gym.min - t.total >= 5 ? <> · en el gym {duracion(t.gym.min)} ({hora(t.gym.inicio)} – {hora(t.gym.fin)})</> : null}</Box> : null;
  // ✏️ Corregir las horas (un entreno de más de 3 h casi seguro es un error: lo avisa y abre la corrección)
  const raro = !!(t.fuerza && !t.fuerza.enCurso && t.fuerza.min > ENTRENO_RARO), abierto = editar || raro;
  // Abierta por el aviso, queda abierta al corregir el inicio (así se puede corregir también el fin)
  useEffect(() => { if (raro) ponerEditar(true); }, [raro]);
  const lapiz = t.fuerza && !t.fuerza.enCurso ? <Button size="small" color="secondary" aria-label="Corregir las horas del entreno" aria-expanded={abierto} onClick={() => ponerEditar(!abierto)} sx={MINI}>✏️</Button> : null;
  const correccion = abierto && t.fuerza && !t.fuerza.enCurso ? (
    <Box sx={{ flexBasis: '100%', display: 'grid', gap: '6px' }}>
      {raro ? <Box component="p" sx={{ m: 0, color: 'warning.main' }}>⚠️ Más de 3 horas parece un error del contador (una serie anotada mucho antes o mucho después). Pon la hora real:</Box> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <Campo key={'i' + t.fuerza.inicio} etiqueta="Empecé a las" type="time" data-cambio="entreno-hora" data-f={t.fuerza.fecha} data-k="inicio" defaultValue={hhmm(t.fuerza.inicio)} />
        <Campo key={'f' + t.fuerza.fin} etiqueta="Terminé a las" type="time" data-cambio="entreno-hora" data-f={t.fuerza.fecha} data-k="fin" defaultValue={hhmm(t.fuerza.fin)} />
      </Box>
    </Box>
  ) : null;
  // Otro día (o el de hoy ya cerrado): lo que duró, para consultarlo siempre
  if (!x && t.fuerza) return (
    <Box data-t="entreno" sx={[caja, raro ? { borderColor: 'warning.main' } : null]}>
      <span>✓ Fuerza el {fechaCorta(t.fuerza.fecha)}: <b>{duracion(t.fuerza.min)}</b> <Box component="span" sx={GRIS}>({hora(t.fuerza.inicio)} – {hora(t.fuerza.fin)})</Box>{cardioYTotal}</span>
      {lapiz}
      {correccion}
    </Box>
  );
  if (sem !== semanaActual()) return null;
  // Hoy ya se entrenó otro día de la rutina: este no arranca solo
  if (!x && (hoyX || (d.extra && d.fecha !== iso()))) return null;
  if (!x) return (
    <Box data-t="entreno" sx={caja}>
      <Box component="span" sx={GRIS}>⏱ El contador del entreno arranca con tu primera serie</Box>
      <Button size="small" color="secondary" onClick={() => accion('gym-entreno-empezar', { dia: d.id })} sx={MINI}>▶ Empezar ya</Button>
    </Box>
  );
  if (x.fin) return (
    <Box data-t="entreno" sx={caja}>
      <span>✓ Fuerza hoy: <b>{duracion(t.fuerza ? t.fuerza.min : minutosEntreno(x))}</b> <Box component="span" sx={GRIS}>({hora(x.inicio)} – {hora(x.fin)})</Box>{cardioYTotal}</span>
      <Box sx={{ display: 'flex', gap: '6px' }}>{lapiz}<Button size="small" color="secondary" onClick={() => accion('gym-entreno-seguir')} sx={MINI}>↺ Seguir</Button></Box>
      {correccion}
    </Box>
  );
  // Sin el rato del cardio (si después del cardio tocaste "↺ Seguir")
  const s = Math.max(0, Math.floor((t.fuerza ? t.fuerza.ms : ahora - x.inicio) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), dos = (n: number) => String(n).padStart(2, '0');
  return (
    <Box data-t="entreno" sx={[caja, { borderColor: 'primary.main' }]}>
      <span>⏱ Fuerza <Box component="b" role="timer" sx={{ fontSize: TAMANO.destacado, fontVariantNumeric: 'tabular-nums' }}>{(h ? h + ':' + dos(m) : m) + ':' + dos(s % 60)}</Box> <Box component="span" sx={GRIS}>· desde las {hora(x.inicio)}</Box></span>
      <Button size="small" color="secondary" onClick={() => accion('gym-entreno-terminar')} sx={MINI}>⏹ Terminar</Button>
    </Box>
  );
}

// Baja al ejercicio en el que vas cuando la vista lo pide (al abrir el día o terminar un ejercicio)
// quieto (🎯 modo Entrenando): la tarjeta ya está arriba; solo deja el cursor en la serie, sin mover la pantalla
const cursorEnLaSerie = () => { const c = document.querySelector('[data-actual] [data-serie]') as HTMLElement | null; if (c) c.focus({ preventScroll: true }); };
function IrAlActual({ ir, quieto = false }: { ir: boolean; quieto?: boolean }) {
  useEffect(() => { if (ir) { const t = setTimeout(quieto ? cursorEnLaSerie : G.irAlActual, 60); return () => clearTimeout(t); } return undefined; });
  return null;
}

// ⏱ Con la versión corta, lo que hoy no entra pasa al final (el orden de la rutina no cambia)
function ordenCorto(d: Fin, sem: number) {
  const grupos = gruposDia(d.ejercicios) as Fin[][], fuera = G.fueraHoy(d, sem) as Set<string>;
  if (!fuera.size) return grupos;
  return [...grupos.filter((g) => !fuera.has(g[0].id)), ...grupos.filter((g) => fuera.has(g[0].id))];
}

// ✏️ Editar los ejercicios del día sin salir del Gym (solo en la semana actual: las pasadas se ven como las hiciste)
function EditarDia({ d, sem }: { d: Fin; sem: number }) {
  const est = e() as Fin, i = est.rutina.indexOf(d);
  if (sem !== semanaActual() || i < 0 || d.id === 'core') return null;
  return (
    <TarjetaPlegable vista={VISTA} clave="✏️ Editar este día" titulo="✏️ Editar este día" cerradaAlInicio sx={{ mb: '14px' }}>
      <Box data-t="editar-dia" sx={{ display: 'grid', gap: '6px' }}>
        <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary' }}>Cambia nombres, series, orden; agrega o quita ejercicios. <b>Vale desde esta semana</b>: las anteriores quedan como las hiciste y los pesos siguen con el ejercicio aunque le cambies el nombre.</Box>
        <EditorEjercicios e={est} lista="rutina" i={i} key={d.id} />
      </Box>
    </TarjetaPlegable>
  );
}

// 📋 Copiar o compartir el resumen del día (en la lista y en 🏁 Listo del modo Entrenando)
const copiarDia = (d: Fin, sem: number) => (
  <Box sx={{ display: 'grid', gap: '4px', m: '0 0 12px', '& > button': { justifySelf: 'start' } }}>
    <Button color="secondary" onClick={() => accion('gym-copiar', { dia: d.id })}>📋 Copiar resumen del día</Button>
    <Button color="secondary" onClick={() => accion('gym-imagen', { dia: d.id })}>🖼️ Imagen del resumen</Button>
    <Desplegable titulo="Ver texto">
      <Box component="pre" sx={{ whiteSpace: 'pre-wrap', font: '13px/1.5 ui-monospace, Consolas, monospace', bgcolor: 'background.default', border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, p: '10px', m: '4px 0 0', userSelect: 'all', overflowWrap: 'anywhere' }}>{textoDia(d, sem)}</Box>
    </Desplegable>
  </Box>
);

// 🎯 Modo «Entrenando» (src/gym-foco.js): con el entreno de hoy en marcha, solo el ejercicio en el que vas. Gym.tsx lo usa
// también para esconder la cabecera de la semana
export function modoDia(d: Fin, sem: number) {
  const grupos = ordenCorto(d, sem), fuera = G.fueraHoy(d, sem) as Set<string>;
  const pendientes = cuantosPendientes(grupos, (ej: Fin) => !!G.avanceEj(ej, sem).fila && !fuera.has(ej.id));
  return { grupos, modo: modoFoco({ entreno: entrenoHoy(), diaId: d.id, sem, actual: semanaActual(), verTodo: G.verFoco().verTodo, pendientes, cliente: esCuentaCliente() }) as 'entrenando' | 'listo' | null };
}

// Aprender o Directo: solo el admin y diegozvanegas@gmail.com. El resto va en Directo.
function ElegirModo() {
  if (esCuentaCliente() || !puedeElegirModo(miRol(), correoSesion())) return null;
  const modo = modoGym((e() as Fin).config, miRol(), correoSesion());
  const opciones: [string, string][] = [['aprender', 'Aprender'], ['directo', 'Directo']];
  return (
    <Box role="group" aria-label="Modo del día" data-t="gym-modo" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', mb: '12px' }}>
      <Box component="span" sx={{ fontSize: TAMANO.nota, color: 'text.secondary', minWidth: 0 }}>Modo</Box>
      {opciones.map(([id, texto]) => {
        const si = modo === id;
        return <Chip key={id} clickable aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={texto} onClick={() => accion('gym-modo', { v: id })} sx={{ minHeight: 40 }} />;
      })}
    </Box>
  );
}

export function dia(d: Fin, sem: number) {
  const r = resumenSemana(rutinaDe([d], sem, e()), regs(sem)) as Fin, ir = G.prepararDia(d, sem) as boolean;
  const { grupos, modo } = modoDia(d, sem), x = entrenoHoy() as Fin, foco = G.verFoco(), cliente = esCuentaCliente();
  const marca = cliente ? <Box data-t="dia-cliente" sx={{ display: 'none' }} /> : null;
  if (modo) return (
    <>
      {marca}
      <ElegirModo />
      <GymFoco d={d} sem={sem} modo={modo} grupos={grupos} p={{
        tarjeta: (g, s) => (g.length === 2 ? biserie(g[0], g[1], s, true) : ejercicio(g[0], s, '', true)),
        contador: <ContadorEntreno d={d} sem={sem} />,
        informe: cliente || !r.hechas ? null : <InformeSesion d={d} sem={sem} hechas={r.hechas} plan={r.plan} />,
        core: core(d, sem), cardio: cardio(d, sem), analisis: cliente || !r.hechas ? null : analisis(d, sem), copiar: r.hechas ? copiarDia(d, sem) : null,
        hechas: r.hechas, plan: r.plan,
      }} />
      <IrAlActual ir={ir} quieto />
    </>
  );
  // Con «Ver todo» en pleno entreno: volver al foco
  const volver = foco.verTodo && sem === semanaActual() && d.id !== 'core' && (cliente || (x && !x.fin && x.dia === d.id))
    ? <Button fullWidth data-t="foco-volver" onClick={() => accion('gym-foco-enfocar')} sx={{ mb: '12px', minHeight: 48 }}>🎯 Solo el ejercicio actual</Button> : null;
  return (
    <>
      {marca}
      <ElegirModo />
      {/* 🛌 Descarga sin ir: esa semana no toca gym; si igual vienes, se anota con la mitad de las series */}
      {esDescanso(sem, e()) && d.id !== 'core' ? (
        <Box data-t="dia-descanso" sx={{ m: '0 0 12px', p: '10px 12px', borderRadius: ESQUINA.campo, bgcolor: tokens.moradoFondo, color: tokens.moradoInk, fontSize: TAMANO.nota, display: 'grid', gap: '4px' }}>
          <b>🛌 Esta semana descansas: hoy no toca gym</b>
          <Box component="span" sx={{ color: 'text.primary' }}>Camina 30-45 minutos o haz 10 de movilidad si quieres moverte. Si igual vienes, la app te pone la mitad de las series y el mismo peso.</Box>
        </Box>
      ) : null}
      {d.extra ? null : <DescansoDia d={d} sem={sem} />}
      {calentamiento(d, sem)}
      <Box sx={{ ...FILA, mt: '4px', mb: '6px' }}><Box component="b" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{d.nombre}{d.extra ? ' · extra' : ''}</Box><span>{r.hechas} / {r.plan} series</span></Box>
      <Avance parte={r.plan ? r.hechas / r.plan : 0} />
      {cliente ? null : <PlanDelDia d={d} sem={sem} />}
      <ContadorEntreno d={d} sem={sem} />
      {volver}
      <TiemposPorEjercicio d={d} sem={sem} />
      <AntesDeEntrenar key={d.id} d={d} sem={sem} />
      <TocaSubir d={d} sem={sem} />
      {!cliente && sem === semanaActual() ? <ChequeoMensual /> : null}
      {cliente ? null : <FutbolHoy d={d} sem={sem} />}
      <AvisoPesos d={d} sem={sem} />
      {cliente ? null : <Esencial d={d} sem={sem} />}
      {cliente ? null : <Ocupadas d={d} sem={sem} />}
      <DolorYPlan d={d} sem={sem} />
      {cliente ? null : <CuidaArticulaciones d={d} sem={sem} />}
      {grupos.map((g) => (g.length === 2 ? biserie(g[0], g[1], sem) : ejercicio(g[0], sem)))}
      {core(d, sem)}
      {cardio(d, sem)}
      {cliente ? null : <EditarDia d={d} sem={sem} />}
      <EditarExtra d={d} estado={e()} />
      {r.hechas ? <>
        {copiarDia(d, sem)}
        {!cliente && r.plan > 0 && r.hechas >= r.plan ? <InformeSesion d={d} sem={sem} hechas={r.hechas} plan={r.plan} /> : null}
        {cliente ? null : analisis(d, sem)}
        {cliente ? null : <HoyVsUltima d={d} sem={sem} />}
        {cliente ? null : <ComoTeFue d={d} sem={sem} />}
      </> : null}
      <IrAlActual ir={ir} />
    </>
  );
}
