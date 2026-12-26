// ✅ Pestaña Tareas de Recordatorios: crear (con fecha opcional), ver Por hacer, Haciéndolo y Hechas, editar tocando
// la fila (nombre, para cuándo, nota), ⭐ importante, marcar hecha, empezar, reabrir y borrar (todo con deshacer).
// 🏷️ Etiquetas propias al lado de las tres de siempre: ＋ Etiqueta la crea; dentro de ella se renombra o se borra.
// Reglas en src/tareas.js; acciones tarea-* en src/vistas/recordatorios.js (nombre y nota se guardan con «ed»).
import { useState } from 'react';
import { Box, Button, ButtonBase } from '@mui/material';
import { iso, fechaCorta } from '../../fechas.js';
import { tareasDe, resumenTareas, etiquetaDe, nombreEtiqueta, LARGO_ETIQUETA } from '../../tareas.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { accion } from '../acciones';
import { Campo, CampoLargo } from '../ui/Campo';
import { Opciones } from '../ui/Varios';
import { Vacio } from '../ui/Vacio';
import { Corta, BotonBorrar } from './recordatoriosPiezas';
import type { Tarea, EtiquetaTarea, FilaDeTarea, TareasPorEstado, ResumenTareas } from '../tipos';

const BORDE: Record<string, string> = { vencida: tokens.rojo, hoy: tokens.amarillo, manana: tokens.azul };
const COLOR: Record<string, string> = { vencida: tokens.rojo, hoy: tokens.amarillo };
const REDONDO = { minWidth: 44, width: 44, height: 44, p: 0, borderRadius: '50%', fontSize: TAMANO.cifra, flex: 'none' };

const PASAR = { maxWidth: '100%', minHeight: 44, whiteSpace: 'normal', textAlign: 'left', overflowWrap: 'anywhere' };

function Editor({ x, i, etiquetas }: { x: Tarea; i: number; etiquetas: EtiquetaTarea[] }) {
  const hecha = x.hechos.length > 0, haciendo = !hecha && x.haciendo === true, suya = etiquetaDe(x, etiquetas) as EtiquetaTarea | null;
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
          {hecha || haciendo || suya ? <Button color="secondary" data-accion="tarea-reabrir" data-id={x.id} sx={PASAR}>↩ Volver a Por hacer</Button> : null}
          {!hecha && !haciendo ? <Button color="secondary" data-accion="tarea-haciendo" data-id={x.id} sx={PASAR}>▶ La estoy haciendo</Button> : null}
          {etiquetas.filter((t) => t.id !== suya?.id).map((t) => (
            <Button key={t.id} color="secondary" data-accion="tarea-etiqueta" data-id={x.id} data-etiqueta={t.id} aria-label={'Pasar a ' + t.nombre} sx={PASAR}>🏷️ {t.nombre}</Button>
          ))}
          {x.hechos.length ? null : <Button color="secondary" data-accion="rec-importante" data-id={x.id}>{x.importante ? '☆ Quitar importante' : '⭐ Importante'}</Button>}
        </Box>
        <BotonBorrar data-accion="tarea-borrar" data-id={x.id}>🗑 Borrar tarea</BotonBorrar>
      </Box>
    </Box>
  );
}

