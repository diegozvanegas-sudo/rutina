// 🧠 Tu motor (arriba de 📈 Progreso): las decisiones importantes de la semana que saca la app sola, sin Claude
// (src/motor.js), cuándo y dónde se calcularon, y el interruptor de este equipo (src/motor-equipo.js).
// 🧪 Cada una se puede ✓ aplicar, ⏰ posponer o ✕ ignorar, y a los 14 días dice si funcionó (src/recomendaciones.js).
import { Box, Button, Card, Chip } from '@mui/material';
import { prendido } from '../../motor-equipo.js';
import { contextoUsuario } from '../../contexto.js';
import { puedeAbrir } from '../../permisos.js';
import { faseDe } from '../../analisis.js';
import { iso, fechaCorta, diasEntre } from '../../fechas.js';
import { IGNORAR } from '../../recomendaciones.js';
import { accion } from '../acciones';
import { tokens, TAMANO } from '../tema';
import { Desplegable } from '../ui/Desplegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const COLOR = ['', 'text.secondary', 'warning.main', 'error.main'];
const hace = (ms: number) => { const min = Math.round((Date.now() - ms) / 60000); return min < 1 ? 'recién' : min < 60 ? 'hace ' + min + ' min' : min < 1440 ? 'hace ' + Math.round(min / 60) + ' h' : 'hace ' + Math.round(min / 1440) + ' días'; };

const RESULTADO: Record<string, string> = { funciono: '✅ Funcionó', no: '❌ No funcionó', 'sin-medir': '➖ Sin datos para medir' };
const BOTON = { minHeight: 40, fontSize: TAMANO.nota };
function Decision({ d, rec }: { d: Fin; rec?: Fin }) {
  return (
    <Box component="li" sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '2px 10px', alignItems: 'center', py: '8px', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box component="b" sx={{ color: d.impacto >= 3 ? COLOR[3] : 'text.primary', fontSize: TAMANO.media }}>{d.titulo}</Box>
      {d.ir && puedeAbrir(d.ir) ? <Button size="small" color="secondary" href={d.ir} sx={{ minHeight: 40, gridRow: 'span 2' }}>Ver →</Button> : <span />}
      <Box component="span" sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>{d.porque}</Box>
      {rec && rec.estado === 'nueva' ? (
        <Box role="group" aria-label={'Qué haces con: ' + d.titulo} data-t="reco" data-id={rec.id} sx={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', gap: '6px', mt: '4px' }}>
          <Chip clickable color="primary" label="✓ Lo hago" onClick={() => accion('reco-aplicar', { id: rec.id })} sx={BOTON} />
          <Chip clickable variant="outlined" label="⏰ En 7 días" onClick={() => accion('reco-posponer', { id: rec.id })} sx={BOTON} />
          <Chip clickable variant="outlined" label="✕ No" aria-label={'Ignorar: ' + d.titulo} onClick={() => accion('reco-ignorar', { id: rec.id })} sx={BOTON} />
        </Box>
      ) : rec && rec.estado === 'aplicada' ? (
        <Box component="span" data-t="reco-aplicada" sx={{ gridColumn: '1 / -1', fontSize: TAMANO.chica, color: 'primary.main' }}>✓ Lo estás haciendo · el {fechaCorta(rec.revisarEl)} te digo si funcionó</Box>
      ) : null}
    </Box>
  );
}
// 🧪 Lo que probaste: las aplicadas (esperando) y las ya medidas, de la más nueva a la más vieja
function Probadas({ recos, hoy }: { recos: Fin[]; hoy: string }) {
  const l = recos.filter((r) => r.estado === 'aplicada' || r.estado === 'evaluada').sort((a, b) => (b.cambio || '').localeCompare(a.cambio || ''));
  if (!l.length) return null;
  const si = l.filter((r) => r.resultado === 'funciono').length, medidas = l.filter((r) => r.resultado === 'funciono' || r.resultado === 'no').length;
  return (
    <Desplegable titulo={'🧪 Lo que probaste (' + l.length + ')' + (medidas ? ' · ✅ ' + si + ' de ' + medidas : '')}>
      <Box component="ul" data-t="probadas" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: '2px' }}>
        {l.map((r) => (
          <Box component="li" key={r.id} data-resultado={r.resultado || 'esperando'} sx={{ display: 'flex', justifyContent: 'space-between', gap: '10px', py: '6px', borderBottom: '1px solid', borderColor: 'divider', fontSize: TAMANO.nota }}>
            <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{r.titulo} <Box component="small" sx={{ color: 'text.secondary' }}>· desde el {fechaCorta(r.cambio)}</Box></Box>
            <Box component="b" sx={{ whiteSpace: 'nowrap', fontSize: TAMANO.chica }}>{r.estado === 'evaluada' ? RESULTADO[r.resultado] : '⏳ faltan ' + Math.max(0, diasEntre(hoy, r.revisarEl)) + ' días'}</Box>
          </Box>
        ))}
      </Box>
    </Desplegable>
  );
}

