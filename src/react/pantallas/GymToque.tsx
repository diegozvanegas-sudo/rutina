// 👆 Gym en modo Directo: anotar una serie de un toque. Peso y reps ya vienen llenos (− y +, o se escriben) y tocar «¿Cuántas te
// quedaban?» guarda la serie y arranca el descanso. Las series hechas van en una línea y al tocar una se corrige o se borra.
// Aquí solo se pinta: las reglas están en src/gym-toque.js y se guarda con gym-toque, gym-corregir y gym-borrar-serie (vistas/gym.js)
import { useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, OutlinedInput } from '@mui/material';
import { ejecutar } from '../../ui.js';
import { numero, repsDe, rirDeSerie, formatoPeso } from '../../gym.js';
import { repsSugeridas, moverPeso } from '../../gym-toque.js';
import { textoPeso } from '../../anotar-serie.js';
import { accion } from '../acciones';
import { CampoSolo } from '../ui/Campo';
import { tokens, TAMANO, ESQUINA } from '../tema';

type Fin = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const enReserva = (v: number | null) => (v == null ? '—' : v === 4 ? '4+' : String(v));
const NUMERO = { textAlign: 'center', fontSize: TAMANO.pantalla, fontWeight: 800, padding: '10px 2px', minWidth: 0 } as const;

function Paso({ titulo, detalle, alMover, children }: { titulo: string; detalle?: string; alMover: (s: number) => void; children: ReactNode }) {
  const boton = (s: number, t: string, nombre: string) => (
    <ButtonBase aria-label={nombre + ' ' + titulo} onClick={() => alMover(s)}
      sx={{ height: 52, borderRadius: ESQUINA.boton, bgcolor: tokens.surface2, color: 'text.primary', fontSize: TAMANO.icono, fontWeight: 700, '&:active': { transform: 'scale(.95)' }, '&:hover': { bgcolor: tokens.line }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>{t}</ButtonBase>
  );
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '46px 52px minmax(0, 1fr) 52px', alignItems: 'center', gap: '8px' }}>
      <Box sx={{ fontSize: TAMANO.nota, lineHeight: 1.2 }}>{titulo}{detalle ? <Box component="small" sx={{ display: 'block', color: 'text.secondary', fontSize: TAMANO.mini }}>{detalle}</Box> : null}</Box>
      {boton(-1, '−', 'Bajar')}{children}{boton(1, '＋', 'Subir')}
    </Box>
  );
}

