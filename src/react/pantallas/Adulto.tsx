// 🧭 Vida adulta: hogar, cocinar, casa, sin agotarte, no olvidar y compras (lo de las imágenes «Capturas que todo joven adulto
// debería tener»). Un tema a la vez; cada bloque es una tarjeta plegable: listas para marcar que se reinician solas (día, semana,
// mes), listas de «lo tengo» y consejos. React pinta; el contenido y lo guardado están en src/adulto.js
import { TAMANO, ESQUINA } from '../tema';
import { useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, Chip } from '@mui/material';
import { iso } from '../../fechas.js';
import { toast } from '../../ui.js';
import { iniciar } from '../../temporizador.js';
import { TEMAS, temaDe, marcasDe, hechos, marcar, avanceTema, basicosAlMercado } from '../../adulto.js';
import { accion } from '../acciones';
import { usarEstado } from '../usarEstado';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { MercadoPlan } from './MercadoPlan';
import { Emergencia } from './Emergencia';
import { TituloPantalla, Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const VISTA = 'adulto';
const CADA: Record<string, string> = { dia: 'hoy', semana: 'esta semana', mes: 'este mes', siempre: 'lo tengo' };
let temaVisto = 'hogar';

function Bloque({ b, estado, extra, siempre = 'lo tengo' }: { b: Fin; estado: Fin; extra?: ReactNode; siempre?: string }) {
  const hoy = iso(), m = marcasDe(b, hoy, estado) as Record<string, boolean>, n = b.cada ? hechos(b, hoy, estado) as number : 0, total = b.items.length;
  const lado = b.cada ? <Box component="span" sx={{ flex: 'none', fontSize: TAMANO.chica, fontWeight: 700, color: n === total ? 'success.main' : 'text.secondary', whiteSpace: 'nowrap' }}>{n}/{total} · {b.cada === 'siempre' ? siempre : CADA[b.cada]}</Box> : null;
  return (
    <TarjetaPlegable vista={VISTA} clave={b.id + ' ' + b.titulo} titulo={b.titulo} lado={lado} cerradaAlInicio={!b.cada || b.cada === 'siempre'}>
      <Box data-t="bloque" data-id={b.id} sx={{ display: 'grid' }}>
        {(b.items as Fin[]).map((x) => b.cada ? (
          <Box key={x.id} sx={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid', borderColor: 'divider' }}>
            <ButtonBase data-t="item" data-id={x.id} aria-pressed={!!m[x.id]} onClick={() => marcar(b.id, x.id)}
              sx={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: '10px', minHeight: 44, py: '6px', font: 'inherit', fontSize: TAMANO.media, color: m[x.id] ? 'text.secondary' : 'text.primary', textAlign: 'left', borderRadius: ESQUINA.chico, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
              <Box component="span" aria-hidden="true" sx={{ flex: 'none', width: 24, textAlign: 'center', fontSize: TAMANO.destacado }}>{m[x.id] ? '✅' : '⬜'}</Box>
              <Box component="span" sx={{ textDecoration: m[x.id] && b.cada !== 'siempre' ? 'line-through' : 'none' }}>{x.t}</Box>
            </ButtonBase>
            {x.ir ? <Button color="secondary" href={x.ir} sx={{ flex: 'none', minHeight: 40, fontSize: TAMANO.chica }}>{x.d} →</Button> : null}
          </Box>
        ) : (
          <Box key={x.id} component="span" sx={{ display: 'flex', gap: '8px', py: '5px', fontSize: TAMANO.media }}><span aria-hidden="true">•</span><span>{x.t}</span></Box>
        ))}
        {b.nota ? <Nota sx={{ m: '8px 0 0' }}>💡 {b.nota}</Nota> : null}
        {extra}
      </Box>
    </TarjetaPlegable>
  );
}

export default function Adulto({ pestana }: { pestana?: string }) {
  const estado = usarEstado() as Fin, hoy = iso();
  const [tema, ponerTema] = useState(() => { if (pestana && TEMAS.some((t) => t.id === pestana)) temaVisto = pestana; return temaVisto; });
  const t = temaDe(tema) as Fin;
  const elegir = (id: string) => { temaVisto = id; ponerTema(id); };
  return (
    <>
      <TituloPantalla>Vida adulta</TituloPantalla>
      <Box role="group" aria-label="Tema" sx={{ display: 'flex', gap: '6px', flexWrap: { xs: 'nowrap', md: 'wrap' }, overflowX: { xs: 'auto', md: 'visible' }, pb: '8px', mb: '6px' }}>
        {(TEMAS as Fin[]).map((x) => {
          const si = tema === x.id, a = avanceTema(x, hoy, estado) as Fin;
          return <Chip key={x.id} clickable data-t="tema" data-id={x.id} aria-pressed={si} color={si ? 'primary' : 'default'} variant={si ? 'filled' : 'outlined'}
            label={x.icono + ' ' + x.nombre + (a.total ? ' ' + a.hechas + '/' + a.total : '')} onClick={() => elegir(x.id)} sx={{ minHeight: 40, flex: 'none' }} />;
        })}
      </Box>
      <Nota sx={{ mt: 0 }}>{t.intro}</Nota>

      {t.id === 'hogar' ? <Button fullWidth color="secondary" data-t="a-recordatorios" onClick={() => accion('rec-hogar')} sx={{ mb: '14px', minHeight: 44 }}>🔔 Que me lo recuerde (agrega la rutina a Recordatorios)</Button> : null}
      {t.id === 'energia' ? <Button fullWidth color="secondary" data-t="pomodoro" onClick={() => { iniciar('adulto', 25 * 60, '🍅 Pomodoro'); toast('🍅 25 minutos de enfoque: el celular lejos'); }} sx={{ mb: '14px', minHeight: 44 }}>🍅 Empezar un pomodoro (25 min)</Button> : null}

      {t.id === 'compras' ? <MercadoPlan vista={VISTA} estado={estado} /> : null}
      {t.id === 'emergencia' ? <Emergencia vista={VISTA} /> : null}
      {(t.bloques as Fin[]).map((b) => <Bloque key={b.id} b={b} estado={estado} extra={b.id === 'pb' ? alMercado : null} siempre={t.id === 'trucos' ? 'ya lo hago' : 'lo tengo'} />)}
    </>
  );
}

const alMercado = (
      <Button fullWidth data-t="al-mercado" onClick={() => {
        const n = (basicosAlMercado(iso()) as Fin[]).length;
        toast(n ? '🛒 ' + n + ' básico' + (n > 1 ? 's' : '') + ' a la lista del mercado' : 'Tienes todos los básicos (o ya están en la lista)');
      }} sx={{ mt: '10px', minHeight: 44 }}>🛒 Pasar los que no tengo a la lista del mercado</Button>
);
