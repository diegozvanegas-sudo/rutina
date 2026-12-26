// 🔔 Recordatorios en tres pestañas: 📋 Resumen (cifras que filtran, 📅 próximos 7 días, lo que toca, la moto, 📊 cómo
// vas y el calendario), 🔧 Todos (filtros por estado, categoría y frecuencia; la lista; eventos y círculo cercano) y
// 🕘 Historial (todo lo hecho, omitido y pospuesto). Cada fila tiene su ✓ y lo demás en ⋯; ＋ Nuevo abre un panel.
// React pinta; las reglas están en src/recordatorios.js y las acciones en src/vistas/recordatorios.js (data-accion,
// que despacha main.js). Lo que está abierto (fila, pestaña, filtros) vive en vistas/recordatorios.js.
import { useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, Card, Chip } from '@mui/material';
import { iso, fechaCorta, fechaLarga, diasEntre, diaSemana } from '../../fechas.js';
import { ordenarEventos, AVISAR_DIAS } from '../../eventos.js';
import { recordatoriosAutomaticos, ritmoKm, kmActual, pesos } from '../../finanzas.js';
import {
  estadoRecordatorio, proximoRecordatorio, rachaRecordatorio, grupoDe, frecuenciaDe, ordenarRecordatorios, proximos7,
  historialRecordatorios, estadisticasRecordatorios, GRUPOS, FRECUENCIAS, notaParaCopiar, enlaceDeNota,
} from '../../recordatorios.js';
import { RELACIONES, estadoContacto, pendientesCirculo, cumplesCerca } from '../../vida.js';
import { ponerPestana } from '../../vistas/recordatorios.js';
import { tokens, TAMANO, ESQUINA } from '../tema';
import { usarEstado } from '../usarEstado';
import { accion } from '../acciones';
import { copiarTexto } from '../../ui.js';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Campo, CampoLargo, CampoLista, CampoSolo, DOS } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { TituloPantalla, Nota } from '../ui/Textos';
import { Opciones, Avance, Cifras } from '../ui/Varios';
import { Sparkline } from '../ui/Graficos';
import { Vacio } from '../ui/Vacio';
import {
  R, VISTA, FILA, REJILLA, OK, BARRA, horaBonita, Estado, TituloGrupo, Titulo, Corta, Interruptor, TextoOk, Borrar, BotonBorrar,
  ListaSimple, fila, Pestana, Pestanas, MenuMas, type Fin,
} from './recordatoriosPiezas';
import { PanelNuevo } from './recordatoriosNuevo';
import { Tareas } from './RecordatoriosTareas';
import { Tanqueos } from './RecordatoriosTanqueos';
import { esTarea, resumenTareas, tareasDe } from '../../tareas.js';

const DIAS = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const etiquetaDe = (estado: string) => (estado === 'pronto' || estado === 'vencido' || estado === 'al-dia' ? estado : estado === 'pendiente' ? 'pronto' : 'gris');
// «Toca ya» = lo de hoy (diarios) + lo vencido
const grupoEstado = (est: string) => (est === 'pendiente' || est === 'vencido' ? 'ya' : est);
const ENLACE = { p: 0, border: 0, bgcolor: 'transparent', color: 'info.main', font: 'inherit', textDecoration: 'underline', cursor: 'pointer', minHeight: 44 };

