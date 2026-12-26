// 🏋️ Gym → 📆 12 semanas y 🏠 En casa. React pinta; empezar, revisar, reiniciar y anotar son las acciones de
// src/vistas/plan12.js (p12-…, casa-…). Empezar y guardar la revisión leen sus campos de la pantalla (name=…): por eso esos
// botones llevan data-accion y los despacha main.js con el botón de verdad.
import { useEffect, useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase } from '@mui/material';
import { e, hayFutbol, semanaActual } from '../../estado.js';
import { iso, fechaCorta, sumarDias, diasEntre, lunesDe } from '../../fechas.js';
import { plan12 as datosPlan, FASES, FIJO, SEMANAS_PLAN, semanaPlan, faseDe, proximoLunes, REVISIONES, PRUEBAS, tocaRevision, pruebaDeSemana, avancePruebas, ultimaCintura,
  CASA, tipoCasaDe, sesionCasa, casaHecha, ultimoCasa, tocaSubir, nivelDe } from '../../plan12.js';
import { verCasa, enfocarSiguienteCasa } from '../../vistas/plan12.js';
import { comoVas, avance, detalleSemana, siguienteFase } from '../../plan12-resumen.js';
import { faseDe as faseComida } from '../../analisis.js';
import { Sparkline } from '../ui/Graficos';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Campo, CampoLista } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { Nota } from '../ui/Textos';
import { Avance } from '../ui/Varios';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
// La tarjeta se abre y se cierra tocando el título, con la misma clave de antes (el título sin números)
const Tarjeta = ({ titulo, lado, children }: { titulo: string; lado?: ReactNode; children: ReactNode }) => (
  <TarjetaPlegable vista="gym" clave={titulo} titulo={titulo} lado={lado}><Box sx={{ display: 'grid', gap: '10px', '& p': { m: 0 } }}>{children}</Box></TarjetaPlegable>
);
const DOS = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' };
const Suave = ({ accion, children }: { accion: string; children: ReactNode }) => (
  <Button variant="text" data-accion={accion} sx={{ minHeight: 44, p: '8px 6px', color: 'text.secondary', fontWeight: 400, fontSize: TAMANO.nota, '&:hover': { bgcolor: tokens.surface2, color: 'text.primary' } }}>{children}</Button>
);

