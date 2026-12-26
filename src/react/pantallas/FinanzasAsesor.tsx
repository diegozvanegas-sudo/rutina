// 🧑‍💼 Asesor: el prompt del asesor financiero personal con tus datos de Finanzas (3 meses, deudas, ahorros, patrimonio) y tu perfil.
// Eliges el tema (plan completo o una de las 6 opciones), lo copias o lo compartes, o con la clave de 🌱 Mi vida → IA preguntas aquí.
// El texto lo arma src/asesor.js; lo que eliges se guarda en finanzas.asesor.
import { useState } from 'react';
import { Box, Button, Card } from '@mui/material';
import { e, guardar } from '../../estado.js';
import { iso } from '../../fechas.js';
import { promptAsesor, opcionesAsesor, instruccionesAsesor, INSTRUCCIONES_ASESOR, TEMAS_ASESOR, RIESGOS } from '../../asesor.js';
import { copiarTexto, toast } from '../../ui.js';
import { claveIA, pedirRevisionIA, vinoGuardada, AVISO_GUARDADA } from '../../ia';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Desplegable } from '../ui/Desplegable';
import { Campo, CampoLargo } from '../ui/Campo';
import { Nota } from '../ui/Textos';
import { Opciones } from '../ui/Varios';
import { FILA } from './finanzasPiezas';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const VISTA = 'finanzas';
const SISTEMA = 'Eres un asesor financiero personal profesional. Respondes en español de Colombia, sencillo y honesto, sin halagos. Usa títulos cortos, tablas y listas. ' +
  'Haz las cuentas con los datos que te dan, no inventes cifras ni rendimientos y no prometas ganancias.';
const TEXTO = { width: '100%', boxSizing: 'border-box', whiteSpace: 'pre-wrap', font: '13px/1.5 ui-monospace, Consolas, monospace', bgcolor: 'background.default', color: 'text.primary', border: '1px solid', borderColor: 'divider', borderRadius: ESQUINA.campo, p: '10px' } as const;
const TEMA: Record<string, { icono: string; nombre: string }> = TEMAS_ASESOR;
const TEMAS = Object.entries(TEMAS_ASESOR).map(([k, t]) => [k, t.icono + ' ' + t.nombre]) as [string, string][];
const OPC_RIESGO = Object.entries(RIESGOS).map(([k, v]) => [k, v.split(' (')[0]]) as [string, string][];

const ajustes = (): Fin => (e().finanzas.asesor ??= {});
function poner(k: string, v: unknown) {
  const a = ajustes();
  if (v === '' || v == null) delete a[k]; else a[k] = v;
  guardar();
}
// Un campo de texto que guarda al salir
const alSalir = (k: string, antes: string) => (ev: { currentTarget: { value: string } }) => { const v = ev.currentTarget.value.trim(); if (v !== antes) poner(k, v); };

export function asesor(f: Fin) {
  return <Asesor f={f} />;
}