// ---------- 🔧 Una fila de mis recordatorios ----------
function principal(x: Fin, s: Fin, actual: number | null) {
  if (s.estado === 'pausado') return <><Titulo>⏸️ En pausa</Titulo><Corta>No te avisa hasta que lo reanudes (⋯ → ▶️ Reanudar).</Corta></>;
  if (s.estado === 'pospuesto') return <><Titulo>⏭️ Pospuesto hasta el {fechaCorta(s.hasta)}</Titulo><Corta>Ese día vuelve a salir. {R.regla(x)}.</Corta></>;
  if (s.estado === 'sin-dato') return <><Titulo>Aún sin registro</Titulo><Corta>{R.regla(x)}. Márcalo la próxima vez o anota cuándo fue el último.{x.cadaKm ? '' : ' ¿Aún no empieza? Pon la fecha en ✏️ Editar.'}</Corta></>;
  const p = proximoRecordatorio(x, s, actual) as Fin;
  if (s.empieza) return <><Titulo>{p.titulo} <small>{fechaCorta(s.empieza)}</small></Titulo><Corta>Después, {R.regla(x)}. {s.estado === 'programado' ? 'Te avisa antes de que llegue.' : 'Márcalo cuando lo hagas.'}</Corta></>;
  const ultimo = !s.ultimo ? 'Aún sin registro' : 'Último: ' + fechaCorta(s.ultimo.fecha) + ' (' + R.hace(diasEntre(s.ultimo.fecha, iso())) + ')' + (s.ultimo.omitido ? ' · omitido' : '') + (s.ultimo.km != null ? ' · ' + R.km(s.ultimo.km) : '') + (s.ultimo.costo ? ' · ' + pesos(s.ultimo.costo) : '');
  if (!p) return <><Titulo>Sin fecha fija</Titulo><Corta>{ultimo}</Corta></>;
  const cuando = [p.km != null ? 'a los ' + R.km(p.km) : '', p.fecha ? (p.km != null ? '≈ ' : '') + fechaCorta(p.fecha) : ''].filter(Boolean).join(' · ');
  return (
    <>
      <Titulo>{p.titulo}{cuando ? <> <small>{cuando}</small></> : null}</Titulo>
      <Box sx={{ '& [role=progressbar]': { m: 0 } }}><Avance parte={p.fraccion} color={BARRA[s.estado]} /></Box>
      <Corta>{x.fechaAnual ? 'Cada año' : R.regla(x)}<br />{ultimo}</Corta>
    </>
  );
}
function panelHecho(x: Fin, actual: number | null) {
  const hoy = iso(), desde = (R.ver() as Fin).fechaPanel || hoy;
  return (
    <Box data-rec={x.id} sx={{ display: 'grid', gap: '8px' }}>
      <Box sx={DOS}>
        <Campo etiqueta="Fecha" type="date" name="fecha" defaultValue={desde} max={hoy} />
        {x.cadaKm ? <Campo etiqueta="Km de la moto" inputMode="numeric" name="km" defaultValue={actual ?? ''} placeholder="km" /> : null}
        <Campo etiqueta="Costo (opcional)" inputMode="numeric" data-pesos="" name="costo" placeholder="$ 0" defaultValue={Number(x.monto) > 0 ? Math.round(x.monto).toLocaleString('es-CO') : ''} />
      </Box>
      <Button fullWidth data-accion="rec-hecho" data-id={x.id}>Guardar</Button>
      <Corta>Si pones el costo, queda también como gasto en Finanzas.</Corta>
    </Box>
  );
}
function panelHistorial(x: Fin) {
  const filas = (x.hechos as Fin[]).map((h, k) => [h, k] as [Fin, number]).reverse().map(([h, k]) => ({
    k: String(k), izq: fechaCorta(h.fecha) + (h.omitido ? ' · ↷ omitido' : ''),
    der: <>{(h.km != null ? R.km(h.km) : '') + (h.costo ? ' · ' + pesos(h.costo) : '')} <Borrar data-accion="rec-borrar-hecho" data-id={x.id} data-k={k} aria-label={'Borrar registro del ' + fechaCorta(h.fecha)} /></>,
  }));
  return <ListaSimple filas={filas} />;
}
function panelEditar(estado: Fin, x: Fin, i: number) {
  const ruta = 'recordatorios.lista.' + i, enDias = !!x.cadaDias, cada = x.cadaDias || x.cadaMeses || 0;
  const anual = x.fechaAnual ? new Date().getFullYear() + '-' + x.fechaAnual : '';
  return (
    <Box data-rec-editar="" sx={{ display: 'grid', gap: '10px', mt: '2px' }}>
      <Box sx={DOS}>
        <Campo etiqueta="Nombre" data-cambio="ed" data-ruta={ruta + '.nombre'} defaultValue={x.nombre} />
        <Campo etiqueta="Ícono" maxLength={4} data-cambio="ed" data-ruta={ruta + '.icono'} defaultValue={x.icono || ''} />
        <Campo etiqueta="Se repite cada (0 = sin fecha)" type="number" inputMode="numeric" min={0} name="cada" data-cambio="rec-frecuencia" data-id={x.id} defaultValue={cada} />
        <CampoLista etiqueta="Unidad" name="unidad" data-cambio="rec-frecuencia" data-id={x.id} defaultValue={enDias ? 'dias' : 'meses'} opciones={[['dias', 'Días'], ['meses', 'Meses']]} />
        {x.cadaKm ? null : <Campo etiqueta="O un día fijo del mes (1 a 31)" type="number" inputMode="numeric" min={0} max={31} data-cambio="ed" data-tipo="num" data-ruta={ruta + '.diaMes'} defaultValue={x.diaMes || ''} placeholder="Ej.: 15" />}
        {x.cadaKm ? null : <Campo etiqueta="O una fecha cada año" type="date" data-cambio="rec-fecha-anual" data-id={x.id} defaultValue={anual} />}
        {x.unaVez ? <Campo etiqueta="Fecha (vacía = tarea sin fecha)" type="date" data-cambio="ed" data-ruta={ruta + '.fecha'} defaultValue={x.fecha || ''} />
          : x.hechos.length ? null : <Campo etiqueta="Empieza el (opcional)" type="date" data-cambio="ed" data-ruta={ruta + '.empieza'} defaultValue={x.empieza || ''} />}
        {x.vehiculo || x.cadaKm ? <>
          <Campo etiqueta="Cada cuántos km (0 = no)" type="number" inputMode="numeric" min={0} data-cambio="ed" data-tipo="num" data-ruta={ruta + '.cadaKm'} defaultValue={x.cadaKm || 0} />
          <CampoLista etiqueta="Vehículo" data-cambio="ed" data-ruta={ruta + '.vehiculo'} defaultValue={x.vehiculo || ''} opciones={[['', 'Ninguno'], ...(estado.recordatorios.vehiculos as Fin[]).map((w) => [w.id, w.nombre] as [string, string])]} />
        </> : null}
        <Campo etiqueta="Avisarme antes (días, vacío = normal)" type="number" inputMode="numeric" min={0} data-cambio="ed" data-tipo="num" data-ruta={ruta + '.avisarDias'} defaultValue={x.avisarDias ?? ''} placeholder="Ej.: 7" />
        <Campo etiqueta="Hora del aviso (opcional)" type="time" data-cambio="ed" data-ruta={ruta + '.hora'} defaultValue={x.hora || ''} />
        <Campo etiqueta="Valor si es un pago (opcional)" inputMode="numeric" data-pesos="" data-cambio="rec-monto" data-id={x.id} defaultValue={Number(x.monto) > 0 ? Math.round(x.monto).toLocaleString('es-CO') : ''} placeholder="$ 0" />
        <CampoLista etiqueta="Categoría" data-cambio="ed" data-ruta={ruta + '.grupo'} defaultValue={grupoDe(x)} opciones={Object.entries(GRUPOS as Record<string, string>)} />
        <CampoLista etiqueta="El costo va a" data-cambio="ed" data-ruta={ruta + '.categoria'} defaultValue={R.categoriaDe(x)} opciones={(estado.finanzas.categorias.gasto as Fin[]).map((c) => [c.id, c.icono + ' ' + c.nombre] as [string, string])} />
      </Box>
      {Number(x.monto) > 0 ? <Corta>Con valor, «✓ Pagado» anota también el gasto en Finanzas (se puede deshacer).</Corta> : null}
      {Number(x.monto) > 0 && (estado.finanzas.fijos as Fin[]).some((f) => f.tipo !== 'ingreso' && R.llano(f.nombre) === R.llano(x.nombre))
        ? <Box sx={{ color: tokens.amarillo, fontSize: TAMANO.nota }}>⚠️ «{x.nombre}» ya está como pago fijo en Finanzas: el gasto quedaría doble. Quita el valor aquí o el fijo allá.</Box> : null}
      {x.hora ? <Corta>⏰ Te avisa a las {horaBonita(x.hora)} si tienes los avisos activos (Ajustes) o lo llevas al calendario (📋 Resumen).</Corta> : null}
      <Interruptor texto="📌 Todos los días, hasta que lo marque (sale arriba en toda la app)" marcado={x.diario} datos={{ 'data-cambio': 'ed', 'data-tipo': 'bool', 'data-ruta': ruta + '.diario' }} />
      <CampoLargo etiqueta="Nota" filas={2} data-cambio="ed" data-ruta={ruta + '.nota'} defaultValue={x.nota || ''} />
      <BotonBorrar data-accion="ed-borrar" data-lista="recordatorios.lista" data-i={i} data-nombre={x.nombre}>🗑 Borrar recordatorio</BotonBorrar>
    </Box>
  );
}
function miRecordatorio(estado: Fin, x: Fin, i: number, abierto: Fin) {
  const v = R.vehiculo(x.vehiculo), s = estadoRecordatorio(x, v) as Fin, actual = v ? kmActual(v.km) as number | null : null;
  const que = abierto.id === x.id ? abierto.que : null, hoyYa = (s.ultimo || {}).fecha === iso() && !s.ultimo.omitido, urge = !['al-dia', 'pausado', 'pospuesto'].includes(s.estado);
  const pago = Number(x.monto) > 0, textoOk = pago ? 'Pagado' : 'Hecho hoy', racha = x.diario ? rachaRecordatorio(x) as Fin : null;
  const conKm = x.cadaKm && actual != null ? 'Hecho hoy, a los ' + R.km(actual) : pago ? 'Pagado hoy: ' + pesos(x.monto) + ' va a Finanzas' : 'Hecho hoy';
  const id = { 'data-id': x.id };
  const menu = <MenuMas nombre={x.nombre} opciones={[
    s.estado === 'programado' ? null : { texto: '📅 Otra fecha', datos: { 'data-accion': 'rec-panel', 'data-q': 'hecho', ...id } },
    s.estado === 'pospuesto' ? { texto: '↩ Quitar lo pospuesto', datos: { 'data-accion': 'rec-posponer', 'data-n': 0, ...id } } : null,
    ...(s.estado === 'pausado' ? [] : [1, 3, 7].map((n) => ({ texto: '⏭️ Posponer ' + (n === 1 ? '1 día' : n === 7 ? '1 semana' : n + ' días'), datos: { 'data-accion': 'rec-posponer', 'data-n': n, ...id } }))),
    s.estado === 'pausado' || s.estado === 'sin-dato' ? null : { texto: '↷ Omitir esta vez', datos: { 'data-accion': 'rec-omitir', ...id } },
    { texto: x.importante ? '☆ Quitar importante' : '⭐ Importante', datos: { 'data-accion': 'rec-importante', ...id } },
    { texto: x.pausado ? '▶️ Reanudar' : '⏸️ Pausar', datos: { 'data-accion': 'rec-pausar', ...id } },
    { texto: '✏️ Editar', datos: { 'data-accion': 'rec-panel', 'data-q': 'editar', ...id } },
    { texto: '🗑 Borrar', datos: { 'data-accion': 'ed-borrar', 'data-lista': 'recordatorios.lista', 'data-i': i, 'data-nombre': x.nombre } },
  ]} />;
  const ok = (s.estado === 'programado' && !x.unaVez) || s.estado === 'pausado' ? <Box component="span" sx={OK} />
    : hoyYa ? <Box component="span" title="Hecho hoy" sx={{ ...OK, color: 'primary.main' }}><span aria-hidden="true">✓</span><TextoOk>Hecho hoy</TextoOk></Box>
    : <Button color={urge ? 'primary' : 'secondary'} data-accion="rec-hoy" data-id={x.id} title={conKm} aria-label={x.nombre + ': ' + conKm} sx={OK}><span aria-hidden="true">✓</span><TextoOk>{textoOk}</TextoOk></Button>;
  // Lo que toca, más la hora, el valor y la racha
  const cuando = s.estado === 'pospuesto' ? 'Hasta el ' + fechaCorta(s.hasta) : s.estado === 'pausado' ? 'No avisa' : R.cuandoCorto(x, s, actual);
  const extra = [x.hora ? '⏰ ' + horaBonita(x.hora) : '', pago ? pesos(x.monto) : '', racha && racha.actual >= 2 ? '🔥 ' + racha.actual + ' días seguidos' : ''].filter(Boolean);
  const detalle = (
    <>
      {principal(x, s, actual)}
      {x.nota ? (
        notaParaCopiar(x.nota) ? (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Box sx={{ minWidth: 0, flex: '1 1 160px', overflowWrap: 'anywhere' }}><Corta>📝 {x.nota}</Corta></Box>
            {enlaceDeNota(x.nota) ? <Button size="small" component="a" href={enlaceDeNota(x.nota)} target="_blank" rel="noopener noreferrer" data-t="rec-abrir-enlace" sx={{ minHeight: 40, flex: 'none' }}>Abrir</Button> : null}
            <Button size="small" color="secondary" data-t="rec-copiar" onClick={() => copiarTexto(notaParaCopiar(x.nota), 'Copiado: pégalo en observaciones')} sx={{ minHeight: 40, flex: 'none' }}>Copiar</Button>
          </Box>
        ) : <Corta>📝 {x.nota}</Corta>
      ) : null}
      {racha && racha.mejor ? <Corta>🔥 Racha: {racha.actual} {racha.actual === 1 ? 'día' : 'días'} · tu mejor: {racha.mejor}</Corta> : null}
      <Pestanas>
        {s.estado === 'programado' ? null : <Pestana id={x.id} q="hecho" que={que}>📅 Otra fecha</Pestana>}
        {x.hechos.length ? <Pestana id={x.id} q="historial" que={que}>🕘 Historial ({x.hechos.length})</Pestana> : null}
        <Pestana id={x.id} q="editar" que={que}>✏️ Editar</Pestana>
      </Pestanas>
      {que === 'hecho' ? panelHecho(x, actual) : que === 'historial' && x.hechos.length ? panelHistorial(x) : que === 'editar' ? panelEditar(estado, x, i) : null}
    </>
  );
  return fila({ id: x.id, estado: s.estado, activa: !!que, abrir: true, ic: x.icono || '🔔',
    nombre: <>{x.importante ? '⭐ ' : ''}{x.nombre}{v ? <> <small>· {v.nombre}</small></> : null}</>,
    etiqueta: <Estado estado={etiquetaDe(s.estado)}>{R.ESTADOS[s.estado]}</Estado>, cuando: [cuando, ...extra].join(' · '),
    lado: <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>{ok}{menu}</Box>, detalle });
}