// ---------- 📆 12 semanas ----------
function empezar() {
  const p = datosPlan() as Fin, lunes = proximoLunes();
  return (
    <Box data-plan12=""><Tarjeta titulo="📆 Plan de 12 semanas">
      <p>Bajar grasa y ganar músculo a la vez, con tu rutina del gym o con la versión en casa. No cambia tu rutina ni tu dieta: les pone fases, revisiones y una meta de peso realista.</p>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '8px' }}>
        {(FASES as Fin[]).map((f) => <Box component="li" key={f.id} sx={{ display: 'grid', gap: '2px', p: '8px 12px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2 }}><b>Semana {f.desde}{f.hasta > f.desde ? '-' + f.hasta : ''} · {f.nombre}</b><span>{f.gym}</span></Box>)}
      </Box>
      <Box sx={DOS}>
        <Campo etiqueta="Edad" type="number" inputMode="numeric" min={14} max={90} name="edad" defaultValue={p.edad} />
        <CampoLista etiqueta="Sexo" name="sexo" defaultValue={p.sexo !== 'M' ? 'H' : 'M'} opciones={[['H', 'Hombre'], ['M', 'Mujer']]} />
      </Box>
      <Campo etiqueta="Empieza el" type="date" name="inicio" defaultValue={lunes} />
      <Nota sx={{ m: 0 }}>Mejor un lunes. Ese día pésate y haz la prueba de la semana 1: es tu punto de partida.</Nota>
      <Button fullWidth data-accion="p12-empezar">Empezar el plan</Button>
    </Tarjeta></Box>
  );
}

// ⚙️ Cuándo empieza el plan y tus datos: otra fecha, el lunes que viene, con la semana del gym o "voy en la semana N"
function Ajustes({ p, s }: { p: Fin; s: number | null }) {
  const lunes = proximoLunes() as string, gym = lunesDe(semanaActual()) as string;
  const chico = { minHeight: 44 };
  return (
    <Desplegable titulo="⚙️ Cuándo empieza y tus datos">
      <Box data-t="p12-ajustes" sx={{ display: 'grid', gap: '10px' }}>
        <Nota sx={{ m: 0 }}>Muévelo cuando quieras: no se borran tus revisiones ni lo anotado en casa. Empieza el <b>{fechaCorta(p.inicio)}</b>{s != null ? <> · hoy vas en la semana <b>{Math.min(s, SEMANAS_PLAN)}</b>{s > SEMANAS_PLAN ? ' (terminado)' : ''}</> : null}.</Nota>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Button color="secondary" data-accion="p12-inicio" data-cual="lunes" sx={chico}>Empezar el lunes que viene ({fechaCorta(lunes)})</Button>
          {gym !== p.inicio ? <Button color="secondary" data-accion="p12-inicio" data-cual="gym" sx={chico}>Con la semana {semanaActual()} del gym ({fechaCorta(gym)})</Button> : null}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'end' }}>
          <CampoLista etiqueta="Voy en la semana" name="vaEn" defaultValue={String(Math.max(1, Math.min(SEMANAS_PLAN, s || 1)))} opciones={Array.from({ length: SEMANAS_PLAN }, (_, i) => [String(i + 1), 'Semana ' + (i + 1) + ' · ' + (faseDe(i + 1) as Fin).nombre] as [string, string])} />
          <Button color="secondary" data-accion="p12-inicio" data-cual="semana" sx={chico}>Poner</Button>
        </Box>
        <Box sx={DOS}>
          <Campo etiqueta="Empieza el" type="date" name="inicio" defaultValue={p.inicio} />
          <Campo etiqueta="Peso al empezar (kg)" type="number" inputMode="decimal" step="0.1" name="pesoInicio" defaultValue={p.pesoInicio ?? ''} />
          <Campo etiqueta="Edad" type="number" inputMode="numeric" min={14} max={90} name="edad" defaultValue={p.edad} />
          <CampoLista etiqueta="Sexo" name="sexo" defaultValue={p.sexo !== 'M' ? 'H' : 'M'} opciones={[['H', 'Hombre'], ['M', 'Mujer']]} />
        </Box>
        <Button data-accion="p12-inicio" data-cual="datos" sx={chico}>Guardar fecha y datos</Button>
      </Box>
    </Desplegable>
  );
}

function formularioPrueba(semana: number) {
  const cintura = ultimaCintura();
  return (
    <Box data-prueba-plan="" sx={{ display: 'grid', gap: '8px' }}>
      <Desplegable titulo={'📝 Revisión de la semana ' + semana} abiertoAlInicio>
        <Box sx={{ display: 'grid', gap: '8px' }}>
          <Nota sx={{ m: 0 }}>Descansado y antes de entrenar. Cada prueba, hasta que la técnica se rompa. Tómate también una foto de frente y de lado con la misma luz.</Nota>
          <Box sx={DOS}>
            {(PRUEBAS as [string, string, string][]).map(([k, nombre, unidad]) => (
              <Campo key={k} etiqueta={nombre + ' (' + unidad + ')'} type="number" inputMode="decimal" min={0} step={unidad === 'cm' ? '0.5' : '1'} name={k} defaultValue={k === 'cintura' && cintura ? cintura : undefined} />
            ))}
          </Box>
          <Button fullWidth data-accion="p12-prueba" data-semana={semana}>Guardar revisión</Button>
        </Box>
      </Desplegable>
    </Box>
  );
}

function resumenPruebas() {
  const p = datosPlan() as Fin, l = [...(p.pruebas || [])].sort((a: Fin, b: Fin) => a.semana - b.semana);
  if (!l.length) return null;
  const av = avancePruebas(p) as Fin[], celda = { p: '6px 8px', borderBottom: '1px solid', borderColor: 'divider', textAlign: 'left', whiteSpace: 'nowrap' };
  return (
    <>
      <Box component="h3" sx={{ m: 0, fontSize: TAMANO.titulo }}>Revisiones</Box>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', fontSize: TAMANO.nota, '& td': { fontVariantNumeric: 'tabular-nums' } }}>
          <thead><tr><Box component="th" sx={celda}>Prueba</Box>{l.map((x: Fin) => <Box component="th" key={x.semana} sx={celda}>S{x.semana}</Box>)}</tr></thead>
          <tbody>
            {(PRUEBAS as [string, string, string][]).map(([k, nombre, unidad]) => (
              <tr key={k}><Box component="th" sx={celda}>{nombre}</Box>{l.map((x: Fin) => <Box component="td" key={x.semana} sx={celda}>{x[k] > 0 ? f1(x[k]) + (unidad === 'reps' ? '' : ' ' + unidad) : '—'}</Box>)}</tr>
            ))}
          </tbody>
        </Box>
      </Box>
      {av.length > 0 && <Nota sx={{ m: 0 }}>Desde la primera: {av.map((x) => x.nombre.toLowerCase() + ' ' + (x.dif > 0 ? '+' : '') + f1(x.dif) + (x.unidad === 'reps' ? '' : ' ' + x.unidad)).join(' · ')}.</Nota>}
    </>
  );
}


