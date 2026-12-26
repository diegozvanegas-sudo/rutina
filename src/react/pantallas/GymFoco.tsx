// 🎯 Gym → modo «Entrenando»: mientras el entreno de hoy corre, solo el ejercicio en el que vas (las reglas en src/gym-foco.js).
// Arriba el contador y «Ver todo»; en medio el descanso en grande y la tarjeta de siempre (la de GymDia.tsx, con el botón
// de la serie grande); abajo «Sigue: …» y ‹ ›, que también se cambian deslizando la tarjeta. Al terminar todo, 🏁 Listo.
// Las tarjetas llegan de GymDia.tsx como «piezas» (así no se importan en círculo).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, Card, Chip } from '@mui/material';
import { e } from '../../estado.js';
import { modoGym } from '../../gym-modo.js';
import { esCuentaCliente, miRol, correoSesion } from '../../permisos.js';
import { reloj } from '../../fechas.js';
import { restante } from '../../temporizador.js';
import { ultimoRegistro, repsDe, rirDeSerie } from '../../gym.js';
import { sinDescargas } from '../../descarga.js';
import { piezasGym } from '../../vistas/gym.js';
import { pasoEnFoco, moverPaso, siguientePaso, posicion } from '../../gym-foco.js';
import { mantenerPrendida } from '../../pantalla-prendida.js';
import { usarEstado } from '../usarEstado';
import { accion } from '../acciones';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Avance } from '../ui/Varios';
import { Desplegable } from '../ui/Desplegable';
import { ComoTeFue, HoyVsUltima } from './GymExtras';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const G = piezasGym as Fin;
export type PiezasFoco = {
  tarjeta: (g: Fin[], sem: number) => ReactNode; // un ejercicio o una biserie, siempre abierto
  contador: ReactNode; // ⏱ el contador del entreno (con ⏹ Terminar)
  informe: ReactNode; // 🏁 el informe de la sesión
  core: ReactNode; cardio: ReactNode; analisis: ReactNode; copiar: ReactNode;
  hechas: number; plan: number;
};

const GRANDE = { minHeight: 48, fontSize: TAMANO.base, fontWeight: 700 };
const falta = (sem: number) => (ej: Fin) => !!G.avanceEj(ej, sem).fila;

// Lo que toca en la próxima serie del ejercicio: «Serie 2 de 3 · 60 kg × 8-12»
function proximaSerie(ej: Fin, sem: number) {
  const a = G.avanceEj(ej, sem), f = a.fila;
  if (!f) return null;
  const todo = e() as Fin, ult = ultimoRegistro(sinDescargas(todo.semanas, todo), f, sem, G.filtroEn(ej, sem, ''), todo.rutina);
  const meta = G.metaDe(f, ult, sem) as Fin, sug = G.sugerir(f, ult) as Fin;
  return 'Serie ' + (a.hechas + 1) + ' de ' + a.plan + ' · ' + (meta ? meta.texto : sug ? sug.texto + ' × ' + f.esquema : f.esquema);
}