// ---------- 🏍️ La moto: km, ritmo, una barra por cada mantenimiento por km y lo gastado este año ----------
function vehiculos(estado: Fin) {
  const r = estado.recordatorios, anio = iso().slice(0, 4);
  if (!(r.vehiculos as Fin[]).length) return null;
  return (
    <Box sx={REJILLA}>
      {(r.vehiculos as Fin[]).map((v, i) => {
        const actual = kmActual(v.km) as number | null, ritmo = ritmoKm(v.km) as number | null;
        const suyos = (r.lista as Fin[]).filter((x) => x.vehiculo === v.id);
        const porKm = suyos.filter((x) => x.cadaKm && !x.pausado).map((x) => ({ x, s: estadoRecordatorio(x, v) as Fin })).filter(({ s }) => s.ultimo && s.proxKm != null);
        const gastado = suyos.reduce((t, x) => t + (x.hechos as Fin[]).filter((h) => h.fecha.startsWith(anio)).reduce((u, h) => u + (Number(h.costo) || 0), 0), 0);
        return (
          <TarjetaPlegable key={v.id} vista={VISTA} clave={v.icono + ' ' + v.nombre} titulo={v.icono + ' ' + v.nombre} lado={<b>{actual != null ? R.km(actual) : 'sin km'}</b>}>
            <Box sx={{ display: 'grid', gap: '6px' }}>
              <Campo etiqueta="Km del odómetro hoy" inputMode="numeric" data-cambio="rec-km" data-v={v.id} enterKeyHint="done"
                // Enter guarda los km ahí mismo (al soltar el campo se dispara el guardado) en vez de saltar al campo siguiente
                onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); ev.currentTarget.blur(); } }} defaultValue="" placeholder={String(actual ?? 'km')} style={{ fontSize: TAMANO.icono, fontWeight: 800, height: 52 }} />
              <Corta>{ritmo ? 'Andas unos ' + Math.round(ritmo) + ' km por día' + (gastado ? ' · este año: ' + pesos(gastado) : '') : 'Anota los km de vez en cuando (por ejemplo cada semana) para estimar cuándo toca cada cambio.'}</Corta>
              <Tanqueos v={v} fin={estado.finanzas} />
              {porKm.length ? (
                <Box sx={{ display: 'grid', gap: '2px', mt: '4px' }}>
                  {porKm.map(({ x, s }) => {
                    const p = proximoRecordatorio(x, s, actual) as Fin;
                    return (
                      <Box key={x.id}>
                        <Box sx={{ ...FILA, fontSize: TAMANO.nota }}><span>{x.icono} {x.nombre}</span><Box component="span" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>{p.titulo}</Box></Box>
                        <Avance parte={p.fraccion} color={BARRA[s.estado]} />
                      </Box>
                    );
                  })}
                </Box>
              ) : null}
              <Desplegable titulo={<Box component="span" sx={{ fontWeight: 400, color: 'text.secondary' }}>Editar vehículo</Box>}>
                <Box sx={{ display: 'grid', gap: '8px' }}>
                  <Campo etiqueta="Nombre" data-cambio="ed" data-ruta={'recordatorios.vehiculos.' + i + '.nombre'} defaultValue={v.nombre} />
                  {v.km.length ? <>
                    <Corta>Lecturas del odómetro (borra las que estén mal):</Corta>
                    <ListaSimple filas={(v.km as Fin[]).map((l, k) => [l, k] as [Fin, number]).sort((a, b) => b[0].fecha.localeCompare(a[0].fecha)).map(([l, k]) => ({ k: String(k), izq: fechaCorta(l.fecha),
                      der: <>{R.km(l.km)} <Borrar data-accion="rec-borrar-km" data-v={v.id} data-k={k} aria-label={'Borrar lectura del ' + fechaCorta(l.fecha)} /></> }))} />
                  </> : null}
                </Box>
              </Desplegable>
            </Box>
          </TarjetaPlegable>
        );
      })}
    </Box>
  );
}

