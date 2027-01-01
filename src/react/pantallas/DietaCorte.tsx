// 🔥 Corte agresivo (Dieta): lo que pide cada día, cómo quedarían tus planes (antes → después) y, con confirmación, recalcula todos
// los planes. Mientras dura: semana, días que faltan, kg bajados, el ritmo real contra el 0,75-1 % por semana y "Terminar el corte"
// (vuelven tus macros de antes, recalculadas con tu peso de ese día). Las reglas están en src/corte.js.
// ⚡ Minicut: 3 semanas con comidas fijas y la guía de entreno; al terminar vuelven tus planes enteros.
import { useState, type ReactNode } from 'react';
import { Box, Button, Card } from '@mui/material';
import { e as estado, guardar, tipoDieta, sesionesDeFecha, hayFutbol } from '../../estado.js';
import { iso, fechaCorta, sumarDias, diaSemana, lunesDeFecha, diasEntre } from '../../fechas.js';
import { totalPlan, pesos } from '../../dieta.js';
import { CORTE, MINI, planCorte, empezarCorte, terminarCorte, estadoCorte, promedioSemana, planMini, empezarMini, mantenimiento, seriesMini, semanaMini } from '../../corte.js';
import { configSemana } from '../../metas-semana.js';
import { ritmoReal } from '../../meta-peso.js';
import { miles, toast } from '../../ui.js';
import { pesoActual, TIPOS_PLAN } from '../../vistas/dieta.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Nota } from '../ui/Textos';
import { Avance, Cifras, Opciones } from '../ui/Varios';
import { Bienestar } from './DietaBienestar';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const VISTA = 'dieta';
const TIPOS = TIPOS_PLAN as Record<string, string>;
const r0 = (n: number) => Math.round(n || 0);
const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
const Rojo = ({ children }: { children: ReactNode }) => (
  <Box component="p" role="alert" sx={{ color: tokens.rojoSuave, bgcolor: tokens.rojoFondo, border: '1px solid', borderColor: tokens.rojo, borderRadius: ESQUINA.campo, p: '8px 10px', fontSize: TAMANO.nota, my: '8px' }}>{children}</Box>
);

// Una fila por día: kcal de antes → después y los macros nuevos
function Tabla({ resultados }: { resultados: Fin[] }) {
  return (
    <Box component="ul" data-t="corte-tabla" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '6px' }}>
      {resultados.map(([t, r]: Fin) => (
        <Box component="li" key={t} sx={{ p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <b>{TIPOS[t] || t}</b>
            <span>{r.antes ? <Box component="s" sx={{ color: 'text.secondary', mr: '6px' }}>{miles(r0(r.antes.kcal))}</Box> : null}<b>{miles(r0(r.despues.kcal))} kcal</b></span>
          </Box>
          <Box component="small" sx={{ color: 'text.secondary' }}>P {r0(r.despues.p)} g · C {r0(r.despues.c)} g · G {r0(r.despues.g)} g</Box>
        </Box>
      ))}
    </Box>
  );
}

function ritmoTexto(ritmo: number | null, peso: number) {
  if (ritmo == null) return { texto: 'Pésate al menos 4 días por semana: con 2 semanas de datos te digo si vas al ritmo.', rojo: false };
  const baja = -ritmo, pct = (baja / peso) * 100;
  const n = f1(baja) + ' kg por semana (' + f1(pct) + ' %)';
  if (pct > 1.1) return { texto: '🐇 Bajas ' + n + ': demasiado rápido, se va músculo. Suma 150-200 kcal de carbos alrededor del gym y del partido.', rojo: true };
  if (pct >= 0.6) return { texto: '✅ Bajas ' + n + ': es el ritmo de un corte agresivo.', rojo: false };
  if (baja > 0.1) return { texto: '🐢 Bajas ' + n + ': más lento de lo que pide el corte. Antes de recortar más, revisa que estés cumpliendo el plan (fines de semana, bebidas, picoteo).', rojo: false };
  return { texto: '⏸ El peso no baja (' + f1(-baja) + ' kg por semana). Casi siempre es comida que no se anota: 7 días anotando todo antes de tocar el plan.', rojo: true };
}

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const LISTA = { m: 0, pl: '20px', display: 'grid', gap: '6px', fontSize: TAMANO.media } as const;
const cantidad = (i: Fin, alimentos: Fin[]) => {
  const a = alimentos.find((x) => x.id === i.alimento);
  if (!a) return '';
  return a.por === 'g' ? i.cant + ' g de ' + a.nombre.toLowerCase() : a.por === 'u' && i.cant !== 1 ? String(i.cant).replace('.', ',') + ' ' + a.nombre.toLowerCase() : a.nombre;
};

