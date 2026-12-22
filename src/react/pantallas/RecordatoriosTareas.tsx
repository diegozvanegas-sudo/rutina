// ✅ Pestaña Tareas de Recordatorios: crear (con fecha opcional), ver Por hacer, Haciéndolo y Hechas, editar tocando
// la fila (nombre, para cuándo, nota), ⭐ importante, marcar hecha, empezar, reabrir y borrar (todo con deshacer).
// Reglas en src/tareas.js; acciones tarea-* en src/vistas/recordatorios.js (nombre y nota se guardan con «ed»).
import { useState } from 'react';
import { Box, Button, ButtonBase } from '@mui/material';
import { iso, fechaCorta } from '../../fechas.js';
import { tareasDe, resumenTareas } from '../../tareas.js';
import { tokens } from '../tema';
import { accion } from '../acciones';
import { Campo, CampoLargo } from '../ui/Campo';
import { Opciones } from '../ui/Varios';
import { Vacio } from '../ui/Vacio';
import { Corta, BotonBorrar, type Fin } from './recordatoriosPiezas';

const BORDE: Record<string, string> = { vencida: tokens.rojo, hoy: tokens.amarillo, manana: tokens.azul };
const COLOR: Record<string, string> = { vencida: tokens.rojo, hoy: tokens.amarillo };
const REDONDO = { minWidth: 44, width: 44, height: 44, p: 0, borderRadius: '50%', fontSize: 20, flex: 'none' };