// ---------- 🎟️ Eventos ----------
const opcionesAviso = (AVISAR_DIAS as number[]).map((n) => [String(n), n === 1 ? '1 día antes' : n + ' días antes'] as [string, string]);
function evento(x: Fin, i: number, s: Fin, abierto: Fin) {
  const [clase, texto] = R.ESTADO_EVENTO[s.estado] || ['programado', ''], ruta = 'recordatorios.eventos.' + i, enlace = R.enlaceSeguro(x.enlace);
  const id = x.id || 'ev-' + i, que = abierto.id === id ? abierto.que : null;
  const cuando = s.fecha ? fechaLarga(s.fecha) + (x.hora ? ' · ' + x.hora : '') : 'Aún no sabes cuándo es';
  const chipEnlace = (href: string, t: string) => <Chip clickable component="a" href={href} target="_blank" rel="noopener" label={t} variant="outlined" sx={{ fontSize: TAMANO.nota }} />;
  const detalle = (
    <>
      <Titulo>{cuando}</Titulo>
      <Corta>{[x.lugar ? '📍 ' + x.lugar : '', x.anual ? '🔁 Cada año' : '', s.fecha ? 'Te avisa ' + (Number(x.avisarDias ?? 7) || 0) + ' días antes' : 'Cuando sepas la fecha, ponla en Editar y te avisa'].filter(Boolean).join(' · ')}</Corta>
      {x.nota ? <Corta>📝 {x.nota}</Corta> : null}
      <Pestanas>
        {enlace ? chipEnlace(enlace, '🔗 Abrir enlace') : null}
        {s.fecha ? null : chipEnlace(R.buscar(x), '🔎 Buscar la fecha')}
        <Pestana id={id} q="editar" que={que}>✏️ Editar</Pestana>
      </Pestanas>
      {que === 'editar' ? <>
        <Box sx={DOS}>
          <Campo etiqueta="Nombre" data-cambio="ed" data-ruta={ruta + '.nombre'} defaultValue={x.nombre} />
          <Campo etiqueta="Ícono" maxLength={4} data-cambio="ed" data-ruta={ruta + '.icono'} defaultValue={x.icono || ''} />
          <Campo etiqueta="Fecha" type="date" data-cambio="ed" data-ruta={ruta + '.fecha'} defaultValue={x.fecha || ''} />
          <Campo etiqueta="Hora (opcional)" type="time" data-cambio="ed" data-ruta={ruta + '.hora'} defaultValue={x.hora || ''} />
          <CampoLista etiqueta="Avisarme" data-cambio="ed" data-tipo="num" data-ruta={ruta + '.avisarDias'} defaultValue={String(x.avisarDias ?? 7)} opciones={opcionesAviso} />
          <Campo etiqueta="Lugar" data-cambio="ed" data-ruta={ruta + '.lugar'} defaultValue={x.lugar || ''} placeholder="Ej.: Atanasio Girardot" />
        </Box>
        <Campo etiqueta="Enlace (boletas, página, transmisión)" type="url" inputMode="url" data-cambio="ed" data-ruta={ruta + '.enlace'} defaultValue={x.enlace || ''} placeholder="https://…" />
        <Interruptor texto="Se repite cada año (cumpleaños, fechas especiales)" marcado={x.anual} datos={{ 'data-cambio': 'ed', 'data-tipo': 'bool', 'data-ruta': ruta + '.anual' }} />
        <CampoLargo etiqueta="Nota" filas={2} data-cambio="ed" data-ruta={ruta + '.nota'} defaultValue={x.nota || ''} />
        <BotonBorrar data-accion="ed-borrar" data-lista="recordatorios.eventos" data-i={i} data-nombre={x.nombre}>🗑 Borrar evento</BotonBorrar>
      </> : null}
    </>
  );
  return fila({ id, estado: clase === 'sin-dato' ? 'gris' : clase, activa: !!que, abrir: true, ic: x.icono || '🎟️', nombre: x.nombre,
    etiqueta: <Estado estado={clase === 'pronto' ? 'pronto' : 'gris'}>{texto || (s.faltan === 1 ? 'Mañana' : 'En ' + s.faltan + ' días')}</Estado>, cuando, detalle });
}
function eventos(estado: Fin, abierto: Fin) {
  const r = estado.recordatorios, { proximos, porConfirmar, pasados } = ordenarEventos(r.eventos) as Fin;
  const lista = [...proximos, ...porConfirmar] as Fin[];
  return (
    <>
      <TituloGrupo>🎟️ Eventos</TituloGrupo>
      {lista.length ? <Box sx={{ display: 'grid', gap: '6px', mb: '10px' }}>{lista.map(({ x, i, s }) => evento(x, i, s, abierto))}</Box>
        : <Corta>Conciertos, partidos, cumpleaños: lo que no te quieres perder. Te avisa aquí, en Hoy y en el menú.</Corta>}
      <Box sx={{ ...REJILLA, mt: '8px' }}>
        {/* Al agregar, el formulario vuelve a quedar vacío */}
        <TarjetaPlegable key={r.eventos.length} vista={VISTA} clave="＋ Agregar evento" titulo="＋ Agregar evento" cerradaAlInicio>
          <Box sx={{ display: 'grid', gap: '10px' }}>
            <Campo etiqueta="Qué es" id="evento-nombre" placeholder="Ej.: concierto de …, final de la liga" />
            <Box sx={DOS}>
              <Campo etiqueta="Fecha (si ya la sabes)" type="date" id="evento-fecha" />
              <Campo etiqueta="Hora (opcional)" type="time" id="evento-hora" />
              <CampoLista etiqueta="Avisarme" id="evento-aviso" defaultValue="7" opciones={opcionesAviso} />
            </Box>
            <Interruptor texto="Se repite cada año" datos={{ id: 'evento-anual' }} />
            <Button fullWidth data-accion="evento-agregar">Agregar</Button>
            <Corta>¿Aún no sabes la fecha? Agrégalo igual: queda como «Por confirmar», con un botón para buscarla.</Corta>
          </Box>
        </TarjetaPlegable>
      </Box>
      {pasados.length ? (
        <Card component="section" sx={{ mb: '14px' }}>
          <Desplegable titulo={<Box component="span" sx={{ fontSize: TAMANO.titulo }}>🕘 Ya pasaron ({pasados.length})</Box>}>
            <ListaSimple filas={(pasados as Fin[]).map(({ x, i, s }) => ({ k: String(i), izq: (x.icono || '🎟️') + ' ' + x.nombre,
              der: <>{fechaCorta(s.fecha)} <Borrar data-lista="recordatorios.eventos" data-i={i} data-nombre={x.nombre} aria-label={'Borrar ' + x.nombre} /></> }))} />
          </Desplegable>
        </Card>
      ) : null}
    </>
  );
}

