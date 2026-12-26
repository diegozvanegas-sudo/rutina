// 📖 Guía de la app: el mapa (las áreas y sus secciones, del menú de cada quien), cómo se conecta todo (diagramas de flujo),
// un día con la app, cada sección con lo que puedes hacer, tus datos (equipo ⇄ nube), los roles y los atajos.
// Solo muestra las secciones que la persona puede ver. El contenido está en src/guia.js
import { useState, type ReactNode } from 'react';
import { Box, ButtonBase, Card, Chip, Link } from '@mui/material';
import { SECCIONES, GRUPOS, grupoDe, enOrden } from '../../orden.js';
import { ve } from '../../permisos.js';
import { SECCION, FLUJOS, DIA, DATOS, ROLES, ATAJOS } from '../../guia.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { usarEstado } from '../usarEstado';
import { TituloPantalla, Nota } from '../ui/Textos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
const PARTES: [string, string][] = [['mapa', '🗺️ Mapa'], ['conecta', '🔗 Cómo se conecta'], ['dia', '📅 Un día'], ['secciones', '📂 Cada sección'], ['datos', '☁️ Tus datos'], ['roles', '👥 Roles'], ['atajos', '💡 Atajos']];
let parteVista = 'mapa';
const CAJA = { p: '10px 12px', borderRadius: ESQUINA.boton, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default' };
const Titulo = ({ children }: { children: ReactNode }) => <Box component="h2" sx={{ m: '0 0 10px', fontSize: TAMANO.destacado, fontWeight: 700 }}>{children}</Box>;

// Una caja de diagrama: icono grande, título y detalle
const Paso = ({ ic, t, d }: { ic: string; t: string; d: string }) => (
  <Box sx={{ ...CAJA, flex: 1, minWidth: 0, display: 'grid', justifyItems: 'center', textAlign: 'center', gap: '2px' }}>
    <Box component="span" aria-hidden="true" sx={{ fontSize: TAMANO.pantalla }}>{ic}</Box>
    <b>{t}</b>
    <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>{d}</Box>
  </Box>
);
// Flecha que apunta abajo en el celular y a la derecha en el computador
const Flecha = () => (
  <Box aria-hidden="true" sx={{ flex: 'none', alignSelf: 'center', color: 'primary.main', fontSize: TAMANO.cifraGrande, fontWeight: 800, transform: { xs: 'rotate(90deg)', sm: 'none' } }}>➜</Box>
);
function Flujo({ pasos }: { pasos: [string, string, string][] }) {
  return (
    <Box role="list" sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'stretch', gap: '6px' }}>
      {pasos.map(([ic, t, d], i) => (
        <Box key={t} sx={{ display: 'contents' }}>
          {i ? <Flecha /> : null}
          <Box role="listitem" sx={{ display: 'flex', flex: 1, minWidth: 0 }}><Paso ic={ic} t={t} d={d} /></Box>
        </Box>
      ))}
    </Box>
  );
}

