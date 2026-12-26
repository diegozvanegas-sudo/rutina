// 🧠 Análisis del entreno, al terminar el día. La cuenta cliente no lo ve: el día se queda en qué hacer.
import { Box, Button } from '@mui/material';
import { resumenEjercicios, promptEntreno, ICONO_ESTADO, TEXTO_ESTADO, ICONO_SEMAFORO, cuidadoDe, fechaDelDia } from '../../analisis.js';
import { resumenArticulaciones, textoArticulacion } from '../../articulaciones.js';
import { textoDia } from '../../vistas/gym.js';
import { accion } from '../acciones';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Desplegable } from '../ui/Desplegable';
import { Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;

export function analisis(d: Fin, sem: number) {
  const lista = resumenEjercicios(d, sem) as Fin[], cuenta = (k: string) => lista.filter((x) => x.estado === k).length;
  const ICONO = ICONO_ESTADO as Record<string, string>, TEXTO = TEXTO_ESTADO as Record<string, string>, SEM = ICONO_SEMAFORO as Record<string, string>;
  const art = resumenArticulaciones((cuidadoDe(fechaDelDia(d, sem)) as Fin).molestias) as Fin[];
  return (
    <TarjetaPlegable vista="gym" clave="🧠 Análisis del entreno" titulo="🧠 Análisis del entreno">
      {art.length ? <Box data-t="articulaciones" sx={{ fontSize: TAMANO.nota, p: '8px 10px', mb: '8px', borderRadius: ESQUINA.campo, bgcolor: tokens.amarilloFondo, color: 'warning.main', display: 'grid', gap: '2px' }}>
        <b>🛡️ Articulaciones (14 días)</b>
        {art.map((a) => <span key={a.zona}>{textoArticulacion(a)}</span>)}
      </Box> : null}
      <Nota>{[cuenta('record') && '🏆 ' + cuenta('record') + ' récord' + (cuenta('record') > 1 ? 's' : ''), cuenta('sube') && '⬆️ ' + cuenta('sube') + ' subieron',
        cuenta('igual') && '➖ ' + cuenta('igual') + ' igual', cuenta('baja') && '⬇️ ' + cuenta('baja') + ' bajaron', cuenta('estancado') && '⚠️ ' + cuenta('estancado') + ' estancados'].filter(Boolean).join(' · ')}</Nota>
      <Box component="ul" sx={{ listStyle: 'none', m: '8px 0 12px', p: 0, display: 'grid', gap: '8px' }}>
        {lista.filter((x) => x.estado !== 'sin-dato').map((x) => (
          <Box component="li" key={x.nombre}>
            <Box component="span" sx={{ display: 'grid', gap: '2px' }}>
              <b>{ICONO[x.estado]} {x.nombre}</b>
              <Box component="small" sx={{ color: 'text.secondary' }}>{TEXTO[x.estado] + (x.cambio != null && Math.abs(x.cambio) >= 0.005 ? ' (' + (x.cambio > 0 ? '+' : '') + (Math.round(x.cambio * 1000) / 10).toLocaleString('es-CO') + ' %)' : '') +
                (x.semanasParado >= 3 ? ' · ' + x.semanasParado + ' entrenos sin superar tu marca' : '') + (x.meta ? ' · próxima: ' + x.meta : '')}</Box>
              {x.semaforo && x.semaforo.nivel !== 'verde' ? <Box component="small" data-t="analisis-semaforo" sx={{ color: x.semaforo.nivel === 'rojo' ? 'error.main' : 'warning.main' }}>{SEM[x.semaforo.nivel]} {x.semaforo.accion === 'bajar' ? 'Baja 10 %' : 'No subas peso'}: {x.semaforo.razones.join(' · ')}</Box> : null}
              {x.cambiar ? <Box component="small" data-t="analisis-cambiar" sx={{ color: 'info.main' }}>🔄 {x.cambiar}</Box> : null}
              {x.avisoReps ? <Box component="small" data-t="analisis-reps" sx={{ color: 'warning.main' }}>⚠️ {x.avisoReps}</Box> : null}
            </Box>
          </Box>
        ))}
      </Box>
      {cuenta('sin-dato') ? <Box data-t="analisis-sin-anotar"><Nota>{cuenta('sin-dato') === lista.length ? 'Todavía no has anotado nada hoy: aquí verás cómo te fue en cada ejercicio.' : '⏳ Sin anotar (' + cuenta('sin-dato') + '): ' + lista.filter((x) => x.estado === 'sin-dato').map((x) => x.nombre).join(', ')}</Nota></Box> : null}
      <Button fullWidth onClick={() => accion('gym-analisis', { dia: d.id })}>📋 Copiar análisis completo para Claude</Button>
      <Nota>Lleva la sesión, el historial de cada ejercicio, el semáforo, tus molestias por articulación, el volumen por músculo, el sueño, la proteína, el peso y el fútbol, con las instrucciones para que te responda como entrenador. Pégalo en Claude.</Nota>
      <Desplegable perezoso titulo="Ver el texto">
        <Box component="textarea" id="prompt-entreno" aria-label="Texto para Claude" readOnly rows={10} value={promptEntreno(d, sem, textoDia(d, sem))}
          sx={{ width: '100%', boxSizing: 'border-box', whiteSpace: 'pre-wrap', font: '13px/1.5 ui-monospace, Consolas, monospace', bgcolor: 'background.default', color: 'text.primary', border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, p: '10px' }} />
      </Desplegable>
    </TarjetaPlegable>
  );
}