// ⏳ El descanso dentro del foco: cuenta atrás grande, −15 / +15 y la serie que viene (el flotante sale al bajar y dejar de verlo)
function DescansoGrande({ ej, sem }: { ej: Fin; sem: number }) {
  const a = (usarEstado() as Fin).activo, [, latir] = useState(0);
  useEffect(() => {
    if (!a) return undefined;
    const t = setInterval(() => latir((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [a]);
  // Mientras este descanso se ve, el flotante de abajo (el mismo reloj) se esconde: tapaba la tarjeta del ejercicio
  const caja = useRef<HTMLDivElement>(null), corre = !!a && a.tipo === 'descanso';
  useEffect(() => {
    if (!corre || !caja.current || typeof IntersectionObserver === 'undefined') return undefined;
    const raiz = document.documentElement, ojo = new IntersectionObserver(([x]) => raiz.classList.toggle('descanso-a-la-vista', x.isIntersecting), { threshold: 0.6 });
    ojo.observe(caja.current);
    return () => { ojo.disconnect(); raiz.classList.remove('descanso-a-la-vista'); };
  }, [corre]);
  if (!corre) return null;
  const queda = Math.max(0, restante() as number), avance = Math.max(0, Math.min(1, 1 - queda / a.total)), ahora = ej ? proximaSerie(ej, sem) : null;
  return (
    <Card ref={caja} component="section" data-t="foco-descanso" role="timer" aria-label="Descanso" sx={{ mb: '12px', display: 'grid', gap: '8px', textAlign: 'center', borderColor: 'primary.main' }}>
      <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>😮‍💨 Descanso · {a.nombre}</Box>
      <Box component="b" sx={{ fontSize: 56, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: 'primary.main' }}>{reloj(queda)}</Box>
      <Avance parte={avance} />
      {ahora ? <Box sx={{ fontSize: TAMANO.media }}>Ahora: <b>{ahora}</b></Box> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
        <Button color="secondary" data-accion="t-sumar" data-seg="-15" sx={GRANDE}>−15 s</Button>
        <Button color="secondary" data-accion="t-sumar" data-seg="15" sx={GRANDE}>+15 s</Button>
        <Button color="secondary" data-accion="t-parar" sx={GRANDE}>Saltar</Button>
      </Box>
    </Card>
  );
}

// 🛡️ Lo que importa de ESTE ejercicio, en una línea (lo general del día queda en «Ver todo»)
function AvisoEjercicio({ g, sem }: { g: Fin[]; sem: number }) {
  if (modoGym((e() as Fin).config, miRol(), correoSesion()) === 'directo') return null;
  const sube = g.filter((ej) => { const r = G.resumenEj(ej, sem); return r.sube && !r.hechas; });
  if (!sube.length) return null;
  const suave = G.livianoHoy(sem);
  return (
    <Box data-t="foco-sube" sx={{ m: '0 0 10px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.subeFondo, borderLeft: '4px solid', borderLeftColor: tokens.azul, fontSize: TAMANO.nota }}>
      <Box component="b" sx={{ color: 'info.main' }}>⬆ Hoy toca subir{g.length > 1 ? ' en ' + sube.map((ej) => ej.nombre).join(' y ') : ''}</Box>
      {suave ? ' · pero hoy vas suave: repite el peso' : ': el peso de 🎯 Hoy ya viene subido'}
    </Box>
  );
}

// ✓ El ejercicio que acabas de terminar ya no se ve (pasó al siguiente): sus «Te quedaban» de la última serie, hasta marcarlo
function RirDelAnterior({ g, sem }: { g: Fin[]; sem: number }) {
  const { ultimoEj } = G.verDia(), d = (e() as Fin).rutina.find((x: Fin) => x.ejercicios.some((y: Fin) => y.id === ultimoEj));
  const ej = d && d.ejercicios.find((y: Fin) => y.id === ultimoEj);
  if (!ej || g.some((x) => x.id === ej.id) || G.avanceEj(ej, sem).fila) return null;
  const regs = ((e() as Fin).semanas[sem] || {}) as Fin, f = [...(ej.filas as Fin[])].reverse().find((x) => repsDe((regs[x.id] || {}).reps).length && x.unidad !== 's');
  // Pregunta por la última serie hecha (con RIR por serie, puede faltar aunque otra serie ya lo tenga)
  if (!f || rirDeSerie(regs[f.id] || {}, repsDe((regs[f.id] || {}).reps).length - 1) != null) return null;
  return (
    <Box role="group" data-t="foco-rir" aria-label={'¿Cuántas reps te quedaban en la última serie de ' + ej.nombre + '?'} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 8px', m: '0 0 10px', p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider', fontSize: TAMANO.nota }}>
      <span>✓ <b>{ej.nombre}</b> listo · ¿te quedaban?</span>
      <Box component="span" sx={{ display: 'flex', gap: '5px' }}>
        {[0, 1, 2, 3, 4].map((v) => <Chip key={v} clickable size="small" variant="outlined" label={v === 4 ? '4+' : v} onClick={() => accion('gym-rir', { fila: f.id, v })} sx={{ minWidth: 38, minHeight: 32 }} />)}
      </Box>
    </Box>
  );
}

function Entrenando({ d, sem, grupos, p }: { d: Fin; sem: number; grupos: Fin[][]; p: PiezasFoco }) {
  const { elegido } = G.verFoco(), { actualId } = G.verDia(), fuera = G.fueraHoy(d, sem) as Set<string>;
  const pendiente = (ej: Fin) => falta(sem)(ej) && !fuera.has(ej.id);
  const i = pasoEnFoco(grupos, { actualId, elegido, falta: pendiente });
  if (i < 0) return null;
  const g = grupos[i], pos = posicion(grupos, i, pendiente), j = siguientePaso(grupos, i, pendiente), sig = j == null ? null : grupos[j];
  const ir = (k: number) => accion('gym-foco-elegir', { ej: grupos[k][0].id });
  const nombre = (x: Fin[]) => x.map((ej) => ej.nombre).join(' + ');
  return (
    <>
      {/* ‹ › Fija arriba al bajar: pasar de ejercicio sin buscar los botones al final de la tarjeta */}
      <Box data-t="foco-barra" sx={{ position: 'sticky', top: { xs: 'calc(72px + env(safe-area-inset-top))', md: 8 }, zIndex: 3, display: 'grid', gridTemplateColumns: grupos.length > 1 ? '48px 1fr 48px' : '1fr', alignItems: 'center', gap: '6px',
        m: '0 -4px 6px', p: '4px', borderRadius: ESQUINA.boton, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', boxShadow: '0 4px 12px rgba(0,0,0,.18)' }}>
        {grupos.length > 1 ? <Button color="secondary" aria-label="Ir al ejercicio anterior" onClick={() => ir(moverPaso(grupos, i, -1))} sx={{ minWidth: 0, minHeight: 48, fontSize: TAMANO.icono, p: 0 }}>‹</Button> : null}
        <Box sx={{ textAlign: 'center', minWidth: 0, lineHeight: 1.25 }}>
          <Box component="b" data-t="foco-posicion" sx={{ display: 'block', fontSize: TAMANO.nota }}>Ejercicio {pos.n} de {pos.total}</Box>
          <Box component="span" sx={{ display: 'block', fontSize: TAMANO.chica, color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombre(g)}</Box>
        </Box>
        {grupos.length > 1 ? <Button color="secondary" aria-label="Ir al ejercicio siguiente" onClick={() => ir(moverPaso(grupos, i, 1))} sx={{ minWidth: 0, minHeight: 48, fontSize: TAMANO.icono, p: 0 }}>›</Button> : null}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', m: '0 0 6px', fontSize: TAMANO.nota }}>
        <Box component="span" sx={{ color: 'text.secondary' }}>{p.hechas} / {p.plan} series{grupos.length > 1 ? ' · desliza la tarjeta o usa ‹ ›' : ''}</Box>
        <Button color="secondary" size="small" onClick={() => accion('gym-foco-ver-todo')} sx={{ minHeight: 40 }}>☰ Ver todo</Button>
      </Box>
      <Avance parte={p.plan ? p.hechas / p.plan : 0} />
      {fuera.has(g[0].id) ? <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary', mb: '8px' }}>⏭ Este hoy no entraba en tu tiempo: hazlo solo si te sobra.</Box> : null}
      <RirDelAnterior g={g} sem={sem} />
      <DescansoGrande ej={g.find(pendiente) || g[0]} sem={sem} />
      <AvisoEjercicio g={g} sem={sem} />
      {/* ✋ Deslizar la tarjeta: a la izquierda el siguiente, a la derecha el anterior (main.js toca el botón de abajo) */}
      <Box data-t="foco-tarjeta" data-deslizar=".foco-anterior" data-deslizar-izq=".foco-siguiente"
        sx={{ '& [data-accion="serie"], & [data-accion="gym-ronda"]': { minHeight: 56, fontSize: TAMANO.titulo, fontWeight: 800 },
          // Mover y plegar no aplican aquí (el orden se cambia en «Ver todo»; la tarjeta siempre está abierta)
          '& header [aria-label^="Plegar "], & header [aria-label^="Subir "], & header [aria-label^="Bajar "]': { display: 'none' },
          '& [data-ancla^="serie-"]': { gridTemplateColumns: '1fr !important' }, '& [data-serie]': { minHeight: '52px !important', fontSize: TAMANO.destacado, textAlign: 'center' } }}>
        {p.tarjeta(g, sem)}
      </Box>
      {sig ? (
        <ButtonBase data-t="foco-sigue" onClick={() => ir(j as number)} sx={{ display: 'block', width: '100%', textAlign: 'left', font: 'inherit', color: 'text.primary', p: '10px 12px', mb: '10px', borderRadius: ESQUINA.campo, border: '1px dashed', borderColor: 'divider', fontSize: TAMANO.nota }}>
          <Box component="span" sx={{ color: 'text.secondary' }}>Sigue: </Box><b>{nombre(sig)}</b> <Box component="span" sx={{ color: 'text.secondary' }}>· {G.resumenEj(sig[0], sem).texto}</Box>
        </ButtonBase>
      ) : <Box sx={{ fontSize: TAMANO.nota, color: 'text.secondary', mb: '10px' }}>🏁 Es el último: al terminarlo, listo.</Box>}
      {/* 📋 Todos los ejercicios del día, una fila cada uno: ✓ listo, ▶ el de ahora, ⏭ no entraba en tu tiempo; tocar lleva a ese */}
      {grupos.length > 1 ? (
        <Box data-t="foco-lista" sx={{ mb: '10px', border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, overflow: 'hidden' }}>
          {grupos.map((x, k) => {
            const listo = !x.some(falta(sem)), ahora = k === i, av = x.reduce((s, ej) => { const a = G.avanceEj(ej, sem); return { h: s.h + a.hechas, p: s.p + a.plan }; }, { h: 0, p: 0 });
            const icono = ahora ? '▶' : listo ? '✓' : fuera.has(x[0].id) ? '⏭' : String(k + 1);
            return (
              <ButtonBase key={x[0].id} onClick={() => ir(k)} aria-current={ahora ? 'step' : undefined}
                sx={{ display: 'flex', width: '100%', gap: '10px', alignItems: 'center', textAlign: 'left', font: 'inherit', fontSize: TAMANO.nota, minHeight: 44, p: '6px 12px',
                  borderTop: k ? '1px solid' : 0, borderColor: 'divider', color: listo && !ahora ? 'text.secondary' : 'text.primary', bgcolor: ahora ? tokens.brandSoft : 'transparent' }}>
                <Box component="span" sx={{ width: 20, textAlign: 'center', fontWeight: 800, color: listo || ahora ? tokens.brand : 'text.secondary' }}>{icono}</Box>
                <Box component="span" sx={{ flex: 1, minWidth: 0, fontWeight: ahora ? 800 : 600, textDecoration: listo && !ahora ? 'line-through' : 'none' }}>{nombre(x)}</Box>
                <Box component="span" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>{av.h}/{av.p}</Box>
              </ButtonBase>
            );
          })}
        </Box>
      ) : null}
      {grupos.length > 1 ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', mb: '12px' }}>
          <Button className="foco-anterior" color="secondary" aria-label="Ejercicio anterior" onClick={() => ir(moverPaso(grupos, i, -1))} sx={GRANDE}>‹ Anterior</Button>
          <Button className="foco-siguiente" color="secondary" aria-label="Ejercicio siguiente" onClick={() => ir(moverPaso(grupos, i, 1))} sx={GRANDE}>Siguiente ›</Button>
        </Box>
      ) : null}
    </>
  );
}

// 🏁 Ya hiciste todo: el informe, cómo te fue, core y cardio; lo demás plegado
function Listo({ d, sem, p }: { d: Fin; sem: number; p: PiezasFoco }) {
  return (
    <Box data-t="foco-listo">
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', m: '0 0 8px' }}>
        <Box component="h3" sx={{ m: 0, fontSize: TAMANO.cifra }}>🏁 ¡Listo!</Box>
        <Button color="secondary" size="small" onClick={() => accion('gym-foco-ver-todo')} sx={{ minHeight: 40 }}>☰ Ver todo el día</Button>
      </Box>
      {p.informe}
      {esCuentaCliente() ? null : <ComoTeFue d={d} sem={sem} />}
      {p.core}
      {p.cardio}
      <Desplegable titulo={esCuentaCliente() ? 'Más' : 'Más: análisis, hoy contra la última y copiar'} sx={{ mb: '12px' }}>
        {p.analisis}
        {esCuentaCliente() ? null : <HoyVsUltima d={d} sem={sem} />}
        {p.copiar}
      </Desplegable>
    </Box>
  );
}

export default function GymFoco({ d, sem, modo, grupos, p }: { d: Fin; sem: number; modo: 'entrenando' | 'listo'; grupos: Fin[][]; p: PiezasFoco }) {
  // 📱 Pantalla prendida solo mientras entrenas; se suelta al terminar o salir del Gym
  useEffect(() => { mantenerPrendida(modo === 'entrenando'); return () => mantenerPrendida(false); }, [modo]);
  return (
    <Box data-t="foco" sx={{ pb: '8px' }}>
      {p.contador}
      {modo === 'listo' ? <Listo d={d} sem={sem} p={p} /> : <Entrenando d={d} sem={sem} grupos={grupos} p={p} />}
    </Box>
  );
}