function FilaTarea({ x, i, c, h, etiquetas, abierta, abrir }: FilaDeTarea & { etiquetas: EtiquetaTarea[]; abierta: boolean; abrir: () => void }) {
  const hecha = !!h, haciendo = !hecha && x.haciendo === true;
  const cuando = h ? '✓ Hecha el ' + fechaCorta(h.fecha) : haciendo ? 'La estás haciendo' + (!c || c.tipo === 'sin-fecha' ? '' : ' · ' + c.texto) : c?.texto;
  const linea = [cuando, x.nota ? '📝 ' + x.nota : ''].filter(Boolean).join(' · ');
  return (
    <Box component="li" data-t="tarea" data-tarea-id={x.id}
      sx={{ listStyle: 'none', borderRadius: ESQUINA.campo, bgcolor: 'background.paper', border: '1px solid', borderColor: abierta ? 'primary.main' : 'divider', borderLeft: '4px solid', borderLeftColor: hecha ? 'divider' : haciendo ? tokens.azul : BORDE[c?.tipo || ''] || 'divider' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', p: '6px 8px' }}>
        <Button color={hecha ? 'primary' : 'secondary'} data-accion={hecha ? 'tarea-reabrir' : 'tarea-hecha'} data-id={x.id}
          aria-label={(hecha ? 'Volver a Por hacer: ' : 'Marcar hecha: ') + x.nombre} title={hecha ? 'Volver a Por hacer' : 'Marcar hecha'} sx={REDONDO}>
          {hecha ? '✓' : '○'}
        </Button>
        <ButtonBase onClick={abrir} aria-expanded={abierta} aria-label={'Editar: ' + x.nombre}
          sx={{ flex: 1, minWidth: 0, minHeight: 44, display: 'grid', justifyItems: 'start', justifyContent: 'stretch', alignContent: 'center', textAlign: 'left', font: 'inherit', color: 'text.primary', borderRadius: ESQUINA.chico }}>
          <Box component="b" sx={{ maxWidth: '100%', fontSize: TAMANO.base, overflowWrap: 'anywhere', textDecoration: hecha ? 'line-through' : 'none', color: hecha ? 'text.secondary' : 'text.primary' }}>
            {x.importante && !hecha ? '⭐ ' : ''}{x.nombre}
          </Box>
          <Box component="small" sx={{ maxWidth: '100%', fontSize: TAMANO.chica, color: hecha ? 'text.secondary' : COLOR[c?.tipo || ''] || 'text.secondary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{linea}</Box>
        </ButtonBase>
        {!hecha && !haciendo ? (
          <Button color="primary" data-accion="tarea-haciendo" data-id={x.id} data-t="tarea-empezar"
            aria-label={'La estoy haciendo: ' + x.nombre} title="La estoy haciendo" sx={REDONDO}>▶</Button>
        ) : null}
        <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary', fontSize: TAMANO.mini, flex: 'none' }}>{abierta ? '▾' : '▸'}</Box>
      </Box>
      {abierta ? <Editor x={x} i={i} etiquetas={etiquetas} /> : null}
    </Box>
  );
}

// Dentro de una etiqueta propia: cambiarle el nombre o borrarla (sus tareas vuelven a Por hacer)
function EditarEtiqueta({ t }: { t: EtiquetaTarea }) {
  return (
    <Box data-t="etiqueta-editor" sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'end', mt: '12px' }}>
      <Box sx={{ flex: '1 1 180px', minWidth: 0, maxWidth: 320 }}>
        <Campo key={t.id} etiqueta="Nombre de la etiqueta" id="etiqueta-nombre" maxLength={LARGO_ETIQUETA} data-cambio="etiqueta-nombre" data-id={t.id} defaultValue={t.nombre} />
      </Box>
      <BotonBorrar data-accion="etiqueta-borrar" data-id={t.id}>🗑 Borrar etiqueta</BotonBorrar>
    </Box>
  );
}

export function Tareas({ estado }: { estado: { recordatorios: { lista: Tarea[]; etiquetasTareas?: EtiquetaTarea[] } } }) {
  const [elegida, ponerVista] = useState('pendientes'), [abierta, ponerAbierta] = useState<string | null>(null);
  const [texto, ponerTexto] = useState(''), [fecha, ponerFecha] = useState('');
  const [creando, ponerCreando] = useState(false), [nombre, ponerNombre] = useState('');
  const lista = estado.recordatorios.lista, etiquetas = estado.recordatorios.etiquetasTareas || [];
  const { pendientes, haciendo, propias, hechas } = tareasDe(lista, iso(), etiquetas as never[]) as unknown as TareasPorEstado, res = resumenTareas(lista) as ResumenTareas;
  // Si la etiqueta elegida ya no está (se borró aquí o en otro equipo), se ve Por hacer
  const propia = etiquetas.find((t) => t.id === elegida), vista = propia || ['haciendo', 'hechas'].includes(elegida) ? elegida : 'pendientes';
  const crearEtiqueta = () => {
    const sirve = !(nombreEtiqueta(nombre, etiquetas) as { error?: string }).error, id = 'et' + Date.now().toString(36);
    accion('etiqueta-crear', { id, nombre });
    if (sirve) { ponerNombre(''); ponerCreando(false); ponerAbierta(null); ponerVista(id); }
  };
  // Lo que se agrega estando en una etiqueta propia queda en ella
  const crear = () => { accion('tarea-crear', { texto, fecha, etiqueta: propia ? propia.id : '' }); if (texto.trim()) { ponerTexto(''); ponerFecha(''); } };
  const filas = (propia ? propias[propia.id] : vista === 'hechas' ? hechas : vista === 'haciendo' ? haciendo : pendientes);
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
        opciones={[['pendientes', 'Por hacer (' + pendientes.length + ')'], ['haciendo', 'Haciéndolo (' + haciendo.length + ')'],
          ...etiquetas.map((t) => [t.id, t.nombre + ' (' + propias[t.id].length + ')'] as [string, string]), ['hechas', 'Hechas (' + hechas.length + ')'], ['nueva', '＋ Etiqueta']]}
        alElegir={(k) => { if (k === 'nueva') { ponerCreando(!creando); return; } ponerVista(k); ponerAbierta(null); }} datos={(k) => ({ 'data-t': 'tareas-' + k })} sx={{ mb: '8px' }} />
      {creando ? (
        <Box component="form" data-t="etiqueta-nueva" onSubmit={(ev) => { ev.preventDefault(); crearEtiqueta(); }}
          sx={{ display: 'flex', gap: '8px', alignItems: 'end', mb: '12px', maxWidth: 480 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Campo etiqueta="Nueva etiqueta" id="etiqueta-texto" autoFocus maxLength={LARGO_ETIQUETA} placeholder="Ej.: Esperando respuesta" value={nombre} enterKeyHint="done" onChange={(ev) => ponerNombre(ev.target.value)}
              onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); crearEtiqueta(); } }} />
          </Box>
          <Button type="submit" data-t="etiqueta-crear" sx={{ minHeight: 44, flex: 'none' }}>Crear</Button>
        </Box>
      ) : null}
      {vista !== 'hechas' && detalle ? <Corta>{detalle}</Corta> : null}
      {filas.length ? (
        <Box component="ul" sx={{ p: 0, m: '8px 0 0', display: 'grid', gap: '6px' }}>
          {filas.map((t) => <FilaTarea key={t.x.id} x={t.x} i={t.i} c={t.c} h={t.h} etiquetas={etiquetas} abierta={abierta === t.x.id} abrir={abrir(t.x.id)} />)}
        </Box>
      ) : propia
        ? <Vacio icono="🏷️">Nada en {propia.nombre}. Escribe arriba, o toca el nombre de una tarea y pásala aquí.</Vacio>
        : vista === 'hechas'
        ? <Vacio icono="🗂️">Aún no has terminado ninguna. Las que marques con ○ quedan aquí.</Vacio>
        : vista === 'haciendo'
          ? <Vacio icono="🔨">Nada a medias. En Por hacer, toca ▶ en la tarea.</Vacio>
          : <Vacio icono="🎉">Nada por hacer. Escribe arriba o desde ＋ Anotar rápido.</Vacio>}
      {vista === 'hechas' && hechas.length ? <Box sx={{ mt: '12px' }}><BotonBorrar data-accion="tarea-borrar-hechas">🗑 Borrar las hechas ({hechas.length})</BotonBorrar></Box> : null}
      {propia ? <EditarEtiqueta t={propia} /> : null}
      <Corta><Box component="span" sx={{ display: 'block', mt: '12px', overflowWrap: 'anywhere' }}>Toca ▶ para marcar que la estás haciendo. Toca el nombre para cambiar el nombre, la fecha o la nota, o pasarla a otra etiqueta. Con fecha, ese día te sale arriba en toda la app. El círculo la da por hecha.</Box></Corta>
    </Box>
  );
}