function Editor({ x, i }: { x: Fin; i: number }) {
  const ruta = 'recordatorios.lista.' + i;
  return (
    <Box data-t="tarea-editor" sx={{ display: 'grid', gap: '10px', p: '4px 10px 12px' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 190px' }, gap: '10px' }}>
        <Campo etiqueta="Tarea" data-cambio="ed" data-ruta={ruta + '.nombre'} defaultValue={x.nombre} />
        <Campo etiqueta="Para cuándo (opcional)" type="date" data-cambio="tarea-fecha" data-id={x.id} defaultValue={x.fecha || ''} />
      </Box>
      <CampoLargo etiqueta="Nota" filas={2} data-cambio="ed" data-ruta={ruta + '.nota'} defaultValue={x.nota || ''} placeholder="Detalles, un teléfono, un enlace…" />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', minWidth: 0 }}>
          {x.hechos.length || x.haciendo
            ? <Button color="secondary" data-accion="tarea-reabrir" data-id={x.id} sx={{ maxWidth: '100%', minHeight: 44, whiteSpace: 'normal', textAlign: 'left' }}>↩ Volver a Por hacer</Button>
            : <Button color="secondary" data-accion="tarea-haciendo" data-id={x.id} sx={{ maxWidth: '100%', minHeight: 44, whiteSpace: 'normal', textAlign: 'left' }}>▶ La estoy haciendo</Button>}
          {x.hechos.length ? null : <Button color="secondary" data-accion="rec-importante" data-id={x.id}>{x.importante ? '☆ Quitar importante' : '⭐ Importante'}</Button>}
        </Box>
        <BotonBorrar data-accion="tarea-borrar" data-id={x.id}>🗑 Borrar tarea</BotonBorrar>
      </Box>
    </Box>
  );
}

function FilaTarea({ x, i, c, h, abierta, abrir }: { x: Fin; i: number; c?: Fin; h?: Fin; abierta: boolean; abrir: () => void }) {
  const hecha = !!h, haciendo = !hecha && x.haciendo === true;
  const cuando = hecha ? '✓ Hecha el ' + fechaCorta(h.fecha) : haciendo ? 'La estás haciendo' + (c.tipo === 'sin-fecha' ? '' : ' · ' + c.texto) : c.texto;
  const linea = [cuando, x.nota ? '📝 ' + x.nota : ''].filter(Boolean).join(' · ');
  return (
    <Box component="li" data-t="tarea" data-tarea-id={x.id}
      sx={{ listStyle: 'none', borderRadius: '10px', bgcolor: 'background.paper', border: '1px solid', borderColor: abierta ? 'primary.main' : 'divider', borderLeft: '4px solid', borderLeftColor: hecha ? 'divider' : haciendo ? tokens.azul : BORDE[c.tipo] || 'divider' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', p: '6px 8px' }}>
        <Button color={hecha ? 'primary' : 'secondary'} data-accion={hecha ? 'tarea-reabrir' : 'tarea-hecha'} data-id={x.id}
          aria-label={(hecha ? 'Volver a Por hacer: ' : 'Marcar hecha: ') + x.nombre} title={hecha ? 'Volver a Por hacer' : 'Marcar hecha'} sx={REDONDO}>
          {hecha ? '✓' : '○'}
        </Button>
        <ButtonBase onClick={abrir} aria-expanded={abierta} aria-label={'Editar: ' + x.nombre}
          sx={{ flex: 1, minWidth: 0, minHeight: 44, display: 'grid', justifyItems: 'start', justifyContent: 'stretch', alignContent: 'center', textAlign: 'left', font: 'inherit', color: 'text.primary', borderRadius: '8px' }}>
          <Box component="b" sx={{ maxWidth: '100%', fontSize: 16, overflowWrap: 'anywhere', textDecoration: hecha ? 'line-through' : 'none', color: hecha ? 'text.secondary' : 'text.primary' }}>
            {x.importante && !hecha ? '⭐ ' : ''}{x.nombre}
          </Box>
          <Box component="small" sx={{ maxWidth: '100%', fontSize: 13, color: hecha ? 'text.secondary' : COLOR[c.tipo] || 'text.secondary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{linea}</Box>
        </ButtonBase>
        {!hecha && !haciendo ? (
          <Button color="primary" data-accion="tarea-haciendo" data-id={x.id} data-t="tarea-empezar"
            aria-label={'La estoy haciendo: ' + x.nombre} title="La estoy haciendo" sx={REDONDO}>▶</Button>
        ) : null}
        <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary', fontSize: 12, flex: 'none' }}>{abierta ? '▾' : '▸'}</Box>
      </Box>
      {abierta ? <Editor x={x} i={i} /> : null}
    </Box>
  );
}

export function Tareas({ estado }: { estado: Fin }) {
  const [vista, ponerVista] = useState('pendientes'), [abierta, ponerAbierta] = useState<string | null>(null);
  const [texto, ponerTexto] = useState(''), [fecha, ponerFecha] = useState('');
  const lista = estado.recordatorios.lista as Fin[], { pendientes, haciendo, hechas } = tareasDe(lista) as Fin, res = resumenTareas(lista) as Fin;
  const crear = () => { accion('tarea-crear', { texto, fecha }); if (texto.trim()) { ponerTexto(''); ponerFecha(''); } };
  const filas = (vista === 'hechas' ? hechas : vista === 'haciendo' ? haciendo : pendientes) as Fin[];
  const abrir = (id: string) => () => ponerAbierta(abierta === id ? null : id);
  const detalle = [res.vencidas ? res.vencidas + (res.vencidas === 1 ? ' vencida' : ' vencidas') : '', res.hoy ? res.hoy + ' para hoy' : '', res.hechasSemana ? res.hechasSemana + ' hechas esta semana' : ''].filter(Boolean).join(' · ');
  return (
    <Box id="rec-tareas">
      <Box component="form" onSubmit={(ev) => { ev.preventDefault(); crear(); }}
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', sm: '1fr 190px auto' }, gap: '8px', alignItems: 'end', mb: '12px' }}>
        <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
          <Campo etiqueta="Nueva tarea" id="tarea-texto" placeholder="Ej.: comprar pilas" value={texto} enterKeyHint="done" onChange={(ev) => ponerTexto(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); crear(); } }} />
        </Box>
        <Campo etiqueta="Para cuándo (opcional)" id="tarea-fecha" type="date" min={iso()} value={fecha} onChange={(ev) => ponerFecha(ev.target.value)} />
        <Button type="submit" data-t="tarea-agregar" sx={{ minHeight: 44 }}>Agregar</Button>
      </Box>
      <Opciones nombre="Ver tareas" activa={vista} envolver
        opciones={[['pendientes', 'Por hacer (' + pendientes.length + ')'], ['haciendo', 'Haciéndolo (' + haciendo.length + ')'], ['hechas', 'Hechas (' + hechas.length + ')']]}
        alElegir={(k) => { ponerVista(k); ponerAbierta(null); }} datos={(k) => ({ 'data-t': 'tareas-' + k })} sx={{ mb: '8px' }} />
      {vista !== 'hechas' && detalle ? <Corta>{detalle}</Corta> : null}
      {filas.length ? (
        <Box component="ul" sx={{ p: 0, m: '8px 0 0', display: 'grid', gap: '6px' }}>
          {filas.map((t) => <FilaTarea key={t.x.id} x={t.x} i={t.i} c={t.c} h={t.h} abierta={abierta === t.x.id} abrir={abrir(t.x.id)} />)}
        </Box>
      ) : vista === 'hechas'
        ? <Vacio icono="🗂️">Aún no has terminado ninguna. Las que marques con ○ quedan aquí.</Vacio>
        : vista === 'haciendo'
          ? <Vacio icono="🔨">Nada a medias. En Por hacer, toca ▶ en la tarea.</Vacio>
          : <Vacio icono="🎉">Nada por hacer. Escribe arriba o desde ＋ Anotar rápido.</Vacio>}
      {vista === 'hechas' && hechas.length ? <Box sx={{ mt: '12px' }}><BotonBorrar data-accion="tarea-borrar-hechas">🗑 Borrar las hechas ({hechas.length})</BotonBorrar></Box> : null}
      <Corta><Box component="span" sx={{ display: 'block', mt: '12px', overflowWrap: 'anywhere' }}>Toca ▶ para marcar que la estás haciendo. Toca el nombre para cambiar el nombre, la fecha o la nota. Con fecha, ese día te sale arriba en toda la app. El círculo la da por hecha.</Box></Corta>
    </Box>
  );
}
