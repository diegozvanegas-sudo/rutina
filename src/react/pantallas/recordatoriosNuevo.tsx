// ＋ Nuevo recordatorio: un solo panel (abajo en el celular, a la derecha en el computador) con el buscador, las ideas
// 💡 por frecuencia, la 🧽 rutina del hogar y todas las plantillas por grupo. Antes eran tres bloques sueltos en la pantalla.
// Se pinta dentro de #vista (container) para que main.js despache sus botones y las pruebas lo encuentren.
import { useEffect, useState } from 'react';
import { Box, Button, ButtonBase, Drawer, IconButton, OutlinedInput, Typography, useMediaQuery } from '@mui/material';
import { PLANTILLAS_RECORDATORIO, GRUPOS_PLANTILLA, SUGERIDOS, TITULOS_SUGERIDOS, RUTINA_HOGAR } from '../../datos_finanzas.js';
import { tokens } from '../tema';
import { accion } from '../acciones';
import { Nota } from '../ui/Textos';
import { Opciones } from '../ui/Varios';
import { R, OK, TextoOk, Estado, fila, QUITAR, type Fin } from './recordatoriosPiezas';

const VER_SUG = 3; // ideas a la vista antes de «Ver las N»
const HOGAR = 'Rutina del hogar';

function sugeridos(estado: Fin, sug: string | null, todas: boolean) {
  const r = estado.recordatorios, tengo = new Set((r.lista as Fin[]).map((x) => R.llano(x.nombre))), fuera = new Set(((r.descartados || []) as string[]).map(R.llano));
  const P = PLANTILLAS_RECORDATORIO as Fin[];
  const grupos: Record<string, number[]> = Object.fromEntries(Object.entries(SUGERIDOS as Record<string, string[]>).map(([g, nombres]) => [g, nombres
    .map((n) => P.findIndex((p) => p.nombre === n)).filter((k) => k >= 0)
    .filter((k) => !tengo.has(R.llano(P[k].nombre)) && !fuera.has(R.llano(P[k].nombre)))]));
  const total = Object.values(grupos).reduce((s, x) => s + x.length, 0), ocultos = (r.descartados || []).length;
  if (!total && !ocultos) return null;
  let vista = sug;
  if (!vista || !grupos[vista] || !grupos[vista].length) { vista = Object.keys(grupos).find((g) => grupos[g].length) || 'semana'; R.ponerSug(vista); }
  const chips = Object.entries(TITULOS_SUGERIDOS as Record<string, string>).filter(([g]) => grupos[g].length).map(([g, t]) => [g, t + ' (' + grupos[g].length + ')'] as [string, string]);
  return (
    <Box component="section" sx={{ mb: '14px' }}>
      <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800, m: '4px 0 6px' }}>💡 Ideas ({total})</Typography>
      <Opciones nombre="Cada cuánto" activa={vista} opciones={chips} datos={(g) => ({ 'data-accion': 'rec-sug-vista', 'data-v': g })} sx={{ pb: '8px', minWidth: 0 }} />
      <Box sx={{ display: 'grid', gap: '6px', mb: '8px' }}>
        {(grupos[vista] || []).slice(0, todas ? undefined : VER_SUG).map((k) => {
          const p = P[k];
          return fila({ id: 'sug' + k, estado: '', activa: false, abrir: false, sug: true, ic: p.icono, nombre: p.nombre,
            etiqueta: <Estado estado="gris">{(p.diario ? 'Todos los días' : R.regla(p)).replace(/ \(lo que pase primero\)/, '')}</Estado>, cuando: p.nota || '',
            lado: <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '4px', pt: { xs: '6px', md: 0 } }}>
              <Button data-accion="rec-agregar" data-k={k} aria-label={'Agregar ' + p.nombre} sx={OK}><span aria-hidden="true">＋</span><TextoOk>Agregar</TextoOk></Button>
              <IconButton data-accion="rec-sug-quitar" data-n={p.nombre} aria-label={'No me sirve: ' + p.nombre} sx={QUITAR}>✕</IconButton>
            </Box> });
        })}
      </Box>
      {(grupos[vista] || []).length > VER_SUG ? <Button fullWidth color="secondary" data-accion="rec-sug-todas" sx={{ mb: '8px' }}>{todas ? 'Ver menos' : 'Ver las ' + grupos[vista].length}</Button> : null}
      {ocultos ? <Button variant="text" data-accion="rec-sug-volver" sx={{ minHeight: 32, p: 0, color: 'info.main', fontWeight: 400, textDecoration: 'underline', '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' } }}>Ver otra vez los {ocultos} que descartaste</Button> : null}
    </Box>
  );
}

