// 🧘 Movilidad dentro de 🔥 Calentamiento: tu lista para marcar hoy (toca cada uno o «✓ Hice todo»), cambiar la lista por una
// rutina armada o a mano, la rutina completa por zona y 🖼️ las guías con imagen (espalda, tren inferior, cuello y rostro). La lógica está en src/movilidad.js
import { Box, Button, Chip } from '@mui/material';
import { e, semanaActual } from '../../estado.js';
import { iso } from '../../fechas.js';
import { MOVILIDAD, GRUPOS_MOVILIDAD, RUTINAS_MOVILIDAD, CONSEJOS_MOVILIDAD, ejMovilidad, movilidadDelDia, usaMovilidad, rutinaDeLista } from '../../movilidad.js';
import { accion } from '../acciones';
import { Desplegable } from '../ui/Desplegable';
import { usarEstado } from '../usarEstado';
import { tokens, TAMANO, ESQUINA } from '../tema';

type Fin = any;
const GRIS = { color: 'text.secondary', fontSize: TAMANO.chica };
const R = RUTINAS_MOVILIDAD as Record<string, { n: string; min: string; ids: string[]; img?: string }>;
const Guia = ({ k }: { k: string }) => (
  <Box component="img" src={R[k].img} alt={'Guía de ' + R[k].n.replace(/^\S+\s/, '')} loading="lazy" data-t={'movi-img-' + k}
    sx={{ width: '100%', maxWidth: 420, height: 'auto', borderRadius: ESQUINA.chico, display: 'block', bgcolor: '#fff' }} />
);

export function Movilidad({ sem }: { sem: number }) {
  usarEstado();
  if (sem !== semanaActual()) return null;
  const est = e() as Fin, hoy = movilidadDelDia(est, iso()), hechos = new Set(hoy.hechos), propia = usaMovilidad(est.config);
  const enLista = new Set(hoy.lista), suya = rutinaDeLista(hoy.lista);
  return (
    <Box data-t="movilidad" sx={{ display: 'grid', gap: '8px', my: '8px', p: '10px', borderRadius: ESQUINA.campo, bgcolor: tokens.surface2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <b>🧘 Movilidad · {hoy.hechos.length}/{hoy.lista.length}</b>
        <Button size="small" color={hoy.completo ? 'primary' : 'secondary'} data-t="movi-todo" onClick={() => accion('movi-marcar', { id: '*' })} sx={{ ml: 'auto', minHeight: 40 }}>
          {hoy.completo ? '✓ Hecha' : '✓ Hice todo'}
        </Button>
      </Box>
      <Desplegable titulo="Ver los ejercicios">
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mt: '6px' }}>
        {hoy.lista.map((id) => {
          const x = ejMovilidad(id) as Fin, si = hechos.has(id);
          return <Chip key={id} clickable data-t={'movi-' + id} aria-pressed={si} color={si ? 'success' : 'default'} variant={si ? 'filled' : 'outlined'}
            label={(si ? '✓ ' : '') + x.n + ' · ' + x.dosis} onClick={() => accion('movi-marcar', { id })} sx={{ minHeight: 40, maxWidth: '100%', '& .MuiChip-label': { whiteSpace: 'normal' } }} />;
        })}
      </Box>
      </Desplegable>
      {suya ? <Desplegable titulo="🖼️ Ver la imagen"><Box sx={{ mt: '6px' }}><Guia k={suya} /></Box></Desplegable> : null}
      <Box sx={GRIS}>{propia ? 'Con la 🦵 vuelta suave activa, si no la marcas hoy no sube peso en lo que carga esa zona.' : 'Esta es la de pre-entreno. Elige la tuya en «Cambiar mi lista».'}</Box>
      <Desplegable titulo="Cambiar mi lista">
        <Box sx={{ display: 'grid', gap: '8px', mt: '6px' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {Object.entries(RUTINAS_MOVILIDAD).map(([k, r]) => (
              <Button key={k} size="small" color="secondary" data-t={'movi-rutina-' + k} onClick={() => accion('movi-lista', { rutina: k })} sx={{ minHeight: 40 }}>{r.n} · {r.min}</Button>
            ))}
          </Box>
          <Box sx={GRIS}>O pon y quita uno a uno:</Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {MOVILIDAD.map((x) => <Chip key={x.id} clickable size="small" aria-pressed={enLista.has(x.id)} color={enLista.has(x.id) ? 'primary' : 'default'} variant={enLista.has(x.id) ? 'filled' : 'outlined'}
              label={(enLista.has(x.id) ? '✓ ' : '＋ ') + x.n} onClick={() => accion('movi-lista', { id: x.id })} sx={{ minHeight: 36 }} />)}
          </Box>
          {propia ? <Button size="small" color="secondary" onClick={() => accion('movi-quitar-lista', {})} sx={{ justifySelf: 'start', minHeight: 40 }}>Volver a la de pre-entreno</Button> : null}
        </Box>
      </Desplegable>
      <Desplegable titulo="🖼️ Guías con imagen (espalda, tren inferior, cuello y rostro)">
        <Box data-t="movi-guias" sx={{ display: 'grid', gap: '12px', mt: '6px' }}>
          {Object.keys(R).filter((k) => R[k].img).map((k) => (
            <Box key={k} sx={{ display: 'grid', gap: '6px' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <b>{R[k].n} · {R[k].min}</b>
                <Button size="small" color={suya === k ? 'primary' : 'secondary'} data-t={'movi-usar-' + k} onClick={() => accion('movi-lista', { rutina: k })} sx={{ ml: 'auto', minHeight: 40 }}>
                  {suya === k ? '✓ Es tu lista' : 'Usar como mi lista'}
                </Button>
              </Box>
              <Guia k={k} />
            </Box>
          ))}
        </Box>
      </Desplegable>
      <Desplegable titulo={'📋 Rutina completa de movilidad (' + MOVILIDAD.length + ')'}>
        <Box data-t="movi-completa" sx={{ display: 'grid', gap: '8px', mt: '6px' }}>
          {Object.entries(GRUPOS_MOVILIDAD).map(([g, t]) => (
            <Box key={g}>
              <Box sx={{ fontWeight: 700, fontSize: TAMANO.nota }}>{t}</Box>
              {MOVILIDAD.filter((x) => x.g === g).map((x) => (
                <Box key={x.id} sx={{ fontSize: TAMANO.nota, py: '2px' }}>{x.n} · <b>{x.dosis}</b> <Box component="span" sx={GRIS}>— {x.para}</Box></Box>
              ))}
            </Box>
          ))}
          {CONSEJOS_MOVILIDAD.map((c) => <Box key={c} sx={GRIS}>• {c}</Box>)}
        </Box>
      </Desplegable>
    </Box>
  );
}
