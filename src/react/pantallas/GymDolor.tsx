// 🛡️ Dolor y plan de cuidado (src/dolor.js): por cada articulación que molestó en 14 días o con plan activo,
// 🔍 por qué te duele (con tus números), el plan de 2 semanas (tirando, empujando o las dos), cómo amaneció (0-10)
// y qué decide el plan. El dolor 0-10 de cada ejercicio va en la tarjeta del ejercicio (GymDia.tsx, EscalaDolor).
import { Box, Button, Chip } from '@mui/material';
import { e, semanaActual } from '../../estado.js';
import { iso } from '../../fechas.js';
import { cuidadoDe } from '../../analisis.js';
import { ARTICULACIONES, resumenArticulaciones } from '../../articulaciones.js';
import { cargaArticulaciones } from '../../progresion.js';
import { rutinaDeSemana } from '../../rutina-versiones.js';
import { delZona, causasDolor, patronDolor, planDe, decisionPlan, afectaPlan, cambioPorDolor, consejoPatron, PATRONES, DIAS_PLAN, DOLOR_OK, REPS_VUELTA, SEMANAS_ENTRE_SUBIDAS } from '../../dolor.js';
import { accion } from '../acciones';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Desplegable } from '../ui/Desplegable';
import { usarEstado } from '../usarEstado';
import { tokens, TAMANO, ESQUINA } from '../tema';

type Fin = any;
const GRIS = { color: 'text.secondary', fontSize: TAMANO.nota };
const A = ARTICULACIONES as Record<string, string>;
const COLOR: Record<string, string> = { volver: 'success.main', aliviar: 'error.main', alargar: 'warning.main', seguir: 'text.primary', empezar: 'text.secondary' };

// 📏 0 a 10 en chips (dos filas en el celular). valor null = sin anotar; tocar el mismo lo quita
export function EscalaDolor({ titulo, valor, alElegir, t }: { titulo: string; valor: number | null | undefined; alElegir: (n: number) => void; t?: string }) {
  return (
    <Box role="group" data-t={t} aria-label={titulo} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: TAMANO.chica, color: 'text.secondary' }}>
      <span>{titulo}</span>
      {Array.from({ length: 11 }, (_, n) => {
        const si = valor === n;
        return <Chip key={n} clickable size="small" aria-pressed={si} aria-label={'Dolor ' + n + ' de 10'} label={n}
          color={si ? (n >= 6 ? 'error' : n > DOLOR_OK ? 'warning' : 'success') : 'default'} variant={si ? 'filled' : 'outlined'}
          onClick={() => alElegir(n)} sx={{ minWidth: 34, minHeight: 34 }} />;
      })}
    </Box>
  );
}

function Causas({ zona, ctx }: { zona: string; ctx: Fin }) {
  const est = e() as Fin, lista = causasDolor(est, zona, ctx) as Fin[];
  if (!lista.length) return <Box sx={GRIS}>Todavía no veo una causa clara en tus datos. Anota en cada ejercicio cuándo duele: así sé si es tirando o empujando.</Box>;
  return (
    <Box component="ul" data-t="dolor-causas" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '4px' }}>
      {lista.map((c) => (
        <Box component="li" key={c.clave} sx={{ fontSize: TAMANO.nota }}>
          <Desplegable titulo={<span>{c.icono} <b>{c.titulo}</b></span>}>
            <Box sx={{ ...GRIS, mt: '4px' }}>{c.detalle}</Box>
          </Desplegable>
        </Box>
      ))}
    </Box>
  );
}