// ---------- 📆 Las 12 semanas: tocar una para ver qué toca (o qué hiciste), cómo vas, avance y por qué de la fase ----------
const COLOR: Record<string, string> = { bien: 'success.main', ojo: 'warning.main', 'sin-dato': 'text.secondary' };
const Caja = ({ children }: { children: ReactNode }) => <Box sx={{ display: 'grid', gap: '8px', p: '10px 12px', borderRadius: ESQUINA.boton, bgcolor: tokens.surface2 }}>{children}</Box>;
const Cifra = ({ t, v }: { t: string; v: ReactNode }) => (
  <Box sx={{ display: 'grid', gap: '2px', p: '6px 8px', borderRadius: ESQUINA.campo, border: '1px solid', borderColor: 'divider', minWidth: 0 }}>
    <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.mini }}>{t}</Box><Box component="b" sx={{ fontSize: TAMANO.media, fontVariantNumeric: 'tabular-nums' }}>{v}</Box>
  </Box>
);
const CIFRAS = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: '6px' };

function QueToca({ f }: { f: Fin }) {
  return (
    <Caja>
      <p><b>🏋️ Gym:</b> {f.gym} <Box component="small" sx={{ color: 'text.secondary' }}>(RIR {f.rir})</Box></p>
      <p><b>🏠 En casa:</b> {f.casa}</p>
      <p><b>🥗 Comida:</b> {f.dieta}</p>
    </Caja>
  );
}

function PorQue({ f }: { f: Fin }) {
  const sig = siguienteFase(f) as Fin;
  return (
    <Desplegable titulo={'❓ Por qué la fase ' + f.nombre}>
      <Box data-t="p12-porque" sx={{ display: 'grid', gap: '8px', '& p': { m: 0 } }}>
        <p><b>Qué busca:</b> {f.busca}</p>
        <p><b>Si va bien:</b> {f.vaBien}</p>
        <Box><b>Errores típicos:</b><Box component="ul" sx={{ m: '4px 0 0', pl: '20px', display: 'grid', gap: '2px' }}>{(f.errores as string[]).map((t) => <li key={t}>{t}</li>)}</Box></Box>
        <p><b>Después:</b> {sig ? <>semana {sig.desde} · {sig.nombre} (RIR {sig.rir}). {sig.busca}</> : 'terminas las 12 semanas: la última revisión decide si repites con más carga o pasas a mantener.'}</p>
      </Box>
    </Desplegable>
  );
}

function ComoVas({ p, hoy }: { p: Fin; hoy: string }) {
  const est = e() as Fin, r = comoVas(est, p, hoy, { gkg: (faseComida(hoy, est) as Fin).gkg }) as Fin;
  if (!r) return null;
  const rir = r.rir.promedio == null ? '—' : f1(r.rir.promedio);
  return (
    <Box data-t="p12-comovas" sx={{ display: 'grid', gap: '8px' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'baseline' }}>
        <b>📍 Cómo vas esta semana</b>
        <Box component="span" sx={{ color: COLOR[r.estado], fontWeight: 700, fontSize: TAMANO.nota }}>{r.estado === 'bien' ? 'Vas bien' : r.estado === 'ojo' ? 'Hay algo que ajustar' : 'Sin datos aún'}</Box>
      </Box>
      <Box sx={CIFRAS}>
        <Cifra t="Series" v={r.series.hechas + ' / ' + r.series.meta} />
        <Cifra t="Días de gym" v={r.dias.hechos + ' / ' + r.dias.plan} />
        <Cifra t="En casa" v={r.casa + (r.casa === 1 ? ' día' : ' días')} />
        <Cifra t={'RIR (toca ' + r.fase.rir + ')'} v={rir} />
        <Cifra t="Proteína" v={r.gkg == null ? '—' : f1(r.gkg) + ' g/kg'} />
      </Box>
      {r.consejos.length ? <Box component="ul" sx={{ m: 0, pl: '20px', display: 'grid', gap: '4px', fontSize: TAMANO.nota }}>{(r.consejos as string[]).map((t) => <li key={t}>{t}</li>)}</Box> : null}
    </Box>
  );
}

