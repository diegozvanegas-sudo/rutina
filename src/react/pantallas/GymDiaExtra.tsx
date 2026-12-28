// ＋ Día extra en el Gym: el formulario (repetir un día del plan o armar uno libre) y, ya dentro del día, cambiar sus
// ejercicios o quitarlo. Las reglas están en src/dia-extra.js y las acciones (extra-*) en src/vistas/gym.js
import { useState } from 'react';
import { Box, Button, Card, Chip, IconButton } from '@mui/material';
import { sesionesDeFecha } from '../../estado.js';
import { iso, sumarDias, diaSemana } from '../../fechas.js';
import { juegaEl } from '../../futbol.js';
import { avisosExtra, extraDe } from '../../dia-extra.js';
import { diasEnOrden, ejDeLinea } from '../../vistas/gym.js';
import { toast } from '../../ui.js';
import { accion } from '../acciones';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { Campo, CampoLista } from '../ui/Campo';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const DIAS = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const GRIS = { fontSize: TAMANO.nota, color: 'text.secondary', minWidth: 0, overflowWrap: 'anywhere' };
const FICHAS = { display: 'flex', flexWrap: 'wrap', gap: '6px', minWidth: 0 };
// Un nombre largo se parte dentro de la ficha en vez de salirse
const FICHA = { minHeight: 44, height: 'auto', maxWidth: '100%', '& .MuiChip-label': { whiteSpace: 'normal', overflowWrap: 'anywhere', py: '6px' } };
const esquema = (ej: Fin) => (ej.filas as Fin[]).map((f) => (f.tipo === 'Series' ? '' : f.tipo + ' ') + f.esquema).join(' · ');

// Los ejercicios de la rutina una sola vez (Pierna A y B comparten nombre), sin el core: ese ya sale al final de cada día
function tuyos(estado: Fin): Fin[] {
  const vistos = new Set<string>(), out: Fin[] = [];
  for (const d of diasEnOrden(estado.rutina) as Fin[]) for (const ej of d.ejercicios) if (!vistos.has(ej.nombre)) { vistos.add(ej.nombre); out.push(ej); }
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// Elegir uno que ya tienes o escribir uno nuevo en un renglón
function Escoger({ estado, ya, alElegir }: { estado: Fin; ya: string[]; alElegir: (ej: Fin) => void }) {
  const [n, otra] = useState(0), lista = tuyos(estado).filter((ej) => !ya.includes(ej.nombre));
  const linea = () => {
    const el = document.getElementById('extra-linea') as HTMLInputElement | null, ej = ejDeLinea(el && el.value) as Fin;
    if (!ej) { toast('Escríbelo así: press banca 4×6-8 pecho'); if (el) el.focus(); return; }
    if (el) el.value = '';
    alElegir(ej);
  };
  return (
    <>
      {lista.length ? (
        <CampoLista key={n + ya.join('|')} id="extra-tuyo" etiqueta="Agregar uno que ya tienes" defaultValue="" opciones={[['', 'Elige un ejercicio…'], ...lista.map((ej) => [ej.id, ej.nombre + (ej.musculo ? ' · ' + ej.musculo : '')] as [string, string])]}
          onChange={(ev) => { const ej = lista.find((x) => x.id === ev.currentTarget.value); if (ej) { alElegir(ej); otra(n + 1); } }} />
      ) : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) auto' }, gap: '8px', alignItems: 'end' }}>
        <Campo dePaso id="extra-linea" etiqueta="O escribe uno nuevo" placeholder="press banca 4×6-8 pecho" onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); linea(); } }} />
        <Button color="secondary" data-t="extra-linea-ok" onClick={linea} sx={{ minHeight: 44 }}>Agregar</Button>
      </Box>
    </>
  );
}

const Fila = ({ ej, alQuitar }: { ej: Fin; alQuitar: (() => void) | null }) => (
  <Box data-t="extra-ej" sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
    <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontSize: TAMANO.nota }}><b>{ej.nombre}</b> <Box component="span" sx={{ color: 'text.secondary' }}>{esquema(ej)}</Box></Box>
    {alQuitar ? <IconButton aria-label={'Quitar ' + ej.nombre} onClick={alQuitar} sx={{ width: 44, height: 44, flex: 'none', fontSize: TAMANO.base }}>✕</IconButton> : null}
  </Box>
);