function Zona({ zona, d, ctx, veces }: { zona: string; d: Fin; ctx: Fin; veces: string }) {
  const est = e() as Fin, hoy = iso(), plan = planDe(est, zona) as Fin, nom = A[zona] || zona;
  const detectado = (patronDolor(ctx.molestias, ctx.rutinaDe(ctx.sem), zona) as Fin).patron as string | null;
  if (!plan) {
    return (
      <Box data-t={'dolor-' + zona} sx={{ display: 'grid', gap: '6px', p: '10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
        <b>{nom}{veces ? <Box component="span" sx={{ ...GRIS, fontWeight: 400 }}> · {veces}</Box> : null}</b>
        <Box sx={{ fontSize: TAMANO.nota, fontWeight: 700 }}>🔍 ¿Por qué te duele?</Box>
        <Causas zona={zona} ctx={ctx} />
        <Box sx={{ fontSize: TAMANO.nota, mt: '4px' }}><b>🛡️ Plan de {DIAS_PLAN / 7} semanas:</b> 25 % menos de peso y 12-15 reps en lo que carga {delZona(zona).replace(/^de la /, 'la ').replace(/^del /, 'el ')}, sin subir, con el dolor de 0 a 10 en cada ejercicio. ¿Cuándo te duele?</Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {Object.entries(PATRONES).filter(([k]) => BRAZO.includes(zona) || k === 'ambos').map(([k, t]) => (
            <Button key={k} size="small" color={k === (detectado || 'ambos') ? 'primary' : 'secondary'}
              data-t={'dolor-empezar-' + k} onClick={() => accion('dolor-plan', { zona, patron: k })} sx={{ minHeight: 40 }}>
              {BRAZO.includes(zona) ? t : '🛡️ Me duele ahora'}{k === detectado ? ' (tus datos)' : ''}
            </Button>
          ))}
        </Box>
        <Box sx={{ fontSize: TAMANO.nota, mt: '4px' }}><b>🦵 ¿Ya no duele y vienes saliendo de una lesión?</b> Subida suave sin fecha de fin: mismo peso a {REPS_VUELTA}-12 reps y sube medio disco (o 2,5 kg) cada {SEMANAS_ENTRE_SUBIDAS} semanas si no duele, no el día antes del fútbol.</Box>
        <Button size="small" color="secondary" data-t={'dolor-vuelta-' + zona} onClick={() => accion('dolor-plan', { zona, vuelta: 1 })} sx={{ justifySelf: 'start', minHeight: 40 }}>🦵 Vengo saliendo de una lesión</Button>
      </Box>
    );
  }
  if (plan.vuelta) return <Vuelta zona={zona} d={d} plan={plan} />;
  const dec = decisionPlan(est, zona, hoy) as Fin, manana = ((((est.dias || {})[hoy] || {}).dolorManana) || {})[zona];
  const hoyCarga = ((d && d.ejercicios) || []).filter((ej: Fin) => afectaPlan(ej, zona, plan));
  const cambios = hoyCarga.map((ej: Fin) => ({ ej, alt: cambioPorDolor(ej) as string, duele: dec.cambiar.includes(ej.nombre) })).filter((x: Fin) => x.alt || x.duele);
  return (
    <Box data-t={'dolor-plan-' + zona} sx={{ display: 'grid', gap: '8px', p: '10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <b>🛡️ Plan {delZona(zona)} · día {Math.min(dec.dia, 99)} de {DIAS_PLAN}</b>
        <Box component="span" sx={GRIS}>{PATRONES[plan.patron as keyof typeof PATRONES]}</Box>
      </Box>
      <Box data-t="dolor-decision" sx={{ fontSize: TAMANO.nota, fontWeight: 700, color: COLOR[dec.estado] }}>{dec.texto}</Box>
      <EscalaDolor t="dolor-manana" titulo="🌅 ¿Cómo amaneció hoy?" valor={manana} alElegir={(n) => accion('dolor-manana', { zona, v: n })} />
      <Box sx={GRIS}>En cada ejercicio que lo carga verás la meta bajada y «📏 Dolor 0-10». Hasta {DOLOR_OK}/10 vale si al otro día no amanece peor.</Box>
      {hoyCarga.length ? <Box sx={{ fontSize: TAMANO.nota }}>Hoy lo cargan {hoyCarga.length}: {hoyCarga.map((x: Fin) => x.nombre).join(', ')}.</Box> : null}
      {cambios.length ? (
        <Box data-t="dolor-cambios" sx={{ display: 'grid', gap: '2px', fontSize: TAMANO.nota }}>
          <b>🔄 Mientras duela, cambia:</b>
          {cambios.map((x: Fin) => <span key={x.ej.id}>{x.duele ? '⚠️ ' : '· '}{x.ej.nombre} → {x.alt || 'otro que no duela («Hoy lo hago de otra forma»)'}</span>)}
        </Box>
      ) : null}
      {consejoPatron(zona, plan.patron) ? <Box sx={GRIS}>{consejoPatron(zona, plan.patron)}</Box> : null}
      <Desplegable titulo={<b>🔍 ¿Por qué te duele?</b>}><Box sx={{ mt: '4px' }}><Causas zona={zona} ctx={ctx} /></Box></Desplegable>
      <Desplegable titulo="Cambiar cuándo duele">
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mt: '4px' }}>
          {Object.entries(PATRONES).map(([k, t]) => <Chip key={k} clickable aria-pressed={plan.patron === k} color={plan.patron === k ? 'primary' : 'default'} variant={plan.patron === k ? 'filled' : 'outlined'} label={t} onClick={() => accion('dolor-plan', { zona, patron: k })} />)}
        </Box>
      </Desplegable>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {dec.estado === 'alargar' || dec.vencido ? <Button size="small" color="secondary" data-t="dolor-alargar" onClick={() => accion('dolor-alargar', { zona })} sx={{ minHeight: 40 }}>+1 semana</Button> : null}
        <Button size="small" color={dec.estado === 'volver' ? 'primary' : 'secondary'} data-t="dolor-terminar" onClick={() => accion('dolor-terminar', { zona })} sx={{ minHeight: 40 }}>{dec.estado === 'volver' ? '✓ Terminar y volver a subir' : 'Terminar el plan'}</Button>
      </Box>
      <Box sx={{ ...GRIS, fontSize: TAMANO.chica }}>Si el dolor es punzante, te despierta de noche, sientes hormigueo o pierdes fuerza, ve a un fisioterapeuta.</Box>
    </Box>
  );
}

// 🦵 Vuelta suave activa: semana, qué decide, cómo amaneció, qué ejercicios la cargan hoy y terminar
function Vuelta({ zona, d, plan }: { zona: string; d: Fin; plan: Fin }) {
  const est = e() as Fin, hoy = iso(), dec = decisionPlan(est, zona, hoy) as Fin;
  const manana = ((((est.dias || {})[hoy] || {}).dolorManana) || {})[zona];
  const hoyCarga = ((d && d.ejercicios) || []).filter((ej: Fin) => afectaPlan(ej, zona, plan));
  return (
    <Box data-t={'dolor-plan-' + zona} sx={{ display: 'grid', gap: '8px', p: '10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
      <b>🦵 Vuelta suave {delZona(zona)} · semana {dec.semana}</b>
      <Box data-t="dolor-decision" sx={{ fontSize: TAMANO.nota, fontWeight: 700, color: COLOR[dec.estado] }}>{dec.texto}</Box>
      <EscalaDolor t="dolor-manana" titulo="🌅 ¿Cómo amaneció hoy?" valor={manana} alElegir={(n) => accion('dolor-manana', { zona, v: n })} />
      <Box sx={GRIS}>Sube solo si: no dolió más de {DOLOR_OK}/10, la última subida fue hace {SEMANAS_ENTRE_SUBIDAS} semanas o más, mañana no hay fútbol y marcaste 🧘 la movilidad (si usas tu lista). Si algo duele, anótalo en «📏 Dolor 0-10» del ejercicio.</Box>
      {hoyCarga.length ? <Box sx={{ fontSize: TAMANO.nota }}>Hoy lo cargan {hoyCarga.length}: {hoyCarga.map((x: Fin) => x.nombre).join(', ')}.</Box> : null}
      <Button size="small" color="secondary" data-t="dolor-terminar" onClick={() => accion('dolor-terminar', { zona })} sx={{ justifySelf: 'start', minHeight: 40 }}>Ya estoy bien: terminar</Button>
    </Box>
  );
}

// Las articulaciones con molestias recientes o con plan; las demás se pueden empezar desde «Me duele otra»
const BRAZO = ['codo', 'hombro', 'muneca'];
const ARRIBA = [...BRAZO, 'rodilla'];
export function DolorYPlan({ d, sem }: { d: Fin; sem: number }) {
  usarEstado();
  if (sem !== semanaActual() || !d || d.id === 'core') return null;
  const est = e() as Fin, hoy = iso(), cu = cuidadoDe(hoy) as Fin;
  const rutinaDe = (s: number) => rutinaDeSemana(est, s), carga = cargaArticulaciones(est, sem, rutinaDe, cu.molestias) as Fin;
  const ctx = { sem, rutinaDe, molestias: cu.molestias, carga, cuidado: cu, partidos: carga.partidos };
  const resumen = (resumenArticulaciones(cu.molestias) as Fin[]).filter((x) => ARRIBA.includes(x.zona) || planDe(est, x.zona));
  const zonas = [...new Set([...Object.keys(est.cuidadoPlan || {}), ...resumen.map((x) => x.zona)])];
  const veces = (z: string) => { const x = resumen.find((r) => r.zona === z); return x ? x.veces + (x.veces === 1 ? ' vez' : ' veces') + ' en 14 días' : ''; };
  const otras = ARRIBA.filter((z) => !zonas.includes(z));
  const titulo = '🛡️ Dolor y plan de cuidado' + (Object.keys(est.cuidadoPlan || {}).length ? ' · activo' : zonas.length ? ' · ' + zonas.map((z) => A[z].split(' ')[0]).join(' ') : '');
  return (
    <TarjetaPlegable vista="gym" clave="🛡️ Dolor y plan" titulo={titulo} cerradaAlInicio={!zonas.length} sx={{ display: 'grid', gap: '8px' }}>
      <Box data-t="dolor-y-plan" sx={{ display: 'grid', gap: '8px' }}>
        {zonas.map((z) => <Zona key={z} zona={z} d={d} ctx={ctx} veces={veces(z)} />)}
        {otras.length ? (
          <Desplegable titulo={zonas.length ? 'Me duele otra' : '🤕 ¿Te duele algo? Empieza por ahí'}>
            <Box sx={{ display: 'grid', gap: '8px', mt: '6px' }}>
              {otras.map((z) => <Zona key={z} zona={z} d={d} ctx={ctx} veces="" />)}
            </Box>
          </Desplegable>
        ) : null}
      </Box>
    </TarjetaPlegable>
  );
}