function Semana({ p, n, hoy, volver }: { p: Fin; n: number; hoy: string; volver: (() => void) | null }) {
  const d = detalleSemana(e(), p, n, hoy) as Fin, f = d.fase;
  return (
    <Box data-t="p12-semana" sx={{ display: 'grid', gap: '8px' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <b>Semana {n} · {f.nombre}</b>
        <Box component="small" sx={{ color: 'text.secondary' }}>{fechaCorta(d.desde)} – {fechaCorta(d.hasta)} · {d.cuando === 'pasada' ? 'ya pasó' : d.cuando === 'futura' ? 'viene' : 'esta semana'}</Box>
      </Box>
      {d.series ? (
        <Box sx={CIFRAS}>
          <Cifra t="Series" v={d.series.hechas + ' / ' + d.series.plan} />
          <Cifra t="Días de gym" v={d.dias} />
          <Cifra t="En casa" v={d.casa + (d.casa === 1 ? ' día' : ' días')} />
          <Cifra t={'RIR (tocaba ' + f.rir + ')'} v={d.rir == null ? '—' : f1(d.rir)} />
          <Cifra t="Peso promedio" v={d.peso == null ? '—' : f1(d.peso) + ' kg'} />
        </Box>
      ) : null}
      <QueToca f={f} />
      {d.revision ? <Nota sx={{ m: 0 }}>📝 Semana de revisión: {d.pruebaHecha ? 'ya la hiciste (mírala en Revisiones).' : d.cuando === 'futura' ? 'ese lunes pésate y haz las pruebas.' : 'te falta hacerla.'}</Nota> : null}
      {d.siguiente ? <Nota sx={{ m: 0 }}>Después de esta semana empieza <b>{d.siguiente.nombre}</b> (RIR {d.siguiente.rir}).</Nota> : null}
      {volver ? <Button color="secondary" onClick={volver} sx={{ justifySelf: 'start', minHeight: 44 }}>← Volver a esta semana</Button> : null}
    </Box>
  );
}

function Semanas({ p, s, fin, hoy }: { p: Fin; s: number; fin: boolean; hoy: string }) {
  const actual = Math.min(s, SEMANAS_PLAN), [ver, poner] = useState(actual), f = faseDe(actual) as Fin;
  return (
    <>
      <Box component="ol" aria-label="Semanas" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: '4px', '@media (max-width: 600px)': { gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' } }}>
        {Array.from({ length: SEMANAS_PLAN }, (_, i) => {
          const n = i + 1, fa = faseDe(n) as Fin, esta = n === s, elegida = n === ver;
          return (
            <Box component="li" key={n} sx={{ position: 'relative', display: 'grid' }}>
              <ButtonBase onClick={() => poner(n)} aria-pressed={elegida} aria-label={'Semana ' + n + ' · ' + fa.nombre + (esta ? ' (esta semana)' : '')} title={fa.nombre}
                sx={{ height: 40, borderRadius: ESQUINA.chico, fontSize: TAMANO.chica, fontWeight: 700, border: '1px solid', borderStyle: fa.id === 'descarga' ? 'dashed' : 'solid',
                  borderColor: elegida || esta ? 'primary.main' : 'divider', color: elegida || esta ? 'text.primary' : 'text.secondary',
                  bgcolor: elegida ? tokens.brand : n < s ? tokens.surface2 : 'transparent', ...(elegida ? { color: '#fff' } : null),
                  boxShadow: esta ? 'inset 0 0 0 1px ' + tokens.brand : 'none' }}>{n}</ButtonBase>
              {(REVISIONES as number[]).includes(n) ? <Box component="small" aria-hidden="true" sx={{ position: 'absolute', top: -8, right: -4, fontSize: 10, pointerEvents: 'none' }}>📝</Box> : null}
            </Box>
          );
        })}
      </Box>
      {ver !== actual || fin ? <Semana key={ver} p={p} n={ver} hoy={hoy} volver={ver !== actual ? () => poner(actual) : null} /> : (
        <>
          <ComoVas p={p} hoy={hoy} />
          <QueToca f={f} />
          <PorQue f={f} />
        </>
      )}
    </>
  );
}

function AvanceInicio({ p, hoy }: { p: Fin; hoy: string }) {
  const a = avance(e(), p, hoy) as Fin;
  if (!a) return null;
  const { peso, cintura, fuerza } = a, signo = (n: number) => (n > 0 ? '+' : '') + f1(n);
  const resumen = [peso ? signo(peso.dif) + ' kg' : null, cintura ? signo(cintura.dif) + ' cm' : null, fuerza.length ? a.suben + '/' + fuerza.length + ' más fuertes' : null].filter(Boolean).join(' · ');
  const ESTADO: Record<string, [string, string]> = { bien: ['success.main', 'Vas al ritmo sano (0,4-0,75 kg por semana).'], lento: ['warning.main', 'Vas más lento de lo esperado: revisa Dieta → Peso.'],
    rapido: ['warning.main', 'Vas más rápido de lo sano: puedes estar perdiendo músculo; come un poco más.'], pronto: ['text.secondary', 'Desde la semana 3 te digo si vas al ritmo.'] };
  return (
    <Desplegable titulo={<>📈 Avance desde el inicio{resumen ? <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}> · {resumen}</Box> : null}</>}>
      <Box data-t="p12-avance" sx={{ display: 'grid', gap: '12px', '& p': { m: 0 } }}>
        {peso ? (
          <Box sx={{ display: 'grid', gap: '4px' }}>
            <p><b>⚖️ Peso:</b> {f1(peso.inicio)} → {f1(peso.ahora)} kg (<b>{signo(peso.dif)} kg</b>){peso.esperado ? <Box component="span" sx={{ color: 'text.secondary' }}> · esperado {f1(peso.esperado.min)}-{f1(peso.esperado.max)} kg</Box> : null}</p>
            <Box component="small" sx={{ color: ESTADO[peso.estado][0] }}>{ESTADO[peso.estado][1]}</Box>
            <Sparkline puntos={peso.serie} texto={'Peso promedio por semana del plan: ' + peso.serie.map((x: number | null) => (x == null ? '—' : f1(x))).join(', ')} />
          </Box>
        ) : <Nota sx={{ m: 0 }}>Pésate al menos 4 mañanas por semana (Dieta → Peso) para ver tu avance.</Nota>}
        <p><b>📏 Cintura:</b> {cintura ? <>{f1(cintura.inicio)} → {f1(cintura.ahora)} cm (<b>{signo(cintura.dif)} cm</b>)</> : <Box component="span" sx={{ color: 'text.secondary' }}>mídela en la revisión o en Dieta → Peso para compararla.</Box>}</p>
        <Box sx={{ display: 'grid', gap: '4px' }}>
          <b>🏋️ Fuerza (1RM estimado)</b>
          {fuerza.length ? (
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '4px', fontSize: TAMANO.nota }}>
              {(fuerza as Fin[]).slice(0, 6).map((x) => (
                <Box component="li" key={x.nombre} sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{x.nombre}</Box>
                  <Box component="span" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: x.pct > 0.005 ? 'success.main' : x.pct < -0.005 ? 'warning.main' : 'text.secondary' }}>{f1(x.antes)} → {f1(x.ahora)} kg · {signo(x.pct * 100)} %</Box>
                </Box>
              ))}
            </Box>
          ) : <Box component="small" sx={{ color: 'text.secondary' }}>Cuando anotes el mismo ejercicio 2 semanas del plan, aquí ves cuánto subió.</Box>}
          {fuerza.length > 6 ? <Box component="small" sx={{ color: 'text.secondary' }}>Y {fuerza.length - 6} ejercicios más. Suben {a.suben} de {fuerza.length}.</Box> : null}
        </Box>
      </Box>
    </Desplegable>
  );
}

