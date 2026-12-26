// 🏅 Tu perfil de deportista (📈 Progreso): lo que el análisis necesita saber de ti y no sale de lo que anotas cada día.
// Se guarda en e().config.deportista (la estatura, en dieta.config, donde ya estaba). Acción 'dep-poner' (src/vistas/gym.js).
import { TAMANO } from '../tema';
import { useState } from 'react';
import { Box, Chip } from '@mui/material';
import { OBJETIVOS, LUGARES } from '../../contexto.js';
import { accion } from '../acciones';
import { Campo } from '../ui/Campo';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const SEXOS: Record<string, string> = { H: 'Hombre', M: 'Mujer' };
const ETIQUETA = { flexBasis: '100%', fontSize: TAMANO.nota, color: 'text.secondary' };

function Elegir({ k, nombre, opciones, activa }: { k: string; nombre: string; opciones: Record<string, string>; activa?: string }) {
  return (
    <Box role="group" aria-label={nombre} sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
      <Box component="span" sx={ETIQUETA}>{nombre}</Box>
      {Object.entries(opciones).map(([v, t]) => { const si = activa === v; return <Chip key={v} clickable aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'} label={t} onClick={() => accion('dep-poner', { k, v })} sx={{ minHeight: 40 }} />; })}
    </Box>
  );
}

export function PerfilDeportista({ e }: { e: Fin }) {
  const d = (e.config || {}).deportista || {}, estatura = ((e.dieta || {}).config || {}).estatura;
  const llenos = [d.objetivo, d.lugar, d.sexo, d.nacimiento, d.experiencia != null && d.experiencia !== '' ? 1 : null, estatura, d.lesiones != null ? 1 : null].filter((x) => x != null && x !== '').length;
  // Cerrada si al abrir la pantalla ya estaba completo (no se cierra sola al llenar el último dato)
  const [completoAlAbrir] = useState(llenos === 7);
  return (
    <TarjetaPlegable cerradaAlInicio={completoAlAbrir} vista="progreso" clave="perfil-deportista" titulo="🏅 Tu perfil de deportista"
      lado={<Box component="small" data-t="perfil-llenos" sx={{ color: llenos === 7 ? 'text.secondary' : 'warning.main' }}>{llenos} de 7</Box>} sx={{ mb: '14px' }}>
      <Box data-t="perfil" sx={{ display: 'grid', gap: '12px' }}>
        <Box sx={{ color: 'text.secondary', fontSize: TAMANO.nota }}>Con esto el motor y el texto para Claude no adivinan: tu objetivo, desde cuándo entrenas y qué lesiones cuidar.</Box>
        <Elegir k="objetivo" nombre="Mi objetivo principal" opciones={OBJETIVOS} activa={d.objetivo} />
        <Elegir k="lugar" nombre="Entreno en" opciones={LUGARES} activa={d.lugar} />
        <Elegir k="sexo" nombre="Sexo (para el gasto calórico)" opciones={SEXOS} activa={d.sexo} />
        <Box sx={{ display: 'grid', gap: '10px', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' } }}>
          <Campo etiqueta="Fecha de nacimiento" type="date" data-cambio="dep-poner" data-k="nacimiento" defaultValue={d.nacimiento || ''} />
          <Campo etiqueta="Años entrenando" inputMode="decimal" data-cambio="dep-poner" data-k="experiencia" defaultValue={d.experiencia != null ? String(d.experiencia).replace('.', ',') : ''} placeholder="Ej.: 3" />
          <Campo etiqueta="Estatura (cm)" inputMode="numeric" data-cambio="dep-poner" data-k="estatura" defaultValue={estatura || ''} placeholder="Ej.: 175" />
        </Box>
        <Campo etiqueta="Lesiones o zonas que cuidar" data-cambio="dep-poner" data-k="lesiones" defaultValue={d.lesiones === '' ? 'ninguna' : d.lesiones ?? ''} placeholder="Ej.: hombro derecho (o escribe «ninguna»)" />
      </Box>
    </TarjetaPlegable>
  );
}