function Asesor({ f }: { f: Fin }) {
  const hoy = iso(), op = opcionesAsesor(f), r = promptAsesor(f, hoy, op) as Fin, clave = claveIA(), ultima = f.asesor && f.asesor.ultima;
  const propias = !!(f.asesor && f.asesor.instrucciones && f.asesor.instrucciones.trim());
  const [pidiendo, ponerPidiendo] = useState(false), [error, ponerError] = useState('');
  const copiar = () => copiarTexto(r.texto, 'Prompt copiado: pégalo en Claude o en la IA que uses');
  const compartir = async () => {
    if (navigator.share) { try { await navigator.share({ text: r.texto }); return; } catch (err: Fin) { if (err && err.name === 'AbortError') return; } }
    copiar();
  };
  const preguntar = async () => {
    ponerError(''); ponerPidiendo(true);
    try { poner('ultima', { tema: op.tema, fecha: hoy, texto: await pedirRevisionIA(r.texto, clave, SISTEMA, 'asesor') }); toast(vinoGuardada() ? AVISO_GUARDADA : '✓ Respuesta lista'); } catch (err: Fin) { ponerError(err.message || String(err)); }
    ponerPidiendo(false);
  };
  return (
    <>
      <Card component="section" data-t="asesor">
        <Box component="h2" sx={{ m: '0 0 4px', fontSize: TAMANO.destacado }}>🧑‍💼 Tu asesor financiero</Box>
        <Nota>Un asesor que te enseña y te arma un plan con cantidades, porcentajes y plazos, usando tus datos reales de Finanzas (últimos 3 meses, deudas, ahorros y patrimonio). Sin tu nombre ni tu correo.</Nota>
        <Nota sx={{ mb: '4px' }}><b>¿En qué te ayudo?</b></Nota>
        <Opciones nombre="Tema del asesor" opciones={TEMAS} activa={op.tema} alElegir={(t) => poner('tema', t === 'todo' ? null : t)} chica envolver />
        <Nota sx={{ mt: '8px' }}>{r.meses ? r.meses + (r.meses === 1 ? ' mes' : ' meses') + ' con datos' : 'Sin meses con datos'} · {r.texto.length.toLocaleString('es-CO')} caracteres</Nota>
        {r.faltan.length > 0 && <Nota data-t="asesor-faltan" sx={{ color: tokens.rojoSuave }}>Falta: {r.faltan.join(', ')}. La IA te lo va a preguntar; completa tu perfil abajo para que no tenga que hacerlo.</Nota>}
        <Box sx={{ display: 'grid', gap: '8px', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <Button size="large" data-t="asesor-copiar" onClick={copiar}>📋 Copiar el prompt</Button>
          <Button size="large" color="secondary" onClick={compartir}>📤 Compartir</Button>
        </Box>
        <Desplegable perezoso titulo="👁 Ver el prompt completo">
          <Box component="textarea" data-t="asesor-texto" readOnly rows={14} value={r.texto} aria-label="Prompt del asesor" sx={TEXTO} />
        </Desplegable>
      </Card>

      <TarjetaPlegable vista={VISTA} clave="🧑‍💼 Tu perfil" titulo="🙋 Tu perfil para el asesor">
        <Nota sx={{ mt: 0 }}>Queda guardado y va en el prompt. Con esto la IA no tiene que adivinar.</Nota>
        <Nota sx={{ mb: '4px' }}><b>Riesgo que aceptas</b></Nota>
        <Opciones nombre="Perfil de riesgo" opciones={OPC_RIESGO} activa={op.riesgo || null} alElegir={(k) => poner('riesgo', k === op.riesgo ? null : k)} chica envolver />
        <Box sx={{ mt: '10px', display: 'grid', gap: '8px' }}>
          <Campo etiqueta="🎂 Edad" inputMode="numeric" defaultValue={op.edad} data-t="asesor-edad" onBlur={alSalir('edad', op.edad)} />
          <CampoLargo etiqueta="⏱ Meta a corto plazo (menos de 1 año)" filas={2} defaultValue={op.corto} placeholder="Ej.: fondo de emergencia de 3 meses" data-t="asesor-corto" onBlur={alSalir('corto', op.corto)} />
          <CampoLargo etiqueta="📆 Meta a mediano plazo (1 a 5 años)" filas={2} defaultValue={op.mediano} placeholder="Ej.: cero deudas y cuota inicial de un carro" onBlur={alSalir('mediano', op.mediano)} />
          <CampoLargo etiqueta="🏔 Meta a largo plazo (más de 5 años)" filas={2} defaultValue={op.largo} placeholder="Ej.: casa propia, pensión voluntaria" onBlur={alSalir('largo', op.largo)} />
          <CampoLargo etiqueta="💬 Algo más que deba saber (opcional)" filas={2} defaultValue={op.notas} placeholder="Ej.: ingresos variables, personas a cargo, ya tengo un CDT" onBlur={alSalir('notas', op.notas)} />
        </Box>
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🧑‍💼 Preguntar aquí" titulo="✨ Preguntarle aquí a Claude">
        {clave ? <>
          <Nota sx={{ mt: 0 }}>Manda el prompt de «{TEMA[op.tema].nombre}» con tu clave de Anthropic (gasta saldo de tu cuenta) y guarda la respuesta aquí. Para seguir conversando, copia el prompt y pégalo en Claude.</Nota>
          <Button size="large" disabled={pidiendo} data-t="asesor-ia" onClick={preguntar}>{pidiendo ? 'Pensando… (puede tardar un minuto)' : '✨ Preguntar: ' + TEMA[op.tema].nombre}</Button>
        </> : <Nota sx={{ mt: 0 }}>Para preguntar sin salir de la app, conecta tu clave en <a href="#vida">🌱 Mi vida</a> → 🤖 IA. Sin clave, copia el prompt y pégalo en Claude.</Nota>}
        {error && <Nota sx={{ color: tokens.rojoSuave }}>{error}</Nota>}
        {ultima && (
          <Box sx={{ mt: '10px' }}>
            <Nota><b>Última respuesta:</b> {(TEMA[ultima.tema] || TEMA.todo).nombre}, del {ultima.fecha}</Nota>
            <Box data-t="asesor-respuesta" sx={{ ...TEXTO, font: '14px/1.55 inherit', maxHeight: 480, overflowY: 'auto' }}>{ultima.texto}</Box>
            <Box sx={{ ...FILA, justifyContent: 'flex-start', mt: '8px' }}>
              <Button color="secondary" onClick={() => copiarTexto(ultima.texto, 'Respuesta copiada')}>📋 Copiar</Button>
              <Button color="secondary" onClick={() => poner('ultima', null)}>🗑 Borrar</Button>
            </Box>
          </Box>
        )}
      </TarjetaPlegable>

      <TarjetaPlegable vista={VISTA} clave="🧑‍💼 Instrucciones" titulo="⚙️ Instrucciones del asesor">
        <CampoLargo key={propias ? 'p' : 'd'} etiqueta={'📝 Instrucciones para la IA' + (propias ? ' (las tuyas)' : ' (las de siempre)')} filas={12} defaultValue={instruccionesAsesor(f)}
          data-t="asesor-instrucciones"
          onBlur={(ev) => { const v = ev.currentTarget.value.trim(); if (v === INSTRUCCIONES_ASESOR.trim() || !v) { if (propias) { poner('instrucciones', null); toast('Instrucciones de siempre'); } } else if (v !== instruccionesAsesor(f).trim()) { poner('instrucciones', v); toast('✓ Instrucciones guardadas'); } }} />
        {propias && <Button color="secondary" sx={{ mt: '8px' }} onClick={() => { poner('instrucciones', null); toast('Instrucciones de siempre'); }}>↺ Volver a las de siempre</Button>}
      </TarjetaPlegable>
    </>
  );
}