// estado: se pide para que la pantalla se repinte con cada cambio (los datos se leen de plan12.js)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function plan12(_estado: Fin, hoy = iso()) {
  const p = datosPlan() as Fin;
  if (!p.inicio) return empezar();
  const s = semanaPlan(p, hoy) as number | null;
  // Al lado del título, cuánto falta: se ve aunque la tarjeta esté plegada
  const faltan = s == null ? diasEntre(hoy, p.inicio) as number : 0;
  if (s == null) return (
    <Tarjeta titulo="📆 Plan de 12 semanas" lado={<Box component="small" sx={{ color: 'primary.main', fontWeight: 700, whiteSpace: 'nowrap' }}>{faltan <= 1 ? 'Empieza mañana' : 'Empieza en ' + faltan + ' días'}</Box>}>
      <p>Empieza el <b>{fechaCorta(p.inicio)}</b>. Ese día pésate y haz la revisión de la semana 1.</p>
      <Ajustes p={p} s={null} />
      <Suave accion="p12-reiniciar">Cambiar la fecha</Suave>
    </Tarjeta>
  );
  const fin = s > SEMANAS_PLAN, f = faseDe(Math.min(s, SEMANAS_PLAN)) as Fin, revision = !fin && tocaRevision(s) && !pruebaDeSemana(s), prox = (REVISIONES as number[]).find((n) => n >= s && !pruebaDeSemana(n));
  return (
    <Tarjeta titulo={'📆 ' + (fin ? 'Plan terminado' : 'Semana ' + s + ' de ' + SEMANAS_PLAN)} lado={f ? <b>{f.nombre}</b> : null}>
      <Box sx={{ '& [role=progressbar]': { m: 0 } }}><Avance parte={Math.min(1, s / SEMANAS_PLAN)} /></Box>
      <Semanas p={p} s={s} fin={fin} hoy={hoy} />
      {fin
        ? <><p>Terminaste las 12 semanas. Haz la última revisión si te falta y compárala con la primera: eso decide si repites con más carga o pasas a mantener.</p>{!pruebaDeSemana(12) ? formularioPrueba(12) : null}</>
        : revision ? formularioPrueba(s) : prox ? <Nota sx={{ m: 0 }}>Próxima revisión: semana {prox} ({fechaCorta(sumarDias(p.inicio, (prox - 1) * 7))}).</Nota> : null}
      <AvanceInicio p={p} hoy={hoy} />
      {resumenPruebas()}
      <Desplegable titulo="Lo que no cambia en las 12 semanas">
        <Box component="ul" sx={{ m: '0 0 8px', pl: '20px', display: 'grid', gap: '4px' }}>{(FIJO as string[]).map((t) => <li key={t}>{t}</li>)}</Box>
        <Nota>RIR = repeticiones que te guardas en la última serie. RIR 2: paras cuando todavía te salen 2 limpias.</Nota>
      </Desplegable>
      <Ajustes p={p} s={s} />
      <Nota sx={{ m: 0 }}>Empezó el {fechaCorta(p.inicio)}{p.pesoInicio ? ' con ' + f1(p.pesoInicio) + ' kg' : ''}. <Suave accion="p12-reiniciar">Reiniciar el plan</Suave></Nota>
    </Tarjeta>
  );
}