// ---------- 💸 Pagos de Finanzas (salen solos cuando se acerca el día) ----------
function pagos(auto: Fin[]) {
  if (!auto.length) return null;
  return (
    <>
      <TituloGrupo>💸 Pagos de Finanzas</TituloGrupo>
      <Box sx={{ display: 'grid', gap: '6px', mb: '14px' }}>
        {auto.map((a) => fila({ id: 'pago-' + (a.tipo === 'corte' ? 'corte-' : '') + a.id, estado: a.estado, activa: false, abrir: false, ic: a.tipo === 'cobro' ? '💰' : a.tipo === 'corte' ? '✂️' : '💸', nombre: a.nombre,
          etiqueta: <Estado estado={a.estado === 'pronto' || a.estado === 'vencido' ? a.estado : 'gris'}>{R.ESTADOS[a.estado]}</Estado>,
          cuando: <><b>{pesos(a.monto)}</b> · {fechaCorta(a.fecha)}{a.faltan > 0 ? ' · en ' + a.faltan + ' días' : a.faltan === 0 ? ' · hoy' : ''}</>,
          lado: a.tipo === 'corte' ? <Button color="secondary" href="#finanzas/deudas" aria-label={'Ver ' + a.nombre} sx={OK}>Ver</Button> : <Button color={a.estado === 'vencido' ? 'primary' : 'secondary'} data-accion={({ fijo: 'fin-pagar-fijo', cobro: 'fin-cobrar' } as Record<string, string>)[a.tipo] || 'fin-pagar-deuda'} data-id={a.id}
            aria-label={(a.tipo === 'cobro' ? 'Registrar cobro' : 'Registrar pago') + ' de ' + a.nombre} sx={OK}>{a.tipo === 'cobro' ? 'Cobrar' : 'Pagar'}</Button> }))}
      </Box>
    </>
  );
}

// ---------- 👥 Círculo cercano: sin presión (nada en rojo), con 🎂 cumpleaños ----------
const ESTADO_CIRCULO: Record<string, string> = { vencido: 'Hace rato', pronto: 'Pronto', 'al-dia': 'Al día', 'sin-dato': 'Sin registro' };
const haceDias = (n: number) => (n === 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días');
function circulo(estado: Fin) {
  const lista = (estado.circulo ||= []) as Fin[], orden: Record<string, number> = { vencido: 0, pronto: 1, 'sin-dato': 2, 'al-dia': 3 };
  const filas = lista.map((p, i) => ({ p, i, s: estadoContacto(p) as Fin })).sort((a, b) => orden[a.s.estado] - orden[b.s.estado] || (b.s.dias || 0) - (a.s.dias || 0));
  const rel = RELACIONES as Record<string, number>, cumples = new Map((cumplesCerca(lista, iso(), 30) as Fin[]).map((c) => [c.p.id, c.faltan]));
  return (
    <>
      <TituloGrupo sx={{ scrollMarginTop: '70px' }}><span id="rec-circulo">👥 Círculo cercano</span></TituloGrupo>
      <Nota>Las 5 a 8 personas que más te importan. Es un recordatorio amable, no una tarea: escríbeles cuando puedas.</Nota>
      <Box sx={REJILLA}>
        {filas.map(({ p, i, s }) => {
          const ruta = 'circulo.' + i, ultima = p.contactos && p.contactos.length ? p.contactos[p.contactos.length - 1] : null, cumple = cumples.get(p.id);
          return (
            <Card component="section" key={p.id} sx={{ mb: '14px', display: 'grid', gap: '10px', borderColor: s.estado === 'vencido' || s.estado === 'pronto' ? tokens.amarillo : undefined }}>
              <Box sx={{ ...FILA, gap: '8px' }}>
                <b>{p.nombre} <Box component="small" sx={{ fontWeight: 400, color: 'text.secondary' }}>· {p.relacion || ''}</Box></b>
                <Estado estado={s.estado === 'sin-dato' ? 'gris' : s.estado === 'vencido' ? 'pronto' : s.estado}>{ESTADO_CIRCULO[s.estado]}</Estado>
              </Box>
              <Corta>{(s.ultimo ? 'Hablaron ' + haceDias(s.dias) + ' (' + fechaCorta(s.ultimo) + ')' : 'Aún no anotas ninguna conversación') + ' · la idea: cada ' + (p.cadaDias || 14) + ' días'}</Corta>
              {cumple != null ? <Corta>🎂 Cumpleaños {cumple === 0 ? 'hoy' : cumple === 1 ? 'mañana' : 'en ' + cumple + ' días'}</Corta> : null}
              {ultima && ultima.nota ? <Corta>📝 {ultima.nota}</Corta> : null}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px' }}>
                <CampoSolo placeholder="Nota (opcional): de qué hablaron" aria-label="Nota del contacto" data-nota-contacto={p.id} />
                <Button data-accion="circulo-hable" data-id={p.id}>✓ Hablamos</Button>
              </Box>
              <Desplegable titulo="Editar">
                <Box sx={{ display: 'grid', gap: '10px' }}>
                  <Box sx={DOS}>
                    <Campo etiqueta="Nombre" data-cambio="ed" data-ruta={ruta + '.nombre'} defaultValue={p.nombre} />
                    <Campo etiqueta="Cada cuántos días" type="number" inputMode="numeric" min={1} data-cambio="ed" data-tipo="num" data-ruta={ruta + '.cadaDias'} defaultValue={p.cadaDias || 14} />
                    <CampoLista etiqueta="Relación" data-cambio="ed" data-ruta={ruta + '.relacion'} defaultValue={p.relacion} opciones={Object.keys(rel).map((r) => [r, r] as [string, string])} />
                    <Campo etiqueta="🎂 Cumpleaños" type="date" data-cambio="circulo-cumple" data-id={p.id} defaultValue={p.cumple ? new Date().getFullYear() + '-' + p.cumple : ''} />
                  </Box>
                  {(p.contactos || []).length > 1 ? <ListaSimple filas={[...p.contactos].reverse().slice(0, 8).map((c: Fin, k: number) => ({ k: String(k), izq: fechaCorta(c.fecha), der: c.nota || '' }))} /> : null}
                  <Box><Borrar data-lista="circulo" data-i={i} data-nombre={p.nombre} aria-label="Borrar" /></Box>
                </Box>
              </Desplegable>
            </Card>
          );
        })}
        <TarjetaPlegable key={lista.length} vista={VISTA} clave="＋ Agregar persona" titulo="＋ Agregar persona" cerradaAlInicio={lista.length > 0}>
          <Box sx={{ display: 'grid', gap: '10px' }}>
            <Box sx={DOS}>
              <Campo etiqueta="Nombre" id="circulo-nombre" placeholder="Ej.: Mamá" />
              <CampoLista etiqueta="Relación" id="circulo-relacion" defaultValue={Object.keys(rel)[0]} opciones={Object.entries(rel).map(([r, n]) => [r, r + ' (cada ' + n + (n === 1 ? ' día' : ' días') + ')'] as [string, string])} />
            </Box>
            <Button fullWidth data-accion="circulo-agregar">Agregar</Button>
          </Box>
        </TarjetaPlegable>
      </Box>
    </>
  );
}

// ---------- 📅 Próximos 7 días: una fila por día; al tocarla, lo que trae ----------
function Proximos7({ estado }: { estado: Fin }) {
  const { dias: todos, diarios } = proximos7(estado) as Fin, [abierto, poner] = useState<string | null>(null), hoy = iso();
  // Solo los días que traen algo (hoy siempre): en el celular siete filas de «Nada» ocupaban media pantalla
  const dias = (todos as Fin[]).filter((d) => d.cosas.length || d.fecha === hoy), vacio = !(todos as Fin[]).some((d) => d.cosas.length);
  return (
    <TarjetaPlegable vista={VISTA} clave="📅 Próximos 7 días" titulo="📅 Próximos 7 días" lado={diarios ? <Box component="small" sx={{ color: 'text.secondary' }}>+ {diarios} de cada día</Box> : undefined}>
      {vacio ? <Corta>Nada en los próximos 7 días{diarios ? ', fuera de lo de cada día' : ''}.</Corta> : null}
      <Box sx={{ display: vacio ? 'none' : 'grid', gap: '4px' }}>
        {(dias as Fin[]).map((d) => {
          const n = d.cosas.length, abre = abierto === d.fecha && n > 0, nombre = d.fecha === hoy ? 'Hoy' : diasEntre(hoy, d.fecha) === 1 ? 'Mañana' : DIAS[diaSemana(d.fecha)] + ' ' + Number(d.fecha.slice(8));
          return (
            <Box key={d.fecha} data-dia={d.fecha}>
              <ButtonBase disabled={!n} onClick={() => poner(abre ? null : d.fecha)} aria-expanded={abre}
                sx={{ width: '100%', display: 'grid', gridTemplateColumns: '78px minmax(0, 1fr) auto', alignItems: 'center', gap: '8px', minHeight: 40, p: '4px 8px', borderRadius: ESQUINA.chico, font: 'inherit', color: 'text.primary', textAlign: 'left', bgcolor: d.fecha === hoy ? tokens.surface2 : 'transparent' }}>
                <Box component="b" sx={{ fontSize: TAMANO.nota }}>{nombre}</Box>
                <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: n ? 'text.primary' : 'text.secondary', fontSize: TAMANO.nota }}>
                  {n ? (d.cosas as Fin[]).map((c) => c.icono).join(' ') + (n === 1 ? ' ' + d.cosas[0].nombre : '') : 'Nada'}
                </Box>
                <Box component="small" sx={{ color: 'text.secondary' }}>{n > 1 ? n + ' ' + (abre ? '▾' : '▸') : ''}</Box>
              </ButtonBase>
              {abre ? (
                <Box component="ul" sx={{ listStyle: 'none', m: '2px 0 6px', p: { xs: '0 8px 0 20px', md: '0 8px 0 94px' }, display: 'grid', gap: '2px', fontSize: TAMANO.nota }}>
                  {(d.cosas as Fin[]).map((c, k) => (
                    <li key={k}>{c.tipo === 'recordatorio'
                      ? <ButtonBase data-accion="rec-abrir" data-id={c.id} sx={{ font: 'inherit', color: 'info.main', textDecoration: 'underline', minHeight: 32 }}>{c.icono} {c.nombre}</ButtonBase>
                      : <span>{c.icono} {c.nombre}{c.monto ? ' · ' + pesos(c.monto) : ''}</span>}{c.vencido ? <Box component="small" sx={{ color: tokens.rojoSuave }}> · atrasado</Box> : null}</li>
                  ))}
                </Box>
              ) : null}
            </Box>
          );
        })}
      </Box>
    </TarjetaPlegable>
  );
}