export function MotorTarjeta({ e }: { e: Fin }) {
  const hoy = iso(), q = (contextoUsuario(e, hoy, { fase: faseDe(hoy, e) }) as Fin).calidad, faltantes = [...q.viejos.filter((x: Fin) => !x.estimado), ...q.faltan], pedir = faltantes.filter((x: Fin) => puedeAbrir(x.ir)).slice(0, 2);
  const recos: Fin[] = e.recomendaciones || [];
  // Las pospuestas y las ignoradas no se muestran mientras dure su plazo
  const oculta = (d: Fin) => recos.some((r) => r.tipo === d.id && ((r.estado === 'pospuesta' && r.hasta > hoy) || (r.estado === 'ignorada' && diasEntre(r.cambio || r.creada, hoy) < IGNORAR)));
  const recDe = (d: Fin) => recos.find((r) => r.tipo === d.id && (r.estado === 'nueva' || r.estado === 'aplicada'));
  const m = e.motor as Fin, encendido = prendido(), lista: Fin[] = ((m && m.decisiones) || []).filter((d: Fin) => !oculta(d)), arriba = lista.slice(0, 3), resto = lista.slice(3);
  return (
    <Card component="section" data-t="motor" sx={{ mb: '14px', display: 'grid', gap: '6px', borderColor: arriba.some((d) => d.impacto >= 3) ? 'warning.main' : undefined }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
        <Box component="h2" sx={{ m: 0, fontSize: TAMANO.destacado }}>🧠 Lo importante esta semana</Box>
        <Box component="small" data-t="motor-cuando" sx={{ color: 'text.secondary' }}>{m ? hace(m.hora) + ' · ' + (m.equipo || 'este equipo') + ' · ' + (m.nivel === 'completo' ? 'completo' : 'ligero') : 'calculando…'}</Box>
      </Box>
      {m && !lista.length ? <Box sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>Nada urgente: sigue el plan. Mientras más anotes (sueño, comidas, series y molestias), mejor decide.</Box> : null}
      <Box component="ul" data-t="motor-decisiones" sx={{ listStyle: 'none', m: 0, p: 0 }}>{arriba.map((d) => <Decision key={d.id} d={d} rec={recDe(d)} />)}</Box>
      <Box data-t="motor-calidad" sx={{ fontSize: TAMANO.nota, display: 'grid', gap: '2px' }}>
        <span><Box component="b" sx={{ color: q.puntaje >= 70 ? undefined : 'warning.main' }}>📋 Tus datos: {q.puntaje}/100</Box>{pedir.length ? ' · lo que más ayuda a decidir mejor:' : faltantes.length ? '' : ' · completos'}</span>
        {pedir.map((x: Fin) => <Box component="a" key={x.ruta} href={x.ir} sx={{ color: 'primary.main', textDecoration: 'none', fontWeight: 600, minHeight: 36, display: 'flex', alignItems: 'center' }}>{x.texto} →</Box>)}
      </Box>
      {resto.length ? <Desplegable titulo={'Otras ' + resto.length}><Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>{resto.map((d) => <Decision key={d.id} d={d} rec={recDe(d)} />)}</Box></Desplegable> : null}
      <Probadas recos={recos} hoy={hoy} />
      <Desplegable titulo="⚙️ Motor de este equipo">
        <Box sx={{ display: 'grid', gap: '8px', fontSize: TAMANO.nota, mt: '4px' }}>
          <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: '10px', minHeight: 44, cursor: 'pointer' }}>
            <Box component="input" type="checkbox" key={String(encendido)} defaultChecked={encendido} data-cambio="motor-prender" aria-label="Motor prendido en este equipo" sx={{ width: 22, height: 22, flex: 'none', accentColor: tokens.brand }} />
            <span><b>Prendido en este equipo</b>: calcula con todo tu historial cada 30 minutos mientras la app está abierta (déjalo prendido en el PC). Apagado, hace un cálculo ligero al abrir.</span>
          </Box>
          <Box sx={{ color: 'text.secondary' }}>Decide con reglas y con tus propios datos, sin internet y sin Claude. Lo que calcula un equipo llega a los otros por la nube.{m && m.perfil && m.perfil.ritmoFuerza != null && Math.abs(m.perfil.ritmoFuerza) >= 0.0005 ? ' Tu fuerza va en ' + (Math.round(m.perfil.ritmoFuerza * 1000) / 10).toLocaleString('es-CO') + ' % por semana (' + m.perfil.ejerciciosConRitmo + ' ejercicios).' : ''}</Box>
          <Button color="secondary" data-t="motor-calcular" onClick={() => accion('motor-calcular')} sx={{ justifySelf: 'start', minHeight: 44 }}>↻ Recalcular ahora</Button>
        </Box>
      </Desplegable>
    </Card>
  );
}