// ---------- 🏠 En casa ----------
// Después de anotar, el cursor queda en el siguiente ejercicio (lo pide plan12.js)
function Enfocar() { useEffect(() => { enfocarSiguienteCasa(); }); return null; }

function ejerciciosCasa(fecha: string, tipo: string) {
  const ses = sesionCasa(fecha) as Fin, dia = (CASA as Fin)[tipo], toca = ((dia.ejercicios as Fin[]).find((x) => !ses[x.id]) || {}).id, { manualCasa } = verCasa() as Fin;
  return (
    <>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '6px' }}>
        {(dia.ejercicios as Fin[]).map((x) => {
          const n = nivelDe(x) as number, ult = ultimoCasa(x.id, fecha) as Fin, reps = ses[x.id] || '', sube = tocaSubir(x, reps) || (!reps && ult && tocaSubir(x, ult.reps));
          const abierto = x.id in manualCasa ? manualCasa[x.id] : x.id === toca, subeYa = sube && n < x.escalera.length - 1;
          const fila = (
            <ButtonBase data-accion="casa-abrir" data-id={x.id} aria-expanded={abierto}
              sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto 14px', alignItems: 'center', gap: '10px', width: '100%', minHeight: abierto ? 40 : 52, p: abierto ? 0 : '6px 10px', borderRadius: ESQUINA.campo, color: 'text.primary', font: 'inherit', textAlign: 'left',
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
              <Box component="span" sx={{ display: 'grid', gap: '2px', minWidth: 0 }}><b>{x.nombre}</b><Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>{(n + 1) + '. ' + x.escalera[n]}{reps ? '' : ult ? ' · la vez pasada ' + ult.reps : ''}</Box></Box>
              <Box component="span" sx={{ fontSize: TAMANO.nota, fontWeight: 700, whiteSpace: 'nowrap', color: reps ? 'primary.main' : 'text.secondary' }}>{reps ? '✓ ' + reps : x.series + ' × ' + x.reps}</Box>
              <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary' }}>{abierto ? '▾' : '▸'}</Box>
            </ButtonBase>
          );
          const borde = !abierto ? (reps ? tokens.brand : subeYa ? tokens.azul : tokens.line) : x.id === toca ? tokens.amarillo : tokens.line;
          return (
            <Box component="li" key={x.id} data-ancla={'casa-' + x.id}
              sx={{ display: 'grid', gap: '6px', p: abierto ? '10px 12px' : 0, borderRadius: ESQUINA.boton, bgcolor: tokens.surface2, borderLeft: '4px solid', borderLeftColor: borde, boxShadow: abierto && x.id === toca ? '0 0 0 1px ' + tokens.brand : 'none' }}>
              {fila}
              {abierto && <>
                <CampoLista etiqueta="Variante" data-cambio="casa-nivel" data-id={x.id} defaultValue={String(n)} opciones={(x.escalera as string[]).map((v, i) => [String(i), (i + 1) + '. ' + v])} />
                {x.nota ? <Nota sx={{ m: 0 }}>{x.nota}</Nota> : null}
                <Campo etiqueta="Reps de cada serie" data-solo="reps" enterKeyHint="done" data-cambio="casa-reps" data-id={x.id} defaultValue={reps} placeholder={ult ? ult.reps : 'Ej.: 10 9 8'} />
                {ult ? <Nota sx={{ m: 0 }}>La vez pasada ({fechaCorta(ult.fecha)}): {ult.reps}</Nota> : null}
                {subeYa ? <Box component="p" sx={{ color: 'warning.main', m: 0 }}>⬆️ Llegaste al tope en todas las series: la próxima, «{x.escalera[n + 1]}».</Box> : null}
              </>}
            </Box>
          );
        })}
      </Box>
      {casaHecha(fecha)
        ? <Box component="p" sx={{ fontSize: TAMANO.cifra, fontWeight: 700, m: 0 }}>✅ Sesión en casa anotada: cuenta como día de gym.</Box>
        : <Nota sx={{ m: 0 }}>Anota las reps al terminar cada ejercicio. Con una sola anotada, el día cuenta como entrenado.</Nota>}
      <Enfocar />
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function casa(_estado: Fin, fecha = iso()) {
  const { tipoVista } = verCasa() as Fin, deHoy = tipoCasaDe(fecha) as string | null, tipo: string = tipoVista || (sesionCasa(fecha) as Fin).tipo || deHoy || 'torso';
  const f = faseDe(Math.min((semanaPlan() as number) || 1, SEMANAS_PLAN)) as Fin, futbol = hayFutbol(fecha) ? 'Hoy' : hayFutbol(sumarDias(fecha, 1)) ? 'Mañana' : '';
  return (
    <Tarjeta titulo="🏠 Entreno en casa">
      <Nota sx={{ m: 0 }}>Solo barra, paralelas y piso. Mismo día que el gym, con peso corporal. {deHoy ? <>Hoy en el gym tocaba <b>{(CASA as Fin)[deHoy].nombre.toLowerCase()}</b>.</> : 'Hoy no toca gym: si entrenas, que sea torso o pierna suave.'}</Nota>
      <Box role="group" aria-label="Día en casa" sx={{ display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none', pb: '2px' }}>
        {Object.entries(CASA as Fin).map(([k, x]: [string, Fin]) => {
          const si = k === tipo;
          return <Button key={k} data-accion="casa-tipo" data-t={k} aria-pressed={si} color={si ? 'primary' : 'secondary'} sx={{ flex: 'none', borderRadius: 999, minHeight: 40, p: '6px 14px', fontSize: TAMANO.nota }}>{x.nombre.split(' (')[0]}</Button>;
        })}
      </Box>
      {f ? <Nota sx={{ m: 0 }}><b>{f.nombre} (RIR {f.rir}):</b> {f.casa}</Nota> : null}
      {futbol && tipo === 'pierna' ? <Box component="p" sx={{ color: 'warning.main', m: 0 }}>⚽ {futbol} juegas fútbol: 3 series en vez de 4 y deja 2-3 reps en reserva. Las piernas tienen que llegar frescas a la cancha.</Box> : null}
      {ejerciciosCasa(fecha, tipo)}
    </Tarjeta>
  );
}