// 🍽 Las comidas de cada tipo de día del minicut
function ComidasMini({ planes, alimentos }: { planes: [string, Fin][]; alimentos: Fin[] }) {
  return (
    <Box data-t="mini-comidas" sx={{ display: 'grid', gap: '12px' }}>
      {planes.map(([t, plan]) => (
        <Box key={t}>
          <b>{TIPOS[t] || t} · {miles(r0(totalPlan(plan, alimentos).kcal))} kcal</b>
          <Box component="ul" sx={{ ...LISTA, gap: '2px', mt: '4px' }}>
            {plan.comidas.map((c: Fin, n: number) => <li key={n}><b>{c.nombre}:</b> {c.items.map((i: Fin) => cantidad(i, alimentos)).filter(Boolean).join(', ')}</li>)}
          </Box>
        </Box>
      ))}
      <Nota sx={{ m: 0 }}>El arroz va pesado cocido. Pesa también el aceite: cada cucharada suma unas 120 kcal.</Nota>
    </Box>
  );
}

// 🏋️ Los próximos 7 días (fuerza, inclinada, pasos, partido y calorías) y cómo entrenar mientras dura
function EntrenoMini({ desde, planes, alimentos }: { desde: string; planes: Record<string, Fin>; alimentos: Fin[] }) {
  const fechas = Array.from({ length: 7 }, (_, n) => sumarDias(desde, n)), pasos = Number((estado() as Fin).config.metas.pasos) || 10000;
  const sesiones = fechas.map((f) => sesionesDeFecha(f) as Fin[]), lunes = lunesDeFecha(desde), meta = Number(configSemana().dias.inclinada);
  // Por semanas de lunes a domingo: así los días de inclinada no se corren al pasar los días
  const semana = (l: string) => semanaMini(Array.from({ length: 7 }, (_, n) => sumarDias(l, n)).map((f) => ({ fuerza: (sesionesDeFecha(f) as Fin[]).length > 0, pierna: (sesionesDeFecha(f) as Fin[]).some((s) => s.calentamiento === 'pierna'), futbol: hayFutbol(f), futbolManana: hayFutbol(sumarDias(f, 1)), futbolAyer: hayFutbol(sumarDias(f, -1)) })), meta);
  const extra = [...semana(lunes), ...semana(sumarDias(lunes, 7))].slice(diasEntre(lunes, desde));
  return (
    <TarjetaPlegable vista={VISTA} clave="⚡ Entreno en el minicut" titulo="🏋️ Tu semana en el minicut">
      <Box component="ul" data-t="mini-semana" sx={{ listStyle: 'none', m: '0 0 10px', p: 0, display: 'grid', gap: '6px' }}>
        {fechas.map((f, n) => {
          const t = tipoDieta(f) as string, juega = hayFutbol(f), x = extra[n];
          const hace = [...sesiones[n].map((s) => '💪 ' + s.nombre), x.inclinada ? '🚶 Inclinada ' + x.inclinada : '', juega ? '⚽ Fútbol' : '', sesiones[n].length || juega ? '' : '😌 Descanso',
            juega ? '' : '👟 ' + miles(pasos) + (x.pasosMas ? '-' + miles(pasos + 2000) : '') + ' pasos'].filter(Boolean);
          return (
            <Box component="li" key={f} sx={{ p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                <b>{DIAS[diaSemana(f) - 1]} {fechaCorta(f)}</b>
                {planes[t] ? <span>{miles(r0(totalPlan(planes[t], alimentos).kcal))} kcal</span> : null}
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', fontSize: TAMANO.nota, color: 'text.secondary' }}>{hace.map((h) => <Box component="span" key={h} sx={{ minWidth: 0 }}>{h}</Box>)}</Box>
            </Box>
          );
        })}
      </Box>
      <Box component="ul" sx={LISTA}>
        <li><b>Mismo peso, menos series:</b> si hacías 4, haz {seriesMini(4)}; si hacías 3, haz {seriesMini(3)}. Así descansas sin perder fuerza.</li>
        <li><b>Deja 2-3 repeticiones en reserva</b> y no busques récords.</li>
        <li><b>Si hay pierna y partido el mismo día,</b> 2 series por ejercicio.</li>
        <li><b>Inclinada:</b> después de las pesas, a un ritmo en que puedas hablar y sin colgarte de las barandas. Suma a tus pasos: 30 minutos son unos 3.000.</li>
        <li><b>Si algo te duele,</b> 10-12 repeticiones, y baja la carga si pasa de 3/10. Si es la rodilla, baja la inclinación a 6-8.</li>
        <li><b>El día de partido,</b> ni inclinada ni pasos de más.</li>
      </Box>
      <Nota>Es una guía: el Gym sigue mostrando las series de tu rutina.</Nota>
    </TarjetaPlegable>
  );
}

const AntesMini = () => (
  <TarjetaPlegable vista={VISTA} clave="⚡ Antes del minicut" titulo="⚠️ Antes de empezar">
    <Box component="ul" sx={LISTA}>
      <li>No lo empieces si vienes de otro corte: primero 1-2 semanas en mantenimiento.</li>
      <li>Pésate a diario en ayunas. La primera semana baja más porque parte es agua: no recortes más comida.</li>
      <li>Desde la segunda, si bajas más del 1 % por semana, suma 150-200 kcal de arroz.</li>
      <li>Para antes si te mareas, duermes mal varios días o pierdes fuerza en dos entrenos seguidos.</li>
      <li>No es para ti si estás en embarazo o lactancia, eres menor de edad o tienes o tuviste un trastorno de la alimentación. Si tomas medicamentos o tienes una enfermedad, consúltalo antes.</li>
    </Box>
  </TarjetaPlegable>
);

// ⚡ Antes de empezar el minicut: cuánto comerías, las comidas, el entreno y la confirmación
function MiniNuevo({ dt, peso, hoy }: { dt: Fin; peso: number; hoy: string }) {
  const [confirmar, ponerConfirmar] = useState(false), p = planMini(dt, peso) as Fin;
  if (!p.disponible) return <Card component="section" data-t="mini-no" sx={{ mb: '14px' }}><Nota>{p.resultados.length ? 'Con tu peso (' + f1(peso) + ' kg) el minicut quedaría por debajo de ' + miles(MINI.kcalMin) + ' kcal algún día: es muy poca comida para hacerlo sin un nutricionista.' : 'Aún no tienes planes de comida: créalos primero en 📋 Planes.'}</Nota></Card>;
  const planes = Object.fromEntries(p.resultados.map(([t, r]: Fin) => [t, r.plan])) as Record<string, Fin>;
  const antes = promedioSemana(dt.planes, dt.alimentos), despues = promedioSemana(planes, p.alimentos), ultimo = sumarDias(hoy, MINI.semanas * 7 - 1);
  const empezar = () => {
    if (!empezarMini(estado().dieta, peso, hoy)) return;
    guardar(); window.scrollTo(0, 0);
    toast('⚡ Minicut empezado: tus planes tienen las comidas de estas 3 semanas');
  };
  return (
    <>
      <Card component="section" data-t="mini" sx={{ mb: '14px' }}>
        <Box component="h2" sx={{ m: '0 0 4px', fontSize: TAMANO.destacado }}>⚡ Minicut</Box>
        <Nota>{MINI.semanas} semanas con comidas fijas, hasta el <b>{fechaCorta(ultimo)}</b>. Con tu peso de <b>{f1(peso)} kg</b>, lo normal es bajar {f1(peso * 0.007)}-{f1(peso * 0.01)} kg por semana.</Nota>
        <Tabla resultados={p.resultados} />
        <Cifras datos={[{ titulo: 'Semana hoy', valor: miles(antes) + ' kcal', nota: 'promedio por día' }, { titulo: 'En el minicut', valor: miles(despues) + ' kcal', nota: 'promedio por día' }]} />
        {confirmar ? (
          <Box data-t="mini-confirmar" sx={{ display: 'grid', gap: '8px', p: '10px', mt: '8px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2 }}>
            <Nota sx={{ m: 0 }}>Las comidas de <b>todos estos planes</b> se cambian por las del minicut, desde hoy. Las tuyas quedan guardadas y vuelven al terminar.</Nota>
            <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button size="large" data-t="mini-si" onClick={empezar}>⚡ Sí, empezar hoy</Button>
              <Button color="secondary" onClick={() => ponerConfirmar(false)}>Cancelar</Button>
            </Box>
          </Box>
        ) : <Button size="large" data-t="mini-empezar" sx={{ mt: '8px' }} onClick={() => ponerConfirmar(true)}>⚡ Empezar el minicut</Button>}
      </Card>
      <TarjetaPlegable vista={VISTA} clave="⚡ Las comidas" titulo="🍽 Las comidas" cerradaAlInicio><ComidasMini planes={Object.entries(planes)} alimentos={p.alimentos} /></TarjetaPlegable>
      <EntrenoMini desde={hoy} planes={planes} alimentos={p.alimentos} />
      <AntesMini />
    </>
  );
}

export function Corte({ e }: { e: Fin }) {
  const [cual, ponerCual] = useState<'mini' | 'agresivo'>('mini');
  if (e.dieta.corte) return <><CorteAgresivo e={e} /><Bienestar /></>;
  return (
    <>
      <Opciones opciones={[['mini', '⚡ Minicut · 3 sem'], ['agresivo', '🔥 Agresivo · 6 sem']]} activa={cual} alElegir={ponerCual} nombre="Tipo de corte" sx={{ mb: '12px' }} />
      {cual === 'mini' ? <MiniNuevo dt={e.dieta} peso={pesoActual() as number} hoy={iso()} /> : <CorteAgresivo e={e} />}
      <Bienestar />
    </>
  );
}

// El corte en marcha (los dos tipos) o, sin corte, el agresivo de 6 semanas para empezarlo
function CorteAgresivo({ e }: { e: Fin }) {
  const dt = e.dieta, hoy = iso(), peso = pesoActual() as number, [confirmar, ponerConfirmar] = useState(false);
  const lista = pesos(e.dias) as Fin[], ultimo = lista.length ? lista[lista.length - 1].peso : null;
  const st = estadoCorte(dt, hoy, ultimo) as Fin;

  if (st) {
    const k = dt.corte, mini = st.mini, nombre = mini ? 'minicut' : 'corte', ultimoDia = mini ? sumarDias(k.fin, -1) : k.fin;
    // En el minicut, los primeros 14 días no se juzga el ritmo: buena parte de lo que baja es agua
    const r = mini && st.dia <= 14 ? { texto: '💧 Hasta el día 15 no se juzga el ritmo: parte de lo que bajas es agua. Pésate a diario y cumple el plan.', rojo: false } : ritmoTexto(ritmoReal(lista, hoy), peso);
    const actuales = Object.keys(mini ? k.antes.planes : CORTE.kcalKg).filter((t) => dt.planes[t]).map((t) => [t, { despues: totalPlan(dt.planes[t], dt.alimentos) }]);
    const terminar = () => {
      const x = terminarCorte(estado().dieta, peso, hoy) as Fin;
      guardar(); ponerConfirmar(false);
      toast((mini ? 'Minicut terminado: volvieron tus comidas de antes' : 'Corte terminado: tus planes volvieron a tus macros, con ' + f1(peso) + ' kg'));
      return x;
    };
    return (
      <>
        <Card component="section" data-t="corte-activo" sx={{ mb: '14px', borderColor: st.vencido ? tokens.rojo : 'primary.main' }}>
          <Box component="h2" sx={{ m: '0 0 6px', fontSize: TAMANO.destacado }}>{mini ? '⚡ Minicut' : '🔥 Corte agresivo'} · semana {st.semana} de {st.semanas}</Box>
          <Avance parte={st.parte} rojo={st.vencido} />
          <Cifras datos={[
            { titulo: 'Empezaste', valor: f1(k.peso) + ' kg', nota: fechaCorta(k.inicio) },
            { titulo: 'Bajado', valor: st.bajado == null ? '—' : f1(st.bajado) + ' kg', nota: ultimo ? 'hoy ' + f1(ultimo) + ' kg' : 'anota tu peso' },
            { titulo: st.vencido ? 'Terminó' : 'Faltan', valor: st.vencido ? fechaCorta(ultimoDia) : st.faltan + (st.faltan === 1 ? ' día' : ' días'), nota: (mini ? 'último día: ' : 'hasta el ') + fechaCorta(ultimoDia) },
          ]} />
          {st.vencido && mini ? <Rojo>Ya cumpliste las {st.semanas} semanas: termínalo hoy. Sigue 2 semanas en mantenimiento, cerca de <b>{miles(mantenimiento(peso))} kcal</b> al día. Es normal que el peso suba 0,5-1 kg de agua.</Rojo> : st.vencido ? <Rojo>Ya van {CORTE.semanas} semanas. Más tiempo en corte agresivo baja la fuerza, el rendimiento en el fútbol y el músculo: termínalo, come 1-2 semanas en mantenimiento y, si quieres, empieza otro.</Rojo> : null}
          {r.rojo ? <Rojo>{r.texto}</Rojo> : <Nota>{r.texto}</Nota>}
          <Box sx={{ display: 'grid', gap: '8px', mt: '8px' }}>
            {confirmar ? (
              <Box sx={{ display: 'grid', gap: '8px', p: '10px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2 }}>
                <Nota sx={{ m: 0 }}>{mini ? 'Vuelven tus comidas de antes, con las mismas cantidades. Lo que hayas editado en los planes durante el minicut se pierde. Para ajustarlas a tu peso nuevo: 📋 Planes → Recalcular.' : <>Vuelven tus macros de antes del corte y los planes se recalculan con <b>{f1(peso)} kg</b>.</>}</Nota>
                <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Button data-t="corte-terminar-si" onClick={terminar}>Sí, terminar el {nombre}</Button>
                  <Button color="secondary" onClick={() => ponerConfirmar(false)}>Cancelar</Button>
                </Box>
              </Box>
            ) : <Button color={st.vencido ? 'primary' : 'secondary'} data-t="corte-terminar" onClick={() => ponerConfirmar(true)}>⏹ Terminar el {nombre}</Button>}
          </Box>
        </Card>
        <TarjetaPlegable vista={VISTA} clave="🔥 Tus planes en el corte" titulo={'📋 Tus planes en el ' + nombre}>
          <Tabla resultados={actuales} />
          <Nota>Promedio de una semana (2 de pierna, 2 de torso, 2 de fútbol, 1 de descanso): <b>{miles(promedioSemana(dt.planes, dt.alimentos))} kcal</b>. {mini ? 'La recarga come como un descanso.' : 'La recarga no cambia.'} Puedes editar las comidas en 📋 Planes.</Nota>
        </TarjetaPlegable>
        {mini ? <>
          <TarjetaPlegable vista={VISTA} clave="⚡ Las comidas" titulo="🍽 Las comidas" cerradaAlInicio><ComidasMini planes={actuales.map(([t]: Fin) => [t, dt.planes[t]])} alimentos={dt.alimentos} /></TarjetaPlegable>
          {st.vencido ? null : <EntrenoMini desde={hoy} planes={dt.planes} alimentos={dt.alimentos} />}
        </> : null}
      </>
    );
  }

  const p = planCorte(dt, peso) as Fin, antes = promedioSemana(dt.planes, dt.alimentos);
  const despuesPlanes = { ...dt.planes, ...Object.fromEntries(p.resultados.map(([t, r]: Fin) => [t, r.plan])) }, despues = promedioSemana(despuesPlanes, dt.alimentos);
  const empezar = () => {
    empezarCorte(estado().dieta, peso, hoy);
    guardar(); ponerConfirmar(false); window.scrollTo(0, 0);
    toast('🔥 Corte empezado: todos tus planes quedaron recalculados');
  };
  return (
    <>
      <Card component="section" data-t="corte" sx={{ mb: '14px' }}>
        <Box component="h2" sx={{ m: '0 0 4px', fontSize: TAMANO.destacado }}>🔥 Corte agresivo</Box>
        <Nota>{CORTE.semanas} semanas comiendo ~25 % menos que tu mantenimiento: unos {f1(peso * 0.0075)}-{f1(peso * 0.01)} kg por semana. Con tu peso de <b>{f1(peso)} kg</b>:</Nota>
        <Box component="ul" sx={{ m: '0 0 8px', pl: '20px', display: 'grid', gap: '4px', fontSize: TAMANO.media }}>
          <li><b>Proteína ~{r0(p.objetivos.descanso.p)} g</b> todos los días ({f1(p.objetivos.descanso.p / peso)} g/kg): es lo que protege el músculo.</li>
          <li><b>Grasa ~{r0(p.objetivos.descanso.g)} g</b> (mínimo para las hormonas). La de los huevos y la carne a veces no deja bajar más: entonces se quita de los carbos.</li>
          <li><b>Carbos</b>: lo que sobra de las calorías de cada día. El fútbol come más y la recarga no se toca.</li>
        </Box>
        <Tabla resultados={p.resultados} />
        <Cifras datos={[{ titulo: 'Semana hoy', valor: miles(antes) + ' kcal', nota: 'promedio por día' }, { titulo: 'En el corte', valor: miles(despues) + ' kcal', nota: (antes ? '−' + miles(antes - despues) : '') + ' al día' }]} />
        {antes - despues < 150 ? <Nota sx={{ color: tokens.rojoSuave }}>Tus planes ya están cerca de un corte. Si tu peso no baja, lo más probable es que no estés cumpliendo el plan, no que el plan se quede corto.</Nota> : null}
        {confirmar ? (
          <Box data-t="corte-confirmar" sx={{ display: 'grid', gap: '8px', p: '10px', mt: '8px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2 }}>
            <Nota sx={{ m: 0 }}>Se recalculan <b>todos tus planes</b> ({p.resultados.map(([t]: Fin) => TIPOS[t]).join(', ')}) y lo que suma cada día en 🍽 Hoy. Tus macros de ahora quedan guardados: al terminar el corte vuelven.</Nota>
            <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button size="large" data-t="corte-si" onClick={empezar}>🔥 Sí, empezar el corte</Button>
              <Button color="secondary" onClick={() => ponerConfirmar(false)}>Cancelar</Button>
            </Box>
          </Box>
        ) : <Button size="large" data-t="corte-empezar" sx={{ mt: '8px' }} onClick={() => ponerConfirmar(true)}>🔥 Empezar el corte agresivo</Button>}
      </Card>
      <TarjetaPlegable vista={VISTA} clave="🔥 Antes de empezar" titulo="⚠️ Antes de empezar">
        <Box component="ul" sx={{ m: 0, pl: '20px', display: 'grid', gap: '6px', fontSize: TAMANO.media }}>
          <li>Máximo {CORTE.semanas} semanas seguidas; después, 1-2 semanas en mantenimiento.</li>
          <li>Pésate todos los días en ayunas: la app mira el promedio y te avisa si bajas más del 1 % por semana (se va músculo) o si no bajas.</li>
          <li>Mantén las cargas del gym: si la fuerza cae más del 3 % en el mes, sube 100-200 kcal de carbos antes de entrenar.</li>
          <li>Duerme 7 horas o más: con menos sueño da más hambre y se pierde más músculo.</li>
          <li>No es para ti si tienes o tuviste un trastorno de la alimentación, diabetes con medicamento o estás en recuperación de una lesión: consúltalo antes.</li>
        </Box>
      </TarjetaPlegable>
    </>
  );
}