// 🗺️ El mapa: cada área con sus secciones, en el orden y los grupos del menú de esta persona
function Mapa({ config, visibles }: { config: Fin; visibles: string[] }) {
  return (
    <Card component="section" sx={{ mb: '14px' }}>
      <Titulo>🗺️ El mapa de la app</Titulo>
      <Nota sx={{ mt: 0 }}>La app está ordenada por áreas de tu vida. Toca una sección para ir a ella.</Nota>
      <Box data-t="mapa" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: '10px' }}>
        {GRUPOS.map(([g, ic, nombre]) => {
          const ids = visibles.filter((id) => grupoDe(config, id) === g);
          if (!ids.length) return null;
          return (
            <Box key={g} sx={{ ...CAJA, borderTop: '4px solid', borderTopColor: 'primary.main' }}>
              <Box sx={{ fontWeight: 800, mb: '8px' }}>{ic} {nombre}</Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {ids.map((id) => <Chip key={id} component="a" href={'#' + id} clickable variant="outlined" label={(SECCIONES as Fin)[id][0] + ' ' + (SECCIONES as Fin)[id][1]} sx={{ minHeight: 36 }} />)}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Card>
  );
}

function Conecta() {
  return (
    <Card component="section" sx={{ mb: '14px', display: 'grid', gap: '16px' }}>
      <div>
        <Titulo>🔗 Cómo se conecta todo</Titulo>
        <Nota sx={{ m: 0 }}>Las secciones no van solas: lo que anotas en una cambia lo que te muestran las otras.</Nota>
      </div>
      {(FLUJOS as Fin[]).map((f) => (
        <Box key={f.titulo} data-t="flujo" sx={{ display: 'grid', gap: '8px' }}>
          <b>{f.titulo}</b>
          <Flujo pasos={f.pasos} />
        </Box>
      ))}
    </Card>
  );
}

function UnDia() {
  return (
    <Card component="section" sx={{ mb: '14px' }}>
      <Titulo>📅 Un día con la app</Titulo>
      <Box component="ol" data-t="dia" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid' }}>
        {(DIA as [string, string, string, string][]).map(([ic, t, d, ir], i) => (
          <Box component="li" key={t} sx={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: '10px' }}>
            {/* La línea de tiempo: el icono en un círculo y la raya hasta el siguiente */}
            <Box sx={{ display: 'grid', justifyItems: 'center', gridTemplateRows: '40px 1fr' }}>
              <Box aria-hidden="true" sx={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: tokens.surface2, border: '2px solid', borderColor: 'primary.main', fontSize: TAMANO.cifra }}>{ic}</Box>
              {i < DIA.length - 1 ? <Box sx={{ width: '2px', bgcolor: 'divider', minHeight: 16 }} /> : null}
            </Box>
            <Box sx={{ pb: '14px', pt: '8px' }}>
              <b>{t}</b>
              <Box sx={{ color: 'text.secondary', fontSize: TAMANO.nota, mt: '2px' }}>{d} <Link href={ir} sx={{ whiteSpace: 'nowrap' }}>Ir →</Link></Box>
            </Box>
          </Box>
        ))}
      </Box>
    </Card>
  );
}

// 📂 Cada sección, por área: una fila que se abre con lo que puedes hacer
function Secciones({ config, visibles }: { config: Fin; visibles: string[] }) {
  const [abierta, poner] = useState<string | null>(null);
  return (
    <Card component="section" sx={{ mb: '14px' }}>
      <Titulo>📂 Cada sección</Titulo>
      <Nota sx={{ mt: 0 }}>Toca una para ver todo lo que puedes hacer en ella.</Nota>
      {GRUPOS.map(([g, ic, nombre]) => {
        const ids = visibles.filter((id) => grupoDe(config, id) === g && (SECCION as Fin)[id]);
        if (!ids.length) return null;
        return (
          <Box key={g} sx={{ mb: '10px' }}>
            <Box sx={{ fontSize: TAMANO.chica, fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.04em', m: '8px 0 2px' }}>{ic} {nombre}</Box>
            {ids.map((id) => {
              const s = (SECCION as Fin)[id], [icono, titulo] = (SECCIONES as Fin)[id], si = abierta === id;
              return (
                <Box key={id} data-t="seccion-guia" data-id={id} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
                  <ButtonBase aria-expanded={si} onClick={() => poner(si ? null : id)}
                    sx={{ display: 'flex', width: '100%', justifyContent: 'flex-start', alignItems: 'center', gap: '10px', minHeight: 52, py: '6px', font: 'inherit', color: 'text.primary', textAlign: 'left', borderRadius: ESQUINA.chico, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
                    <Box component="span" aria-hidden="true" sx={{ flex: 'none', width: 30, fontSize: TAMANO.cifraGrande, textAlign: 'center' }}>{icono}</Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ fontWeight: 700 }}>{titulo}</Box>
                      <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.chica }}>{s.para}</Box>
                    </Box>
                    <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary' }}>{si ? '▾' : '▸'}</Box>
                  </ButtonBase>
                  {si ? (
                    <Box sx={{ p: '0 0 12px 40px', display: 'grid', gap: '8px' }}>
                      <Box component="ul" sx={{ m: 0, pl: '18px', display: 'grid', gap: '4px', fontSize: TAMANO.media }}>{(s.puedes as string[]).map((x) => <li key={x}>{x}</li>)}</Box>
                      <Link href={'#' + id} sx={{ fontWeight: 700 }}>Abrir {titulo} →</Link>
                    </Box>
                  ) : null}
                </Box>
              );
            })}
          </Box>
        );
      })}
    </Card>
  );
}