// ---------- 📊 Cómo vas: solo con datos reales ----------
function estadisticas(estado: Fin) {
  const e = estadisticasRecordatorios(estado.recordatorios) as Fin;
  return (
    <TarjetaPlegable vista={VISTA} clave="📊 Cómo vas" titulo="📊 Cómo vas" cerradaAlInicio>
      {!e.suficiente ? <Corta>Aún no hay suficiente historial: marca tus recordatorios un par de semanas y aquí verás cómo vas.</Corta> : <>
        <Cifras datos={[
          { titulo: 'Hechos · 7 días', valor: e.semana.hechos, nota: e.semana.omitidos ? e.semana.omitidos + ' omitidos' : undefined },
          { titulo: 'Hechos · 30 días', valor: e.mes.hechos, nota: e.mes.omitidos ? e.mes.omitidos + ' omitidos' : undefined },
          { titulo: 'Diarios · semana', valor: e.semana.diarios != null ? e.semana.diarios + ' %' : '—', nota: e.mes.diarios != null ? e.mes.diarios + ' % del mes' : undefined },
          { titulo: 'Atrasados ahora', valor: e.vencidos, color: e.vencidos ? tokens.rojoSuave : undefined },
        ]} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'text.secondary', fontSize: TAMANO.nota, mb: '6px' }}>
          <Sparkline puntos={e.serie} texto={'Hechos por semana, las últimas 8: ' + e.serie.join(', ')} /> hechos por semana (8 semanas)
        </Box>
        {(e.sugerencias as string[]).map((t) => <Corta key={t}>💡 {t}</Corta>)}
      </>}
    </TarjetaPlegable>
  );
}

