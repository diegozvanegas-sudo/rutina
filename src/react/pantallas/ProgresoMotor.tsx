// 🧠 Tu motor (arriba de 📈 Progreso): las decisiones importantes de la semana que saca la app sola, sin Claude
// (src/motor.js), cuándo y dónde se calcularon, y el interruptor de este equipo (src/motor-equipo.js).
import { Box, Button, Card } from '@mui/material';
import { prendido } from '../../motor-equipo.js';
import { contextoUsuario } from '../../contexto.js';
import { faseDe } from '../../analisis.js';
import { iso } from '../../fechas.js';
import { accion } from '../acciones';
import { tokens } from '../tema';
import { Desplegable } from '../ui/Desplegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const COLOR = ['', 'text.secondary', 'warning.main', 'error.main'];
const hace = (ms: number) => { const min = Math.round((Date.now() - ms) / 60000); return min < 1 ? 'recién' : min < 60 ? 'hace ' + min + ' min' : min < 1440 ? 'hace ' + Math.round(min / 60) + ' h' : 'hace ' + Math.round(min / 1440) + ' días'; };

function Decision({ d }: { d: Fin }) {
  return (
    <Box component="li" sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '2px 10px', alignItems: 'center', py: '8px', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box component="b" sx={{ color: d.impacto >= 3 ? COLOR[3] : 'text.primary', fontSize: 15 }}>{d.titulo}</Box>
      {d.ir ? <Button size="small" color="secondary" href={d.ir} sx={{ minHeight: 40, gridRow: 'span 2' }}>Ver →</Button> : <span />}
      <Box component="span" sx={{ color: 'text.secondary', fontSize: 14 }}>{d.porque}</Box>
    </Box>
  );
}

export function MotorTarjeta({ e }: { e: Fin }) {
  const hoy = iso(), q = (contextoUsuario(e, hoy, { fase: faseDe(hoy, e) }) as Fin).calidad, pedir = [...q.viejos.filter((x: Fin) => !x.estimado), ...q.faltan].slice(0, 2);
  const m = e.motor as Fin, encendido = prendido(), lista: Fin[] = (m && m.decisiones) || [], arriba = lista.slice(0, 3), resto = lista.slice(3);
  return (
    <Card component="section" data-t="motor" sx={{ mb: '14px', display: 'grid', gap: '6px', borderColor: arriba.some((d) => d.impacto >= 3) ? 'warning.main' : undefined }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
        <Box component="h2" sx={{ m: 0, fontSize: 18 }}>🧠 Lo importante esta semana</Box>
        <Box component="small" data-t="motor-cuando" sx={{ color: 'text.secondary' }}>{m ? hace(m.hora) + ' · ' + (m.equipo || 'este equipo') + ' · ' + (m.nivel === 'completo' ? 'completo' : 'ligero') : 'calculando…'}</Box>
      </Box>
      {m && !lista.length ? <Box sx={{ color: 'text.secondary', fontSize: 14 }}>Nada urgente: sigue el plan. Mientras más anotes (sueño, comidas, series y molestias), mejor decide.</Box> : null}
      <Box component="ul" data-t="motor-decisiones" sx={{ listStyle: 'none', m: 0, p: 0 }}>{arriba.map((d) => <Decision key={d.id} d={d} />)}</Box>
      <Box data-t="motor-calidad" sx={{ fontSize: 14, display: 'grid', gap: '2px' }}>
        <span><b style={{ color: q.puntaje >= 70 ? undefined : 'var(--mui-palette-warning-main)' }}>📋 Tus datos: {q.puntaje}/100</b>{pedir.length ? ' · lo que más ayuda a decidir mejor:' : ' · completos'}</span>
        {pedir.map((x: Fin) => <Box component="a" key={x.ruta} href={x.ir} sx={{ color: 'primary.main', textDecoration: 'none', fontWeight: 600, minHeight: 36, display: 'flex', alignItems: 'center' }}>{x.texto} →</Box>)}
      </Box>
      {resto.length ? <Desplegable titulo={'Otras ' + resto.length}><Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>{resto.map((d) => <Decision key={d.id} d={d} />)}</Box></Desplegable> : null}
      <Desplegable titulo="⚙️ Motor de este equipo">
        <Box sx={{ display: 'grid', gap: '8px', fontSize: 14, mt: '4px' }}>
          <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: '10px', minHeight: 44, cursor: 'pointer' }}>
            <Box component="input" type="checkbox" key={String(encendido)} defaultChecked={encendido} data-cambio="motor-prender" aria-label="Motor prendido en este equipo" sx={{ width: 22, height: 22, flex: 'none', accentColor: tokens.brand }} />
            <span><b>Prendido en este equipo</b>: calcula con todo tu historial cada 30 minutos mientras la app está abierta (déjalo prendido en el PC). Apagado, hace un cálculo ligero al abrir.</span>
          </Box>
          <Box sx={{ color: 'text.secondary' }}>Decide con reglas y con tus propios datos, sin internet y sin Claude. Lo que calcula un equipo llega a los otros por la nube.{m && m.perfil && m.perfil.ritmoFuerza != null ? ' Tu fuerza va en ' + (Math.round(m.perfil.ritmoFuerza * 1000) / 10).toLocaleString('es-CO') + ' % por semana (' + m.perfil.ejerciciosConRitmo + ' ejercicios).' : ''}</Box>
          <Button color="secondary" data-t="motor-calcular" onClick={() => accion('motor-calcular')} sx={{ justifySelf: 'start', minHeight: 44 }}>↻ Recalcular ahora</Button>
        </Box>
      </Desplegable>
    </Card>
  );
}