function Datos() {
  return (
    <Card component="section" sx={{ mb: '14px', display: 'grid', gap: '12px' }}>
      <Titulo>☁️ Dónde están tus datos</Titulo>
      <Box data-t="datos" sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'stretch', gap: '6px' }}>
        <Paso ic="📱" t="Tu celular" d="Guarda todo y funciona sin internet" />
        <Box aria-hidden="true" sx={{ alignSelf: 'center', color: 'primary.main', fontSize: TAMANO.cifraGrande, fontWeight: 800, transform: { xs: 'rotate(90deg)', sm: 'none' } }}>⇄</Box>
        <Paso ic="☁️" t="La nube" d="Sincroniza, guarda historial y te protege de borrados" />
        <Box aria-hidden="true" sx={{ alignSelf: 'center', color: 'primary.main', fontSize: TAMANO.cifraGrande, fontWeight: 800, transform: { xs: 'rotate(90deg)', sm: 'none' } }}>⇄</Box>
        <Paso ic="💻" t="Tu computador" d="Lo mismo, al día" />
      </Box>
      <Box component="ul" sx={{ m: 0, pl: '20px', display: 'grid', gap: '6px', fontSize: TAMANO.media }}>{(DATOS as string[]).map((x) => <li key={x}>{x}</li>)}</Box>
    </Card>
  );
}

function Roles() {
  return (
    <Card component="section" sx={{ mb: '14px', display: 'grid', gap: '12px' }}>
      <Titulo>👥 Quién usa la app</Titulo>
      <Box data-t="roles" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '10px' }}>
        {(ROLES as [string, string, string][]).map(([ic, t, d]) => <Paso key={t} ic={ic} t={t} d={d} />)}
      </Box>
      <b>Entrenador y cliente</b>
      <Flujo pasos={[['🧑‍💼', 'El entrenador', 'Arma la rutina y las comidas en Clientes'], ['🔗', 'Comparte un código', 'El cliente se une en «Mi entrenador»'], ['📈', 'Seguimiento', 'El cliente manda su check-in y el entrenador lo ve en su Panel']]} />
    </Card>
  );
}

function Atajos() {
  return (
    <Card component="section" sx={{ mb: '14px' }}>
      <Titulo>💡 Para moverte rápido</Titulo>
      <Box data-t="atajos" sx={{ display: 'grid' }}>
        {(ATAJOS as [string, string, string][]).map(([ic, t, d]) => (
          <Box key={t} sx={{ display: 'flex', gap: '10px', py: '8px', borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box component="span" aria-hidden="true" sx={{ flex: 'none', width: 30, fontSize: TAMANO.cifraGrande, textAlign: 'center' }}>{ic}</Box>
            <span><b>{t}</b><Box component="span" sx={{ display: 'block', color: 'text.secondary', fontSize: TAMANO.nota }}>{d}</Box></span>
          </Box>
        ))}
      </Box>
    </Card>
  );
}

export default function Guia({ pestana }: { pestana?: string }) {
  const estado = usarEstado() as Fin;
  const [parte, ponerParte] = useState(() => { if (pestana && PARTES.some(([k]) => k === pestana)) parteVista = pestana; return parteVista; });
  const visibles = (enOrden(estado.config, 'menu') as string[]).filter((id) => ve('seccion', id));
  const elegir = (k: string) => { parteVista = k; ponerParte(k); };
  return (
    <>
      <TituloPantalla>Guía de la app</TituloPantalla>
      <Nota sx={{ mt: 0 }}>Todo lo que tiene Rutina, cómo se conecta y cómo sacarle provecho. Empieza por el mapa.</Nota>
      <Box role="group" aria-label="Parte de la guía" sx={{ display: 'flex', gap: '6px', flexWrap: { xs: 'nowrap', md: 'wrap' }, overflowX: { xs: 'auto', md: 'visible' }, pb: '8px', mb: '6px' }}>
        {PARTES.map(([k, t]) => <Chip key={k} clickable data-t="parte" data-id={k} aria-pressed={parte === k} color={parte === k ? 'primary' : 'default'} variant={parte === k ? 'filled' : 'outlined'} label={t} onClick={() => elegir(k)} sx={{ minHeight: 40, flex: 'none' }} />)}
      </Box>
      {parte === 'mapa' ? <Mapa config={estado.config} visibles={visibles} />
        : parte === 'conecta' ? <Conecta />
        : parte === 'dia' ? <UnDia />
        : parte === 'secciones' ? <Secciones config={estado.config} visibles={visibles} />
        : parte === 'datos' ? <Datos />
        : parte === 'roles' ? <Roles />
        : <Atajos />}
    </>
  );
}
