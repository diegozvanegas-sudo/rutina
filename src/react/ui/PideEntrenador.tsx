// 🧑‍🏫 A la cuenta cliente que todavía no tiene su rutina o sus comidas: qué pedirle a su entrenador y dónde le van a
// aparecer. Qué falta lo decide faltaDelEntrenador (src/coach.js); si no falta nada o no es cliente, no sale
import { Box, Button, Card } from '@mui/material';
import { faltaDelEntrenador, marcaDeMiEntrenador } from '../../coach.js';
import { esCuentaCliente } from '../../permisos.js';
import { TAMANO } from '../tema';
import { Nota } from './Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const TEXTOS = {
  rutina: { titulo: '🏋️ Aún no tienes rutina', cosa: 'tu rutina', suba: 'te suba la rutina', extra: '' },
  comidas: { titulo: '🥗 Aún no tienes tus comidas', cosa: 'tus comidas', suba: 'te suba el plan de comidas', extra: ' Las comidas que ves aquí son un ejemplo.' },
};

export function PideEntrenador({ e, que }: { e: Fin; que: 'rutina' | 'comidas' }) {
  const falta = esCuentaCliente() ? faltaDelEntrenador(e, que) as Fin : null;
  if (!falta) return null;
  const t = TEXTOS[que], quien = ((marcaDeMiEntrenador(e) as Fin) || {}).negocio || falta.entrenador || 'tu entrenador';
  return (
    <Card component="section" data-t="pide-entrenador" data-falta={falta.falta} sx={{ mb: '14px', borderColor: 'primary.main', display: 'grid', gap: '8px' }}>
      <Box component="h2" sx={{ m: 0, fontSize: TAMANO.destacado }}>{falta.falta === 'usar' ? '📬 Te llegó el plan con ' + t.cosa : t.titulo}</Box>
      <Nota sx={{ m: 0, overflowWrap: 'anywhere' }}>
        {falta.falta === 'usar' ? <>Lo mandó <b>{quien}</b>. Abre el plan y toca «✓ Usar este plan».</>
          : falta.falta === 'plan' ? <><b>Dile a {quien} que {t.suba}.</b> Apenas lo publique, te aparece aquí.{t.extra}</>
            : <><b>Dile a tu entrenador que {t.suba}</b> y que te dé su código. Escríbelo en 🧑‍🏫 Mi entrenador para conectarte con él.{t.extra}</>}
      </Nota>
      {falta.falta === 'plan' ? null : <Button href="#entrenador" sx={{ justifySelf: 'start', minHeight: 44 }}>{falta.falta === 'usar' ? 'Ver el plan →' : 'Poner el código →'}</Button>}
    </Card>
  );
}
