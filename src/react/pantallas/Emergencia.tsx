// 🆘 Si me pasa algo (🧭 Vida adulta → Emergencia): el formulario y compartir. Se guarda solo en este equipo (src/emergencia.js)
import { TAMANO } from '../tema';
import { useState } from 'react';
import { Box, Button, FormControl, FormLabel, OutlinedInput } from '@mui/material';
import { toast, copiarTexto } from '../../ui.js';
import { CAMPOS, leerEmergencia, ponerEmergencia, llenos, textoEmergencia } from '../../emergencia.js';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;

export function Emergencia({ vista }: { vista: string }) {
  const [d, ponerD] = useState<Record<string, string>>(() => leerEmergencia());
  const n = llenos(d) as number;
  const guardarCampo = (k: string, v: string) => { if ((d[k] || '') !== v.trim()) { ponerD({ ...ponerEmergencia(k, v) }); toast('🆘 Guardado en este celular'); } };
  const compartir = async () => {
    const t = textoEmergencia(d) as string;
    if (!t) { toast('Primero llena algún dato'); return; }
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (err: Fin) { if (err && err.name === 'AbortError') return; } }
    copiarTexto(t, '📋 Copiado: pégalo en WhatsApp');
  };
  return (
    <TarjetaPlegable vista={vista} clave="🆘 Mis datos de emergencia" titulo="🆘 Mis datos de emergencia"
      lado={<Box component="span" sx={{ flex: 'none', fontSize: TAMANO.chica, fontWeight: 700, color: 'text.secondary', whiteSpace: 'nowrap' }}>{n}/{CAMPOS.length}</Box>}>
      <Box data-t="emergencia" sx={{ display: 'grid', gap: '10px' }}>
        <Nota sx={{ m: 0 }}>🔒 Se guarda solo en este celular: no se sube a la nube ni pasa a tus otros equipos. Cada campo se guarda al salir de él.</Nota>
        {(CAMPOS as [string, string, string, boolean][]).map(([id, etiqueta, ejemplo, largo]) => (
          <FormControl key={id} fullWidth>
            <FormLabel htmlFor={'em-' + id} sx={{ fontSize: TAMANO.nota, mb: '4px' }}>{etiqueta}</FormLabel>
            <OutlinedInput id={'em-' + id} fullWidth multiline={largo} minRows={largo ? 2 : undefined} defaultValue={d[id] || ''} placeholder={ejemplo}
              inputProps={{ maxLength: 500, autoComplete: 'off' }} onBlur={(ev) => guardarCampo(id, ev.target.value)} />
          </FormControl>
        ))}
        <Button fullWidth data-t="emergencia-compartir" onClick={compartir} sx={{ minHeight: 44 }}>📤 Compartir (WhatsApp)</Button>
        <Nota sx={{ m: 0 }}>Mándaselo a tu contacto de emergencia y copia lo de salud en la ficha médica del celular. Si cambias de celular, vuelve a llenarlo.</Nota>
      </Box>
    </TarjetaPlegable>
  );
}