// ---------- 🕘 Historial ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TIPO: Record<string, string> = { hecho: '✓ Hecho', omitido: '↷ Omitido', pospuesto: '⏭️ Pospuesto' };
function historial(estado: Fin, ver: Fin) {
  const todo = historialRecordatorios(estado.recordatorios.lista) as Fin[], grupos = [...new Set(todo.map((h) => h.grupo))] as string[];
  if (!todo.length) return <Vacio icono="🕘">Aquí queda todo lo que marques: hecho, omitido o pospuesto.</Vacio>;
  const filas = todo.filter((h) => !ver.histGrupo || h.grupo === ver.histGrupo), porMes: [string, Fin[]][] = [];
  for (const h of filas) { const m = h.fecha.slice(0, 7), ult = porMes[porMes.length - 1]; if (ult && ult[0] === m) ult[1].push(h); else porMes.push([m, [h]]); }
  return (
    <>
      {grupos.length > 1 ? <Opciones nombre="Categoría" activa={ver.histGrupo || null} opciones={grupos.map((g) => [g, (GRUPOS as Record<string, string>)[g] || g] as [string, string])} datos={(g) => ({ 'data-accion': 'rec-hist-grupo', 'data-v': g })} sx={{ mb: '10px' }} /> : null}
      {porMes.map(([m, hs]) => (
        <Box key={m} component="section" sx={{ mb: '12px' }}>
          <TituloGrupo sx={{ m: '8px 0 6px' }}>{MESES[Number(m.slice(5)) - 1]} {m.slice(0, 4)} · {hs.filter((h) => h.tipo === 'hecho').length} hechos</TituloGrupo>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: '4px' }}>
            {hs.map((h, k) => (
              <Box component="li" key={k} data-t="rec-hist" sx={{ display: 'grid', gridTemplateColumns: '54px 26px minmax(0, 1fr) auto', alignItems: 'center', gap: '6px', minHeight: 40, p: '4px 8px', borderRadius: ESQUINA.chico, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', fontSize: TAMANO.nota }}>
                <Box component="span" sx={{ color: 'text.secondary' }}>{fechaCorta(h.fecha)}</Box>
                <span aria-hidden="true">{h.icono}</span>
                <Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.nombre}</Box>
                <Box component="span" sx={{ color: h.tipo === 'hecho' ? 'primary.main' : 'text.secondary', whiteSpace: 'nowrap', fontSize: TAMANO.chica }}>
                  {TIPO[h.tipo]}{h.tipo === 'pospuesto' ? ' → ' + fechaCorta(h.hasta) : ''}{h.costo ? ' · ' + pesos(h.costo) : ''}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </>
  );
}

// ---------- ✅ Acceso a la pestaña Tareas desde el Resumen: cuántas hay por hacer, vencidas y para hoy ----------
function AccesoTareas({ lista, etiquetas }: { lista: Fin[]; etiquetas: Fin[] }) {
  const t = resumenTareas(lista) as Fin;
  const extra = [t.vencidas ? t.vencidas + (t.vencidas === 1 ? ' vencida' : ' vencidas') : '', t.hoy ? t.hoy + ' para hoy' : ''].filter(Boolean).join(' · ');
  const { pendientes, propias } = tareasDe(lista, iso(), etiquetas) as Fin;
  const cuanto = [pendientes.length ? pendientes.length + ' por hacer' : '', t.haciendo ? t.haciendo + ' haciéndose' : '',
    ...etiquetas.map((et) => (propias[et.id].length ? propias[et.id].length + ' en ' + et.nombre : ''))].filter(Boolean).join(' · ') || 'nada por hacer';
  return (
    <ButtonBase data-accion="rec-pestana" data-v="tareas" data-t="acceso-tareas" aria-label={'Tareas: ' + cuanto + '. Abrir'}
      sx={{ ...FILA, width: '100%', minHeight: 52, p: '8px 12px', mb: '14px', borderRadius: ESQUINA.campo, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', font: 'inherit', color: 'text.primary', textAlign: 'left', '&:hover': { borderColor: 'primary.main' } }}>
      <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}><b>✅ Tareas</b> · {cuanto}{extra ? <Box component="span" sx={{ color: t.vencidas ? tokens.rojo : tokens.amarillo }}> · {extra}</Box> : null}</Box>
      <Box component="span" sx={{ color: 'primary.main', whiteSpace: 'nowrap' }}>Ver →</Box>
    </ButtonBase>
  );
}

// ---------- La pantalla ----------
export default function Recordatorios({ pestana: inicial }: { pestana?: string }) {
  // Un enlace como #recordatorios/historial abre esa pestaña (una sola vez, al montar)
  useState(() => { if (inicial) ponerPestana(inicial); return true; });
  const estado = usarEstado() as Fin, ver = R.ver(), r = estado.recordatorios;
  const auto = recordatoriosAutomaticos(estado.finanzas) as Fin[];
  // Lo de una vez ya hecho (✅ tareas y recordatorios de un día) no se lista: queda en 🕘 Historial
  // ✅ Las tareas van en su pestaña
  const lista = ordenarRecordatorios((r.lista as Fin[]).map((x, i) => ({ x, i, s: estadoRecordatorio(x, R.vehiculo(x.vehiculo)) as Fin })).filter(({ x, s }) => !s.terminado && !esTarea(x))) as Fin[];
  const rt = resumenTareas(r.lista) as Fin, sinTareas = lista, nTareas = (rt.pendientes + rt.haciendo) as number;
  const cuenta = (g: string) => sinTareas.filter(({ s }) => grupoEstado(s.estado) === g).length;
  const porLlamar = (pendientesCirculo(estado.circulo || []) as Fin[]).length, circuloVacio = !(estado.circulo || []).length;
  const conHora = (r.lista as Fin[]).filter((x) => x.hora && !x.pausado).length;
  const irCirculo = () => { accion('rec-pestana', { v: 'todos' }); setTimeout(() => document.getElementById('rec-circulo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); };
  const colorCifra: Record<string, string> = { ya: tokens.rojoSuave, pronto: tokens.amarillo };

  // 📋 Resumen: las 4 cifras llevan a Todos con ese estado
  const cifras = (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', '@media (max-width: 400px)': { gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))' }, gap: '6px', mb: '12px' }}>
      {([['ya', 'Toca ya'], ['pronto', 'Pronto'], ['al-dia', 'Al día'], ['sin-dato', 'Sin empezar']] as [string, string][]).map(([k, t]) => (
        <ButtonBase key={k} data-accion="rec-ir" data-v={k} aria-label={t + ': ' + cuenta(k) + '. Ver la lista'}
          sx={{ display: 'grid', justifyItems: 'start', p: '8px 10px', minHeight: 56, borderRadius: ESQUINA.campo, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', font: 'inherit', color: 'text.primary', textAlign: 'left', '&:hover': { borderColor: 'primary.main' } }}>
          <Box component="small" sx={{ color: 'text.secondary', fontSize: TAMANO.mini, lineHeight: 1.2 }}>{t}</Box>
          <Box component="b" sx={{ fontSize: TAMANO.cifraGrande, color: cuenta(k) ? colorCifra[k] : undefined }}>{cuenta(k)}</Box>
        </ButtonBase>
      ))}
    </Box>
  );
  const urgentes = sinTareas.filter(({ s }) => ['ya', 'pronto'].includes(grupoEstado(s.estado)));
  const resumen = (
    <>
      {cifras}
      <Proximos7 estado={estado} />
      <AccesoTareas lista={r.lista} etiquetas={r.etiquetasTareas || []} />
      <TituloGrupo>⚡ Lo que toca</TituloGrupo>
      {urgentes.length ? <Box sx={{ display: 'grid', gap: '6px', mb: '14px' }}>{urgentes.map(({ x, i }) => miRecordatorio(estado, x, i, ver.abierto))}</Box>
        : <Vacio icono="✅">{lista.length ? 'Todo al día. Lo que se acerque saldrá aquí.' : 'Aún no tienes recordatorios: toca ＋ Nuevo para agregar el primero.'}</Vacio>}
      {pagos(auto)}
      {vehiculos(estado)}
      <Box sx={REJILLA}>
        {estadisticas(estado)}
        <TarjetaPlegable vista={VISTA} clave="📅 Calendario y avisos" titulo="📅 Calendario y avisos" cerradaAlInicio>
          <Corta>{conHora ? conHora + (conHora === 1 ? ' recordatorio con hora' : ' recordatorios con hora') + ' te avisan aunque la app esté cerrada.' : 'Ponle hora a un recordatorio (⋯ → ✏️ Editar) para que el calendario te avise aunque la app esté cerrada.'}</Corta>
          <Button fullWidth color="secondary" data-accion="sup-calendario" sx={{ my: '8px' }}>📅 Llevar al calendario</Button>
          <Corta>El calendario no sabe si ya lo marcaste: vuelve a descargarlo si cambias algo.</Corta>
        </TarjetaPlegable>
      </Box>
      <Corta><Box component="button" type="button" onClick={irCirculo} sx={ENLACE}>
        {circuloVacio ? '👥 Agrega a tus personas cercanas' : '👥 ' + (porLlamar ? porLlamar + (porLlamar === 1 ? ' persona' : ' personas') + ' con quien hace rato no hablas' : 'Tu círculo cercano')}
      </Box></Corta>
    </>
  );

  // 🔧 Todos: estado, categoría y frecuencia se combinan
  const pasa = ({ x, s }: Fin) => (!ver.filtro || grupoEstado(s.estado) === ver.filtro) && (!ver.filtroGrupo || grupoDe(x) === ver.filtroGrupo) && (!ver.filtroFrec || frecuenciaDe(x) === ver.filtroFrec);
  const visibles = lista.filter(pasa), conFiltro = !!(ver.filtro || ver.filtroGrupo || ver.filtroFrec);
  // Sin filtros, los nunca marcados (menos los de km: piden los km) y los pausados van al final, plegados
  const alFinal = (x: Fin, s: Fin) => !conFiltro && ((s.estado === 'sin-dato' && !x.cadaKm) || s.estado === 'pausado');
  const arriba = visibles.filter(({ x, s }) => !alFinal(x, s));
  const sinEmpezar = visibles.filter(({ x, s }) => alFinal(x, s) && s.estado === 'sin-dato'), pausados = visibles.filter(({ x, s }) => alFinal(x, s) && s.estado === 'pausado');
  const programables = sinEmpezar.filter(({ x }) => !x.diario && !x.cadaKm && (x.cadaDias || x.cadaMeses)).length;
  const estados: [string, string][] = [['', 'Todos (' + lista.length + ')'],
    ...([['ya', 'Toca ya'], ['pronto', 'Pronto'], ['pospuesto', 'Pospuestos'], ['sin-dato', 'Sin empezar'], ['al-dia', 'Al día'], ['programado', 'Programados'], ['pausado', 'En pausa']] as [string, string][]).filter(([k]) => cuenta(k)).map(([k, t]) => [k, t + ' (' + cuenta(k) + ')'] as [string, string])];
  const gruposTengo = [...new Set(lista.map(({ x }) => grupoDe(x)))] as string[], frecTengo = [...new Set(lista.map(({ x }) => frecuenciaDe(x)))] as string[];
  const masFiltros = !!(ver.filtroGrupo || ver.filtroFrec);
  const todos = (
    <>
      {lista.length > 1 || conFiltro ? <>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}><Opciones nombre="Filtrar por estado" activa={ver.filtro} opciones={estados} datos={(k) => ({ 'data-accion': 'rec-filtro', 'data-v': k })} sx={{ mb: '8px' }} /></Box>
          <Chip clickable data-accion="rec-ver-filtros" aria-expanded={!!ver.verFiltros} label={'⚙️' + (masFiltros ? ' •' : '')} aria-label="Más filtros: categoría y frecuencia"
            variant={masFiltros ? 'filled' : 'outlined'} color={masFiltros ? 'primary' : 'default'} sx={{ minHeight: 40, minWidth: 44, flex: 'none' }} />
        </Box>
        {ver.verFiltros ? <Box sx={{ mb: '8px' }}>
          <Opciones nombre="Categoría" chica activa={ver.filtroGrupo || null} opciones={gruposTengo.map((g) => [g, (GRUPOS as Record<string, string>)[g] || g] as [string, string])} datos={(g) => ({ 'data-accion': 'rec-filtro-grupo', 'data-v': g })} sx={{ mb: '6px' }} />
          <Opciones nombre="Frecuencia" chica activa={ver.filtroFrec || null} opciones={frecTengo.map((f) => [f, (FRECUENCIAS as Record<string, string>)[f]] as [string, string])} datos={(f) => ({ 'data-accion': 'rec-filtro-frec', 'data-v': f })} />
        </Box> : null}
        {conFiltro ? <Box sx={{ ...FILA, mb: '8px', fontSize: TAMANO.nota, color: 'text.secondary' }}><span>{visibles.length} de {lista.length}</span><Button variant="text" data-accion="rec-limpiar-filtros" sx={{ minHeight: 36 }}>Limpiar filtros</Button></Box> : null}
      </> : null}
      {lista.length
        ? <Box sx={{ display: 'grid', gap: '6px' }}>
          {arriba.map(({ x, i }) => miRecordatorio(estado, x, i, ver.abierto))}
          {conFiltro && !visibles.length ? <Corta>Nada con esos filtros.</Corta> : null}
          {sinEmpezar.length ? (
            <TarjetaPlegable vista={VISTA} clave="🕓 Sin empezar" cerradaAlInicio abierta={sinEmpezar.some(({ x }) => x.id === ver.abierto.id)} titulo={'🕓 Sin empezar (' + sinEmpezar.length + ')'} sx={{ mt: '6px' }}>
              <Corta>Nunca los has marcado, así que no saben cuándo toca. Márcalos cuando los hagas{programables ? ', o deja que la app reparta el primer día de cada uno' : ''}.</Corta>
              {programables ? <Button fullWidth data-accion="rec-programar" sx={{ my: '8px' }}>📅 Programar {programables === 1 ? 'el' : 'los ' + programables}</Button> : null}
              <Box sx={{ display: 'grid', gap: '6px' }}>{sinEmpezar.map(({ x, i }) => miRecordatorio(estado, x, i, ver.abierto))}</Box>
            </TarjetaPlegable>
          ) : null}
          {pausados.length ? (
            <TarjetaPlegable vista={VISTA} clave="⏸️ En pausa" cerradaAlInicio abierta={pausados.some(({ x }) => x.id === ver.abierto.id)} titulo={'⏸️ En pausa (' + pausados.length + ')'} sx={{ mt: '6px' }}>
              <Box sx={{ display: 'grid', gap: '6px' }}>{pausados.map(({ x, i }) => miRecordatorio(estado, x, i, ver.abierto))}</Box>
            </TarjetaPlegable>
          ) : null}
        </Box>
        : <Vacio icono="🔔">Aún no tienes recordatorios. Toca ＋ Nuevo para agregar el primero.</Vacio>}
      {vehiculos(estado)}
      {eventos(estado, ver.abierto)}
      {circulo(estado)}
    </>
  );

  const pestanas: [string, ReactNode][] = [['resumen', '📋 Resumen'], ['todos', '🔧 Todos (' + lista.length + ')'], ['historial', '🕘 Historial'], ['tareas', '✅ Tareas' + (nTareas ? ' (' + nTareas + ')' : '')]];
  return (
    <>
      <Box sx={{ ...FILA, flexWrap: 'wrap', mb: '6px' }}>
        <TituloPantalla>Recordatorios</TituloPantalla>
        <Button data-accion="rec-abrir-agregar" data-teclado="#rec-buscar" sx={{ flexShrink: 0, minHeight: 44 }}>＋ Nuevo</Button>
      </Box>
      <Opciones nombre="Pestañas de Recordatorios" activa={ver.pestana} opciones={pestanas} datos={(k) => ({ 'data-accion': 'rec-pestana', 'data-v': k })} sx={{ mb: '12px' }} />
      {ver.pestana === 'todos' ? todos : ver.pestana === 'historial' ? historial(estado, ver) : ver.pestana === 'tareas' ? <Tareas estado={estado} /> : resumen}
      <PanelNuevo estado={estado} ver={ver} />
    </>
  );
}