export function DiaExtra({ estado }: { estado: Fin }) {
  const [abierto, abrir] = useState(false), [fecha, ponerFecha] = useState(iso() as string), [de, ponerDe] = useState<string | null>(null), [libres, ponerLibres] = useState<Fin[]>([]);
  const hoy = iso() as string, plan = (diasEnOrden(estado.rutina) as Fin[]).filter((d) => d.ejercicios.length);
  if (!abierto) return <Button color="secondary" data-t="dia-extra-abrir" onClick={() => { ponerFecha(hoy); ponerDe(null); ponerLibres([]); abrir(true); }} sx={{ minHeight: 44, mb: '10px' }}>＋ Día extra</Button>;
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i + 1 - (diaSemana(hoy) as number)) as string).filter((f) => f <= hoy);
  const libre = de === 'libre', base = plan.find((d) => d.id === de), lista: Fin[] = libre ? libres : base ? base.ejercicios : [], ocupado = !!extraDe(estado, fecha);
  const avisos = lista.length ? (avisosExtra as Fin)(estado, fecha, lista, { ayer: sesionesDeFecha(sumarDias(fecha, -1)), juega: (f: string) => juegaEl(estado.config, f) }) as string[] : [];
  const crear = () => {
    const el = document.getElementById('extra-nombre') as HTMLInputElement | null;
    accion('extra-crear', { fecha, de: base ? base.id : '', nombre: libre && el ? el.value : '', ejercicios: JSON.stringify(libre ? libres : []) });
    abrir(false);
  };
  return (
    <Card component="section" data-t="dia-extra" sx={{ mb: '14px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', borderColor: 'primary.main' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <Box component="h2" sx={{ m: 0, fontSize: TAMANO.destacado }}>＋ Día extra</Box>
        <IconButton aria-label="Cerrar día extra" onClick={() => abrir(false)} sx={{ width: 44, height: 44, fontSize: TAMANO.base }}>✕</IconButton>
      </Box>
      <Box sx={GRIS}>Vale solo para ese día: tu plan no cambia. Suma a tus series por músculo y a tu historial, pero no a los días del plan.</Box>
      <Box role="group" aria-label="Qué día" sx={FICHAS}>
        {fechas.map((f) => <Chip key={f} clickable aria-pressed={fecha === f} color={fecha === f ? 'primary' : 'default'} variant={fecha === f ? 'filled' : 'outlined'} label={f === hoy ? 'Hoy' : DIAS[diaSemana(f) as number] + ' ' + Number(f.slice(8))} onClick={() => ponerFecha(f)} sx={FICHA} />)}
      </Box>
      {ocupado ? <Box data-t="extra-ocupado" sx={GRIS}>Ese día ya tiene un extra. Ábrelo arriba para agregarle ejercicios.</Box> : <>
        <Box role="group" aria-label="Qué haces" sx={FICHAS}>
          {plan.map((d) => <Chip key={d.id} clickable aria-pressed={de === d.id} color={de === d.id ? 'primary' : 'default'} variant={de === d.id ? 'filled' : 'outlined'} label={'🔁 ' + d.nombre} onClick={() => ponerDe(d.id)} sx={FICHA} />)}
          <Chip clickable aria-pressed={libre} color={libre ? 'primary' : 'default'} variant={libre ? 'filled' : 'outlined'} label="✏️ Armar uno libre" onClick={() => ponerDe('libre')} sx={FICHA} />
        </Box>
        {base ? <Box sx={GRIS}>{base.ejercicios.length} {base.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}; después puedes quitar o agregar. Si es uno que te faltó esta semana, no crees un extra: ábrelo arriba y anótalo ahí, así cuenta en tu plan.</Box> : null}
        {libre ? <>
          <Campo id="extra-nombre" etiqueta="Nombre (opcional)" placeholder="Ej.: Brazo y hombro" maxLength={60} />
          {libres.map((ej, i) => <Fila key={ej.nombre} ej={ej} alQuitar={() => ponerLibres(libres.filter((_, k) => k !== i))} />)}
          <Escoger estado={estado} ya={libres.map((x) => x.nombre)} alElegir={(ej) => { if (libres.some((x) => x.nombre === ej.nombre)) toast('Ya está en la lista'); else ponerLibres([...libres, ej]); }} />
        </> : null}
        {avisos.map((t) => <Box key={t} data-t="extra-aviso" sx={{ p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.amarilloFondo, fontSize: TAMANO.nota, minWidth: 0, overflowWrap: 'anywhere' }}>{t}</Box>)}
        <Button data-t="extra-crear" disabled={!lista.length} onClick={crear} sx={{ minHeight: 48 }}>Crear el día extra</Button>
      </>}
    </Card>
  );
}

// Dentro del día: agregar, quitar ejercicios o quitar el día entero
export function EditarExtra({ d, estado }: { d: Fin; estado: Fin }) {
  if (!d.extra) return null;
  return (
    <TarjetaPlegable vista="gym" clave="✏️ Cambiar este día extra" titulo="✏️ Cambiar este día extra" cerradaAlInicio sx={{ mb: '14px' }}>
      <Box data-t="editar-extra" sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '8px' }}>
        <Box sx={GRIS}>Solo cambia este día, no tu plan.</Box>
        {(d.ejercicios as Fin[]).map((ej) => <Fila key={ej.id} ej={ej} alQuitar={d.ejercicios.length > 1 ? () => accion('extra-quitar-ej', { fecha: d.fecha, ej: ej.id }) : null} />)}
        <Escoger estado={estado} ya={(d.ejercicios as Fin[]).map((x) => x.nombre)} alElegir={(ej) => accion('extra-agregar', { fecha: d.fecha, ejercicio: JSON.stringify(ej) })} />
        <Button color="secondary" data-t="extra-quitar" onClick={() => accion('extra-quitar', { fecha: d.fecha })} sx={{ minHeight: 44, justifySelf: 'start' }}>🗑️ Quitar este día extra</Button>
      </Box>
    </TarjetaPlegable>
  );
}