// 🧽 Rutina mínima del hogar: una fila con ＋ que agrega las que faltan (✕ si no la quieres)
function rutinaHogar(estado: Fin) {
  const tengo = new Set((estado.recordatorios.lista as Fin[]).map((x) => R.llano(x.nombre)));
  const total = (RUTINA_HOGAR as string[]).length, faltan = (RUTINA_HOGAR as string[]).filter((n) => !tengo.has(R.llano(n))).length;
  if (!faltan || (estado.recordatorios.descartados || []).includes(HOGAR)) return null;
  return (
    <Box sx={{ mb: '14px' }}>
      {fila({ id: 'hogar', estado: '', activa: false, abrir: false, sug: true, ic: '🧽', nombre: 'Rutina mínima del hogar' + (faltan < total ? ' · faltan ' + faltan : ''),
        etiqueta: <Estado estado="gris">{total} tareas</Estado>, cuando: '2 de todos los días (la casa y tu plan 1-3-5), 8 cada semana y 8 cada mes',
        lado: <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '4px', pt: { xs: '6px', md: 0 } }}>
          <Button data-accion="rec-hogar" aria-label="Agregar la rutina del hogar" sx={OK}><span aria-hidden="true">＋</span><TextoOk>Agregar</TextoOk></Button>
          <IconButton data-accion="rec-sug-quitar" data-n={HOGAR} aria-label="No me sirve la rutina del hogar" sx={QUITAR}>✕</IconButton>
        </Box> })}
    </Box>
  );
}

// Todas las plantillas por grupo, con un buscador que filtra sin repintar
function Plantillas({ busca }: { busca: string }) {
  const P = PLANTILLAS_RECORDATORIO as Fin[], vale = (p: Fin) => !busca || (p.icono + p.nombre).toLowerCase().includes(busca);
  const OCULTO = { '&[hidden]': { display: 'none' } };
  return (
    <Box data-plantillas="">
      {Object.entries(GRUPOS_PLANTILLA as Record<string, string>).map(([g, titulo]) => {
        const delGrupo = P.map((p, k) => [p, k] as [Fin, number]).filter(([p]) => p.grupo === g);
        return (
          <Box key={g} hidden={!delGrupo.some(([p]) => vale(p))} sx={OCULTO}>
            <Box component="h3" sx={{ fontSize: 17, fontWeight: 800, m: '14px 0 10px', pb: '6px', borderBottom: '2px solid', borderColor: tokens.brandSoft }}>{titulo}</Box>
            {g === 'hogar' ? <Button fullWidth data-accion="rec-hogar" sx={{ mb: '8px' }}>＋ Agregar toda la rutina</Button> : null}
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '8px', mb: '10px' }}>
              {delGrupo.map(([p, k]) => (
                <ButtonBase key={k} hidden={!vale(p)} data-accion="rec-agregar" data-k={k}
                  sx={{ ...OCULTO, display: 'grid', justifyItems: 'center', gap: '4px', p: '10px 6px', minHeight: 72, borderRadius: '12px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.default', color: 'text.primary', font: 'inherit', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>
                  <Box component="span" sx={{ fontSize: 24 }}>{p.icono}</Box>{p.nombre}
                </ButtonBase>
              ))}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export function PanelNuevo({ estado, ver }: { estado: Fin; ver: Fin }) {
  const [q, ponerQ] = useState(''), busca = q.trim().toLowerCase(), pc = useMediaQuery('(min-width:900px)');
  // Al cerrarse (también al agregar uno), el buscador vuelve a quedar vacío
  useEffect(() => { if (!ver.agregar) ponerQ(''); }, [ver.agregar]);
  return (
    <Drawer anchor={pc ? 'right' : 'bottom'} open={!!ver.agregar} onClose={() => { ponerQ(''); accion('rec-agregar-alternar'); }}
      container={() => document.getElementById('vista')} data-t="rec-panel-nuevo"
      slotProps={{ paper: { sx: { width: pc ? 560 : '100%', maxHeight: pc ? '100%' : '88vh', p: '12px 14px 20px', borderRadius: pc ? 0 : '16px 16px 0 0', bgcolor: 'background.paper' } } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', mb: '10px' }}>
        <Typography component="h2" sx={{ fontSize: 20, fontWeight: 800, m: 0 }}>＋ Nuevo recordatorio</Typography>
        <IconButton data-accion="rec-agregar-alternar" aria-label="Cerrar" sx={{ minWidth: 44, minHeight: 44 }}>✕</IconButton>
      </Box>
      <OutlinedInput fullWidth type="search" placeholder="Buscar: hipoteca, SOAT, aceite…" value={q} inputProps={{ id: 'rec-buscar', 'aria-label': 'Buscar plantilla', autoComplete: 'off' }} onChange={(ev) => ponerQ(ev.target.value)} sx={{ mb: '12px' }} />
      {busca ? null : <>{rutinaHogar(estado)}{sugeridos(estado, ver.sug, !!ver.sugTodas)}</>}
      <Plantillas busca={busca} />
      <Nota>¿No está? Busca «Otro» y ponle nombre. Los pagos fijos, las cuotas y los intereses por cobrar de Finanzas salen solos cuando se acerca el día.</Nota>
    </Drawer>
  );
}