// activa: la fila donde va la serie que sigue. unidad, paso y tope: los del ejercicio. sug: el peso de hoy (src/peso-hoy.js)
export function GymToque({ clave, fila, reg, ult, sug, unidad, paso, tope, activa }: {
  clave: string; fila: Fin; reg: Fin; ult: Fin; sug: Fin; unidad: string; paso: number; tope: number | null; activa: boolean;
}) {
  const hechas = repsDe(reg.reps) as number[];
  const [texto, escribir] = useState<string | null>(null), [corrige, corregir] = useState<number | null>(null), [abierta, abrir] = useState(false);
  const escrito = numero(reg.peso) as number | null, base = escrito ?? (sug ? numero(sug.peso) : null) as number | null;
  // Un peso por encima de la máquina se anota en su tope (src/anotar-serie.js): se muestra así desde antes
  const peso = base != null && tope != null && !hechas.length ? Math.min(base, tope) : base;
  const editando = corrige != null && corrige < hechas.length, k = editando ? corrige as number : hechas.length;
  const reps = texto ?? textoPeso(editando ? hechas[k] : repsSugeridas({ fila, reg, ult, peso } as Fin));
  const anotando = editando || abierta || (activa && hechas.length < fila.series);
  const ponerPeso = (s: number) => (ejecutar as (n: string, el: Fin) => void)('peso', { value: textoPeso(moverPeso(peso, s, paso, tope as Fin)), dataset: { fila: clave } });
  const ponerReps = (s: number) => escribir(textoPeso(Math.max(1, (numero(reps) ?? fila.min ?? 1) + s)));
  const cerrar = () => { corregir(null); escribir(null); };
  const guardar = (v: number) => { if (editando) { accion('gym-corregir', { fila: clave, serie: k, reps, v }); cerrar(); } else accion('gym-toque', { fila: clave, reps, v }); };
  const actual = editando ? rirDeSerie(reg, k) : null;
  return (
    <Box data-t="toque" data-fila-toque={clave} sx={{ display: 'grid', gap: '10px', minWidth: 0 }}>
      {editando ? <Box data-t="toque-corrige" sx={{ fontWeight: 700, fontSize: TAMANO.nota, p: '8px 10px', borderRadius: ESQUINA.campo, bgcolor: tokens.amarilloFondo, color: 'warning.main' }}>✏️ Corrigiendo la serie {k + 1}</Box> : null}
      {anotando ? (
        <>
          {editando ? null : (
            <Paso titulo="Peso" detalle={unidad} alMover={ponerPeso}>
              <CampoSolo key={'p|' + (peso ?? '')} noVaciar aria-label={'Peso en ' + unidad} inputMode="decimal" enterKeyHint="done" data-cambio="peso" data-fila={clave} defaultValue={peso != null ? textoPeso(peso) : ''} placeholder="?" onFocus={(ev) => ev.target.select()} style={NUMERO} />
            </Paso>
          )}
          {!editando && hechas.length ? <Box data-t="toque-peso-todas" sx={{ fontSize: TAMANO.chica, color: 'text.secondary', mt: '-4px' }}>Si cambias el peso, cambia también en {hechas.length === 1 ? 'la serie ya hecha' : 'las ' + hechas.length + ' series ya hechas'}.</Box> : null}
          <Paso titulo="Reps" alMover={ponerReps}>
            <OutlinedInput fullWidth value={reps} onChange={(ev) => escribir(ev.target.value)} onFocus={(ev) => ev.target.select()} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); (ev.target as HTMLElement).blur(); } }}
              inputProps={{ 'aria-label': editando ? 'Reps de la serie ' + (k + 1) : 'Reps de esta serie', 'data-toque-reps': '', inputMode: 'decimal', enterKeyHint: 'done', autoComplete: 'off', style: NUMERO }} />
          </Paso>
          <Box role="group" data-t="toque-rir" aria-label="¿Cuántas te quedaban? Tocar guarda la serie">
            <Box sx={{ fontSize: TAMANO.nota, mb: '6px' }}><b>¿Cuántas te quedaban?</b> <Box component="span" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>Toca y guarda</Box></Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '6px' }}>
              {[0, 1, 2, 3, 4].map((v) => <Button key={v} aria-label={'Me quedaban ' + enReserva(v) + ': guardar'} variant={editando && actual !== v ? 'outlined' : 'contained'} onClick={() => guardar(v)} sx={{ minWidth: 0, minHeight: 56, p: 0, fontSize: TAMANO.cifra, fontWeight: 800 }}>{enReserva(v)}</Button>)}
            </Box>
          </Box>
          {editando ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <Button color="secondary" onClick={cerrar} sx={{ minHeight: 44 }}>Cancelar</Button>
              <Button color="secondary" data-t="toque-borrar" onClick={() => { accion('gym-borrar-serie', { fila: clave, serie: k }); cerrar(); }} sx={{ minHeight: 44, color: 'error.main' }}>Borrar serie</Button>
            </Box>
          ) : null}
        </>
      ) : null}
      {hechas.length && !editando ? (
        <Box sx={{ display: 'grid', gap: '6px' }}>
          {hechas.map((r, i) => (
            <ButtonBase key={i} data-t="toque-serie" aria-label={'Corregir la serie ' + (i + 1)} onClick={() => { corregir(i); escribir(null); }}
              sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px', width: '100%', minHeight: 44, p: '6px 10px', font: 'inherit', fontSize: TAMANO.nota, textAlign: 'left', color: 'text.primary', border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
              <Box component="span" sx={{ minWidth: 0 }}><Box component="b" sx={{ color: 'primary.main' }}>✓ Serie {i + 1}</Box> {escrito != null ? formatoPeso(escrito) + ' ' + unidad + ' × ' : ''}{textoPeso(r)}, {rirDeSerie(reg, i) == null ? 'sin «te quedaban»' : 'quedaban ' + enReserva(rirDeSerie(reg, i))}</Box>
              <Box component="span" aria-hidden="true" sx={{ flex: 'none' }}>✏️</Box>
            </ButtonBase>
          ))}
        </Box>
      ) : null}
      {!anotando ? <Button color="secondary" data-t="toque-otra" onClick={() => abrir(true)} sx={{ minHeight: 44 }}>{hechas.length >= fila.series ? '＋ Otra serie' : 'Anotar esta ahora'}</Button> : null}
    </Box>
  );
}
