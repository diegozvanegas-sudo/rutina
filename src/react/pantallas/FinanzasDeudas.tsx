// 💰 Finanzas: 💳 Deudas (tarjetas, préstamos y deudas con personas; una fila cada una y el detalle al tocarla) y 🤝 Me deben
// (plata prestada y pendientes). React pinta; agregar, pagar, cobrar, prestar y saldar son las acciones de src/vistas/finanzas.js.
// La lógica de los tipos, la E.A. y el resumen está en src/deudas.js.
import { TAMANO } from '../tema';
import { Box, Button, ButtonBase, Card } from '@mui/material';
import { iso, fechaCorta } from '../../fechas.js';
import { todas } from '../../imagenes.js';
import { e } from '../../estado.js';
import { mesDe, sumarMeses, pesos, estadoDeuda, planPago, esCredito, tarjetaDe, interesPrestamo, estadoCobro, interesesCobrados, acumulaIntereses, cuentaPrestamo, totalPrestamo, proximoInteres, interesPorCobrar } from '../../finanzas.js';
import { TIPOS_DEUDA, tipoDeuda, eaDe, resumenDeudas, movimientosDeuda, proximaFecha, avanceDeuda, deudaPagada, cargaDeudas, nivelCupo, planSalida, comprasACuotas, cumplePlazo } from '../../deudas.js';
import { miles } from '../../ui.js';
import { piezasFinanzas } from '../../vistas/finanzas.js';
import { NombreMetodo } from '../ui/IconoMetodo';
import { accion } from '../acciones';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Campo, CampoLista, CampoSolo, DOS } from '../ui/Campo';
import { Desplegable } from '../ui/Desplegable';
import { Flecha } from '../ui/Flecha';
import { Detalle, Nota, Parrafo } from '../ui/Textos';
import { Avance, Cifras, Opciones } from '../ui/Varios';
import { Vacio } from '../ui/Vacio';
import { ListaPares } from '../ui/ListaPares';
import { listaMovimientos } from './FinanzasMovimientos';
import { Aportar, Aviso, CampoFecha, CampoNumero, CampoPesos, CampoTexto, Chico, Controles, Estado, FILA, GRANDE, Item, Selector } from './finanzasPiezas';

const VISTA = 'finanzas';
/* eslint-disable @typescript-eslint/no-explicit-any */
type Fin = any;
type Tipo = 'tarjeta' | 'prestamo' | 'persona';
const { cat, metodo, cuentas, nombreMes, ESTADOS, ESTADOS_COBRO, plazo, simula, deudaVista } = piezasFinanzas as {
  cat: (tipo: string, id: string) => { nombre: string; icono: string }; nombreMes: (mes: string) => string;
  metodo: (id: string) => { nombre: string; icono: string }; cuentas: () => Fin[]; ESTADOS: Record<string, string>; ESTADOS_COBRO: Record<string, string>;
  plazo: (meses: number) => string; simula: Record<string, number>; deudaVista: { form: boolean; tipo: Tipo; metodo: string; abierta: string | null; estrategia: 'avalancha' | 'bola' };
};
type Plan = { meses: number; intereses: number };
const TIPOS = TIPOS_DEUDA as Record<Tipo, { icono: string; nombre: string; grupo: string }>;
const pct = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',') + ' %';
const pct0 = (x: number) => Math.round(x * 100) + ' %';
// El mes en que terminas, contado desde hoy: «marzo 2027»
const mesEn = (meses: number) => nombreMes(mesDe(sumarMeses(iso(), meses)));
const COLOR_NIVEL: Record<string, string> = { alto: 'error.main', medio: 'warning.main', bien: 'success.main' };
const enDias = (n: number) => (n < 0 ? 'atrasado ' + -n + (n === -1 ? ' día' : ' días') : n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'en ' + n + ' días');

// ---------- 💳 Deudas ----------
function simulador(d: Fin, actual: Plan) {
  const extra = simula[d.id] || 0, otro = extra ? planPago(d.saldo, d.tasa, (d.cuota || 0) + extra) as Plan : null;
  return (
    <Box>
      <Campo etiqueta="¿Y si pagas más cada mes?" inputMode="numeric" data-pesos="" placeholder="$ extra al mes" data-cambio="fin-simular" data-id={d.id} defaultValue={extra ? miles(extra) : ''} />
      {otro && (otro.meses === Infinity
        ? <Nota>Aun así no alcanza para el interés.</Nota>
        : <Nota>Con {pesos(extra)} más ({pesos((d.cuota || 0) + extra)} al mes) terminas en <b>{plazo(otro.meses)}</b>{actual.meses !== Infinity
          ? <>, <b>{actual.meses - otro.meses} meses antes</b>, y te ahorras <Box component="b" sx={{ color: 'success.main' }}>{pesos(actual.intereses - otro.intereses)}</Box> en intereses</> : null}.</Nota>)}
    </Box>
  );
}

// Arriba: cuánto debes, cuotas e intereses del mes, cupo libre, el próximo pago y lo que te deben a ti
function resumen(f: Fin) {
  const r: Fin = resumenDeudas(f), lista: Fin[] = f.deudas, carga: Fin = cargaDeudas(f), usoCupo = r.cupo ? r.usado / r.cupo : 0;
  const orden = lista.filter((d) => d.saldo > 0 && d.tasa > 0).sort((a, b) => (b.tasa || 0) - (a.tasa || 0));
  // Compras con crédito sin tarjeta vinculada: el saldo no sube solo y la cuota se contaría como gasto otra vez
  const sinVincular: Fin[] = f.metodos.filter((m: Fin) => esCredito(f, m.id) && !tarjetaDe(f, m.id) && f.movimientos.some((x: Fin) => x.metodo === m.id));
  const teDeben = (f.prestamos as Fin[]).filter((p) => !p.saldado).reduce((s, p) => s + totalPrestamo(f, p), 0);
  return (
    <TarjetaPlegable vista={VISTA} clave="Lo que debes" titulo="Lo que debes" lado={<Box component="b" sx={{ color: r.total ? 'error.main' : 'success.main' }}>{pesos(r.total)}</Box>}>
      {r.total > 0 && (
        <Cifras datos={[
          { titulo: 'Cuotas del mes', valor: pesos(r.cuotas) },
          { titulo: 'Intereses del mes', valor: pesos(r.intereses + r.manejo), color: r.intereses + r.manejo ? 'error.main' : undefined, nota: r.manejo ? 'con ' + pesos(r.manejo) + ' de manejo' : undefined },
          ...(r.cupo ? [{ titulo: 'Cupo libre', valor: pesos(r.libre), nota: 'usas ' + pct0(usoCupo) + ' de ' + pesos(r.cupo), color: usoCupo > 0.3 ? COLOR_NIVEL[nivelCupo(usoCupo)] : undefined }] : []),
          ...(carga.parte != null && r.cuotas ? [{ titulo: 'Cuotas / ingreso', valor: pct0(carga.parte), color: COLOR_NIVEL[carga.nivel], nota: 'de ' + pesos(carga.ingreso) + ' al mes' }] : []),
        ]} />
      )}
      {carga.nivel === 'alto' && r.cuotas > 0 && <Aviso>Tus cuotas se llevan {pct0(carga.parte)} de lo que te entra: más de 40 % es zona de peligro. No tomes más crédito y mira el 🗓️ plan de abajo.</Aviso>}
      {carga.nivel === 'medio' && r.cuotas > 0 && <Nota>Tus cuotas son {pct0(carga.parte)} de lo que te entra: lo sano es menos de 30 %.</Nota>}
      {carga.parte == null && r.cuotas > 0 && <Nota>Anota tus ingresos (o tu salario en 🔁 Fijos) para saber qué parte se llevan las cuotas.</Nota>}
      {usoCupo > 0.3 && <Nota>Usas {pct0(usoCupo)} del cupo de tus tarjetas: por debajo de 30 % cuidas tu puntaje en las centrales de riesgo.</Nota>}
      {r.proximo && <Nota>Próximo pago: <b>{r.proximo.nombre}</b>{r.proximo.monto ? ' · ' + pesos(r.proximo.monto) : ''} el {fechaCorta(r.proximo.fecha)} ({enDias(r.proximo.faltan)}).</Nota>}
      {r.atrasadas > 0 && <Aviso>{r.atrasadas === 1 ? 'Tienes una cuota atrasada' : 'Tienes ' + r.atrasadas + ' cuotas atrasadas'}: págala cuanto antes, la mora sube el interés y daña tu historial.</Aviso>}
      {orden.length > 1 && <Nota>Estrategia avalancha: paga el mínimo en todas y lo que sobre a la de mayor interés: <b>{orden[0].nombre}</b> ({pct(eaDe(orden[0]))} E.A.).</Nota>}
      {sinVincular.map((m) => (
        <Aviso key={m.id}>
          Tienes compras con <b>{m.nombre}</b> y ninguna tarjeta las recibe: agrégala para que cada compra suba su saldo y al pagarla solo cuenten los intereses.
          <Button size="small" color="secondary" sx={{ mt: '6px', display: 'flex' }} onClick={() => accion('deuda-form', { tipo: 'tarjeta', metodo: m.id })}>＋ Agregar esa tarjeta</Button>
        </Aviso>
      ))}
      {(teDeben > 0 || f.prestamos.length > 0) && <Button fullWidth color="secondary" sx={{ mt: '6px' }} onClick={() => accion('fin-pestana', { p: 'prestamos' })}>🤝 Lo que te deben a ti: {pesos(teDeben)} →</Button>}
    </TarjetaPlegable>
  );
}

// ＋ Agregar: primero el tipo y luego solo los datos de ese tipo (nada se crea hasta tocar Guardar)
function formulario(f: Fin) {
  const t = deudaVista.tipo, libres: Fin[] = f.metodos.filter((m: Fin) => !tarjetaDe(f, m.id));
  const sugerido = deudaVista.metodo || (libres.find((m) => esCredito(f, m.id) && f.movimientos.some((x: Fin) => x.metodo === m.id)) || {}).id || '';
  const plata = (k: string, etiqueta: string, extra: Record<string, string> = {}) => <Campo key={k} etiqueta={etiqueta} inputMode="numeric" data-pesos="" placeholder="$ 0" data-nd={k} {...extra} />;
  const numero = (k: string, etiqueta: string, ph = '') => <Campo key={k} etiqueta={etiqueta} inputMode="decimal" data-nd={k} placeholder={ph} />;
  return (
    <Card component="section" data-t="nueva-deuda" sx={{ mb: '14px', display: 'grid', gap: '10px', borderColor: 'primary.main' }}>
      <b>＋ Nueva deuda</b>
      <Opciones nombre="Tipo de deuda" envolver opciones={(Object.keys(TIPOS) as Tipo[]).map((k) => [k, TIPOS[k].icono + ' ' + TIPOS[k].nombre])} activa={t} alElegir={(k) => accion('deuda-form', { tipo: k })} sx={{ pb: 0 }} />
      <Box sx={DOS}>
        <Campo key="nombre" etiqueta={t === 'persona' ? '¿A quién le debes?' : t === 'tarjeta' ? 'Nombre de la tarjeta' : 'Nombre del crédito'} data-nd="nombre"
          placeholder={t === 'persona' ? 'Ej.: Mi tío Carlos' : t === 'tarjeta' ? 'Ej.: Visa Bancolombia' : 'Ej.: Libre inversión'} />
        {plata('saldo', t === 'tarjeta' ? 'Lo que debes hoy' : 'Cuánto debes hoy')}
        {t === 'tarjeta' && <>{plata('cupo', 'Cupo total')}{numero('corte', 'Día de corte', '1 a 31')}{numero('dia', 'Día de pago', '1 a 31')}{plata('manejo', 'Cuota de manejo al mes')}
          <Campo key="ultimos4" etiqueta="Últimos 4 dígitos" inputMode="numeric" maxLength={4} data-nd="ultimos4" placeholder="1234" />{plata('cuota', 'Cuota que pagas al mes')}</>}
        {t === 'prestamo' && <>{plata('monto', 'Cuánto te prestaron')}{numero('cuotas', 'Número de cuotas', 'Ej.: 36')}{plata('cuota', 'Cuota al mes')}{numero('dia', 'Día de pago', '1 a 31')}</>}
        {t === 'persona' && <>{plata('monto', 'Deuda inicial (si ya abonaste algo)')}{plata('cuota', 'Cuota (si pagas por partes)')}<Campo key="limite" etiqueta="Quedaste de pagar el" type="date" data-nd="limite" min={iso()} />{numero('dia', 'Día de pago (si es cada mes)', '1 a 31')}</>}
        {t !== 'persona' && numero('ea', 'Interés E.A. %', 'Ej.: 28')}
        {numero('tasa', t === 'persona' ? 'Interés % mensual (si te cobra)' : 'O interés % mensual', 'Ej.: 2')}
      </Box>
      {t === 'tarjeta' && (
        <CampoLista key={'metodo' + sugerido} etiqueta="Las compras con… suben su saldo" data-nd="metodo" defaultValue={sugerido}
          opciones={[['', 'Ninguna (no anoto compras con ella)'], ...libres.map((m): [string, string] => [m.id, (m.icono ? m.icono + ' ' : '') + m.nombre])]} />
      )}
      {t !== 'persona' && <Nota>El interés viene en el extracto como tasa E.A.: escríbela y la app calcula la mensual.</Nota>}
      <Campo key="nota" etiqueta="Nota (opcional)" data-nd="nota" />
      <Box sx={DOS}>
        <Button color="secondary" onClick={() => accion('deuda-cerrar')}>Cancelar</Button>
        <Button data-t="guardar-deuda" onClick={() => accion('deuda-crear')}>Guardar</Button>
      </Box>
    </Card>
  );
}

// Los datos de una deuda, para corregirlos (cada campo guarda al salir)
function editar(f: Fin, d: Fin, i: number, t: Tipo) {
  const r = 'finanzas.deudas.' + i, av = avanceDeuda(f, d) as { inicial: number; pagado: number; intereses: number; parte: number | null; cuota: number | null };
  return (
    <Desplegable titulo="✏️ Editar datos">
      <Box sx={{ ...DOS, mb: '8px' }}>
        <CampoTexto titulo="Nombre" ruta={r + '.nombre'} valor={d.nombre} />
        <Selector titulo="Tipo" ruta={r + '.tipo'} valor={t} opciones={(Object.keys(TIPOS) as Tipo[]).map((k) => ({ id: k, nombre: TIPOS[k].nombre, icono: TIPOS[k].icono }))} />
        <CampoPesos titulo={t === 'prestamo' ? 'Deuda inicial (lo que te prestaron)' : 'Deuda inicial'} ruta={r + '.monto'} valor={av.inicial} />
        <CampoPesos titulo="Cuota al mes" ruta={r + '.cuota'} valor={d.cuota} />
        <Campo etiqueta="Interés E.A. %" inputMode="decimal" data-cambio="deuda-tasa" data-id={d.id} data-k="ea" defaultValue={d.tasa ? String(eaDe(d)) : ''} />
        <Campo etiqueta="Interés % mensual" inputMode="decimal" data-cambio="deuda-tasa" data-id={d.id} data-k="mensual" defaultValue={d.tasa ? String(d.tasa) : ''} />
        <CampoNumero titulo="Día de pago" ruta={r + '.dia'} valor={d.dia} />
        {t === 'tarjeta' && <>
          <CampoPesos titulo="Cupo total" ruta={r + '.cupo'} valor={d.cupo} />
          <CampoNumero titulo="Día de corte" ruta={r + '.corte'} valor={d.corte} />
          <CampoPesos titulo="Cuota de manejo" ruta={r + '.manejo'} valor={d.manejo} />
          <CampoTexto titulo="Últimos 4 dígitos" ruta={r + '.ultimos4'} valor={d.ultimos4} max={4} />
          <Selector titulo="Compras con" ruta={r + '.metodo'} valor={d.metodo} opciones={[{ id: '', nombre: 'Ninguna' }, ...f.metodos.filter((m: Fin) => !tarjetaDe(f, m.id) || m.id === d.metodo)]} />
        </>}
        {t === 'prestamo' && <>
          <CampoNumero titulo="Número de cuotas" ruta={r + '.cuotas'} valor={d.cuotas} />
        </>}
        {t === 'persona' && <CampoFecha titulo="Quedaste de pagar el" ruta={r + '.limite'} valor={d.limite} />}
      </Box>
      <CampoTexto titulo="Nota" ruta={r + '.nota'} valor={d.nota} />
      <Nota>El saldo se cambia con 🧾 {t === 'persona' ? 'Ajustar saldo' : 'Ajustar con el extracto'} o con Pagar, para que quede en el historial.</Nota>
    </Desplegable>
  );
}

// Lo que se ve al tocar la fila: cifras, fechas, pagar, simulador, movimientos, editar y borrar
function detalle(f: Fin, d: Fin, i: number, t: Tipo) {
  const saldo: number = d.saldo || 0, actual = planPago(saldo, d.tasa, d.cuota) as Plan, interes = Math.round(Math.max(0, saldo) * ((d.tasa || 0) / 100));
  const av = avanceDeuda(f, d) as { inicial: number; pagado: number; intereses: number; parte: number | null; cuota: number | null }, movs = movimientosDeuda(f, d.id) as Fin[];
  const corte = t === 'tarjeta' && d.corte ? proximaFecha(d.corte) as { fecha: string; faltan: number } : null, pago = d.dia && saldo > 0 ? proximaFecha(d.dia) as { fecha: string; faltan: number } : null;
  const plazoOk = cumplePlazo(d) as Fin, uso = t === 'tarjeta' && d.cupo ? Math.max(0, saldo) / d.cupo : 0;
  const diferidas = t === 'tarjeta' ? comprasACuotas(f, d) as { lista: Fin[]; alMes: number; unaCuota: number } : null;
  const comprobantes = (todas(e()) as Fin[]).filter((x) => (x.etiquetas || []).includes('deuda-' + d.id)).length;
  const fechas = [corte && '✂️ Corte el ' + d.corte + ' (' + enDias(corte.faltan) + ')', pago && '💵 Pagas el ' + d.dia + ' (' + enDias(pago.faltan) + ')'].filter(Boolean).join(' · ');
  return (
    <Box sx={{ display: 'grid', gap: '8px', pt: '10px' }}>
      <Cifras datos={[
        ...(av.inicial || t !== 'tarjeta' ? [
          { titulo: 'Deuda inicial', valor: pesos(av.inicial), nota: d.creada ? 'anotada el ' + fechaCorta(d.creada) : d.monto ? undefined : 'saldo + lo que abonaste' },
          { titulo: 'Llevas pagado', valor: pesos(av.pagado), color: av.pagado ? 'success.main' : undefined,
            nota: [av.parte != null ? Math.round(av.parte * 100) + ' %' : '', av.cuota != null ? 'cuota ' + av.cuota + ' de ' + d.cuotas : '', av.intereses ? '+ ' + pesos(av.intereses) + ' de intereses' : ''].filter(Boolean).join(' · ') || undefined },
        ] : []),
        ...(t === 'tarjeta' && d.cupo ? [{ titulo: 'Cupo libre', valor: pesos(Math.max(0, d.cupo - Math.max(0, saldo))), nota: 'de ' + pesos(d.cupo) }] : []),
        { titulo: 'Cuota', valor: pesos(d.cuota) },
        { titulo: 'Interés del mes', valor: pesos(interes + (t === 'tarjeta' ? d.manejo || 0 : 0)), nota: d.tasa ? pct(d.tasa) + ' mes · ' + pct(eaDe(d)) + ' E.A.' + (t === 'tarjeta' && d.manejo ? ' + manejo' : '') : 'sin interés' },
        ...(saldo > 0 ? [{ titulo: 'Terminas en', valor: d.cuota ? plazo(actual.meses) : '—', nota: actual.intereses && actual.intereses !== Infinity ? 'pagando ' + pesos(actual.intereses) + ' de intereses' : !d.cuota ? 'escribe la cuota' : undefined }] : []),
      ]} />
      {fechas && <Nota sx={{ my: 0 }}>{fechas}</Nota>}
      {d.metodo && <Nota sx={{ my: 0 }}>Suben su saldo las compras con <NombreMetodo m={metodo(d.metodo)} />.</Nota>}
      {plazoOk && (plazoOk.ok
        ? <Nota sx={{ my: 0 }}>Quedaste de pagar el {fechaCorta(d.limite)}: a este ritmo terminas en {nombreMes(mesDe(plazoOk.termina))} ✓</Nota>
        : <Aviso>
            {plazoOk.vencido ? <>Quedaste de pagar el {fechaCorta(d.limite)} y ya pasó.</> : <>A este ritmo terminas {plazoOk.termina ? 'en ' + nombreMes(mesDe(plazoOk.termina)) : 'nunca'}, pero quedaste de pagar el {fechaCorta(d.limite)}.</>}
            {' '}{plazoOk.vencido ? '' : plazoOk.meses >= 1 ? 'Para cumplir necesitas ' + pesos(plazoOk.necesitas) + ' al mes. ' : 'Para cumplir tendrías que pagar ' + pesos(saldo) + ' ya. '}Si no alcanzas, habla con {d.nombre} antes y acuerden una fecha nueva (cámbiala en ✏️ Editar datos).
          </Aviso>)}
      {!plazoOk && t === 'persona' && saldo > 0 && <Nota sx={{ my: 0 }}>¿Quedaste de pagar en una fecha? Anótala en ✏️ Editar datos y la app te dice si alcanzas.</Nota>}
      {uso > 0.3 && <Nota sx={{ my: 0, color: COLOR_NIVEL[nivelCupo(uso)] }}>Usas {pct0(uso)} del cupo: por encima de 30 % baja tu puntaje en las centrales de riesgo.</Nota>}
      {d.nota && <Nota sx={{ my: 0 }}>📝 {d.nota}</Nota>}
      {saldo <= 0 && <Nota sx={{ my: 0 }}>{saldo < 0 ? 'Tienes ' + pesos(-saldo) + ' a favor.' : t === 'tarjeta' ? 'Sin deuda en esta tarjeta 🎉' : '¡Pagada! 🎉'}</Nota>}
      {actual.meses === Infinity && saldo > 0 && d.cuota ? <Aviso>La cuota no alcanza ni para el interés: sube la cuota o refinancia.</Aviso> : null}
      {saldo > 0 && (
        <>
          <Aportar columnas="1fr auto">
            <CampoSolo inputMode="numeric" data-pesos="" placeholder={d.cuota ? miles(d.cuota) : '$ 0'} aria-label={'Monto a pagar de ' + d.nombre} data-pago={d.id} />
            <Button onClick={() => accion('fin-pagar-deuda', { id: d.id })}>Pagar</Button>
          </Aportar>
          <Nota sx={{ my: 0 }}>{d.cuota ? 'Vacío = la cuota de ' + pesos(d.cuota) + '. ' : ''}{d.tasa ? 'Primero paga el interés del mes; lo demás baja el saldo.' : 'Lo que pagues baja el saldo.'}</Nota>
          {d.cuota && actual.meses !== Infinity ? simulador(d, actual) : null}
        </>
      )}
      {diferidas && diferidas.unaCuota > 0 && <Nota sx={{ my: 0 }}>Compras a 1 cuota este mes: <b>{pesos(diferidas.unaCuota)}</b>. Págalas completas antes del día de pago y no te cobran intereses.</Nota>}
      {diferidas && diferidas.lista.length > 0 && (
        <Desplegable titulo={'🧾 Compras a cuotas (' + diferidas.lista.length + ') · ' + pesos(diferidas.alMes) + ' al mes'}>
          <ListaPares pares={diferidas.lista.map((c) => ({
            id: c.id, nombre: <>{c.nota || cat('gasto', c.categoria).nombre} <Chico>· cuota {c.van} de {c.cuotas} · termina {nombreMes(mesDe(c.termina))}</Chico></>,
            valor: <>{pesos(c.cuota)}<Chico> /mes</Chico></>,
          }))} />
          <Nota>Es lo que pagas de capital por cada compra; el banco suma los intereses en el extracto.</Nota>
        </Desplegable>
      )}
      {movs.length > 0 && <Desplegable titulo={'Movimientos (' + movs.length + ')'} perezoso>{listaMovimientos(f, movs)}</Desplegable>}
      <Desplegable titulo={t === 'persona' ? '🧾 Ajustar saldo' : '🧾 Ajustar con el extracto'}>
        <Nota sx={{ mt: 0 }}>{t === 'persona' ? 'Escribe cuánto le debes hoy a ' + d.nombre + '.' : 'Escribe el saldo que dice el extracto o la app del banco.'} La diferencia queda anotada como un movimiento (intereses o cobros que no anotaste, o un pago que faltó), así cada peso tiene explicación.</Nota>
        <Aportar columnas="1fr auto">
          <CampoSolo inputMode="numeric" data-pesos="" placeholder={miles(Math.max(0, saldo)) || '$ 0'} aria-label={'Saldo de hoy de ' + d.nombre} data-ajuste={d.id} />
          <Button color="secondary" onClick={() => accion('deuda-ajustar', { id: d.id })}>Ajustar</Button>
        </Aportar>
      </Desplegable>
      <Box sx={{ ...FILA, flexWrap: 'wrap' }}>
        <Button color="secondary" size="small" onClick={() => accion('deuda-comprobante', { id: d.id })}>📎 {t === 'persona' ? 'Comprobante o acuerdo' : 'Comprobante'}</Button>
        {comprobantes > 0 ? <Button href="#imagenes" size="small" color="secondary">🖼️ Ver {comprobantes === 1 ? '1 comprobante' : comprobantes + ' comprobantes'}</Button>
          : t === 'persona' && saldo > 0 ? <Chico>Deja el acuerdo por escrito (monto, cuota, fechas) y guarda cada pago.</Chico> : null}
      </Box>
      {editar(f, d, i, t)}
      <Box sx={FILA}><Chico>Mover o borrar</Chico><Controles lista="finanzas.deudas" i={i} nombre={d.nombre} total={f.deudas.length} /></Box>
    </Box>
  );
}

// Una fila por deuda: ícono, nombre, cuándo pagas, saldo y estado; con cupo, la barra de lo usado
function fila(f: Fin, d: Fin, i: number) {
  const t = tipoDeuda(d) as Tipo, saldo: number = d.saldo || 0, abierta = deudaVista.abierta === d.id;
  const s = d.dia && saldo > 0 ? estadoDeuda(f, d) as { estado: string } : null, av = avanceDeuda(f, d) as { inicial: number; pagado: number; intereses: number; parte: number | null; cuota: number | null };
  const sub = [t === 'tarjeta' && d.ultimos4 ? '•••• ' + d.ultimos4 : '', t === 'tarjeta' && d.cupo ? Math.round((Math.max(0, saldo) / d.cupo) * 100) + ' % del cupo' : '',
    t !== 'tarjeta' && av.inicial ? Math.round((av.parte || 0) * 100) + ' % pagado de ' + pesos(av.inicial) : '', d.dia && saldo > 0 ? 'paga el ' + d.dia : '', t === 'persona' && d.limite ? 'hasta el ' + fechaCorta(d.limite) : ''].filter(Boolean).join(' · ');
  const barra = t === 'tarjeta' && d.cupo ? Math.max(0, saldo) / d.cupo : t !== 'tarjeta' && av.parte != null ? av.parte : null;
  return (
    <Card key={d.id} component="section" data-t="deuda" sx={{ mb: '10px', p: 0, overflow: 'hidden', borderColor: abierta ? 'primary.main' : undefined }}>
      <ButtonBase aria-expanded={abierta} onClick={() => accion('deuda-abrir', { id: d.id })}
        sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: '10px', p: '10px 14px', minHeight: 60, textAlign: 'left', font: 'inherit', color: 'text.primary',
          '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 } }}>
        <Flecha abierta={abierta} />
        <Box component="span" aria-hidden="true" sx={{ fontSize: TAMANO.cifraGrande, flex: 'none' }}>{TIPOS[t].icono}</Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ fontWeight: 800, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflowWrap: 'anywhere' }}>{d.nombre}</Box>
          {sub && <Detalle>{sub}</Detalle>}
        </Box>
        <Box sx={{ flex: 'none', display: 'grid', justifyItems: 'end', gap: '2px' }}>
          <Box component="b" sx={{ color: saldo > 0 ? 'text.primary' : 'success.main' }}>{saldo < 0 ? pesos(-saldo) + ' a favor' : pesos(saldo)}</Box>
          {s ? <Estado estado={s.estado}>{ESTADOS[s.estado]}</Estado> : null}
        </Box>
      </ButtonBase>
      {barra != null && <Box sx={{ px: '14px', mt: '-6px' }}><Avance parte={barra} color={t !== 'tarjeta' ? 'success.main' : COLOR_NIVEL[nivelCupo(barra)] === 'success.main' ? undefined : COLOR_NIVEL[nivelCupo(barra)]} /></Box>}
      {abierta && <Box sx={{ px: '14px', pb: '14px', borderTop: '1px solid', borderColor: 'divider' }}>{detalle(f, d, i, t)}</Box>}
    </Card>
  );
}

// 🗓️ Todas juntas: con lo que puedes pagar al mes, en qué mes quedas libre según la estrategia y en qué orden terminas cada una
type Salida = { meses: number; intereses: number; orden: { id: string; nombre: string; mes: number }[]; minimo: number; alcanza: boolean };
function planDeudas(f: Fin) {
  const conSaldo = (f.deudas as Fin[]).filter((d) => d.saldo > 0);
  if (!conSaldo.length) return null;
  const minimo = conSaldo.reduce((t, d) => t + (d.cuota || 0), 0), presupuesto: number = f.planDeudas || minimo;
  const av = planSalida(f.deudas, presupuesto, 'avalancha') as Salida, bo = planSalida(f.deudas, presupuesto, 'bola') as Salida;
  const est = deudaVista.estrategia || 'avalancha', plan = est === 'bola' ? bo : av;
  const libre = (x: Salida) => (x.meses === Infinity ? '⚠ nunca' : mesEn(x.meses - 1)); // el mes 1 es el pago de este mes
  const ahorro = av.intereses !== Infinity && bo.intereses !== Infinity ? bo.intereses - av.intereses : 0;
  return (
    <TarjetaPlegable vista={VISTA} clave="Plan para salir de deudas" titulo="🗓️ Plan para salir de deudas" lado={<b>{libre(plan)}</b>}>
      <Box sx={{ display: 'grid', gap: '8px' }}>
        <CampoPesos titulo="¿Cuánto puedes pagar al mes en deudas?" ruta="finanzas.planDeudas" valor={presupuesto} />
        {!av.alcanza && <Aviso>Con eso no cubres las cuotas de todas ({pesos(minimo)}): el plan usa ese mínimo.</Aviso>}
        {conSaldo.some((d) => !d.cuota) && <Nota sx={{ my: 0 }}>Las deudas sin cuota solo reciben lo que sobra: escribe su cuota para un plan más real.</Nota>}
        <Opciones nombre="Estrategia" opciones={[['avalancha', '🏔️ Avalancha'], ['bola', '⛄ Bola de nieve']]} activa={est} alElegir={(k) => accion('deuda-estrategia', { e: k })} sx={{ pb: 0 }} />
        <Cifras datos={[
          { titulo: '🏔️ Avalancha', valor: libre(av), nota: av.intereses !== Infinity ? pesos(av.intereses) + ' de intereses' : 'no alcanza', color: est === 'avalancha' ? 'primary.main' : undefined },
          { titulo: '⛄ Bola de nieve', valor: libre(bo), nota: bo.intereses !== Infinity ? pesos(bo.intereses) + ' de intereses' : 'no alcanza', color: est === 'bola' ? 'primary.main' : undefined },
        ]} />
        <Nota sx={{ my: 0 }}>{est === 'bola' ? 'Paga la cuota de todas y lo que sobre a la más pequeña: terminas una pronto y eso motiva.' : 'Paga la cuota de todas y lo que sobre a la de más interés: es la que menos te cuesta.'}
          {ahorro > 0 ? ' Avalancha te ahorra ' + pesos(ahorro) + ' frente a bola de nieve.' : ''} Cuando terminas una, su cuota pasa a la siguiente.</Nota>
        {plan.meses !== Infinity && (
          <Box component="ol" sx={{ m: 0, pl: '22px', display: 'grid', gap: '4px' }}>
            {plan.orden.map((o) => <li key={o.id}><b>{o.nombre}</b> <Chico>· libre en {mesEn(o.mes - 1)}</Chico></li>)}
          </Box>
        )}
        {plan.meses === Infinity && <Aviso>Con {pesos(presupuesto)} al mes las deudas no bajan: los intereses crecen más rápido. Sube lo que pagas al mes.</Aviso>}
      </Box>
    </TarjetaPlegable>
  );
}

export function deudas(f: Fin) {
  const todas = (f.deudas as Fin[]).map((d, i) => ({ d, i, t: tipoDeuda(d) as Tipo }));
  const activas = todas.filter(({ d }) => !deudaPagada(d)), pagadas = todas.filter(({ d }) => deudaPagada(d));
  const grupos = (Object.keys(TIPOS) as Tipo[]).map((t) => ({ t, filas: activas.filter((x) => x.t === t) })).filter((g) => g.filas.length);
  return (
    <>
      {resumen(f)}
      {deudaVista.form ? formulario(f) : <Button fullWidth color="secondary" data-t="agregar-deuda" sx={{ ...GRANDE, mt: 0 }} onClick={() => accion('deuda-form')}>＋ Agregar tarjeta, préstamo o deuda</Button>}
      {!todas.length && !deudaVista.form && <Vacio icono="💳">Anota tus tarjetas, créditos y lo que le debes a otras personas: verás cuánto debes, cuándo pagas y cuánto te cuestan los intereses.</Vacio>}
      {grupos.map((g) => (
        <Box key={g.t} component="section" aria-label={TIPOS[g.t].grupo}>
          <Box component="h2" sx={{ ...FILA, fontSize: TAMANO.media, fontWeight: 800, color: 'text.secondary', m: '14px 2px 8px' }}>
            <span>{TIPOS[g.t].icono} {TIPOS[g.t].grupo} ({g.filas.length})</span>
            <span>{pesos(g.filas.reduce((s, { d }) => s + Math.max(0, d.saldo || 0), 0))}</span>
          </Box>
          {g.filas.map(({ d, i }) => fila(f, d, i))}
        </Box>
      ))}
      {planDeudas(f)}
      {pagadas.length > 0 && (
        <Card component="section" sx={{ mb: '14px', py: '4px' }}>
          <Desplegable titulo={'✓ Ya pagadas (' + pagadas.length + ')'}>
            <ListaPares pares={pagadas.map(({ d, i, t }) => ({
              id: d.id, nombre: <>{TIPOS[t].icono} {d.nombre}</>,
              valor: <Box component="span" sx={{ display: 'flex', gap: '6px', alignItems: 'center', fontWeight: 400 }}><Controles lista="finanzas.deudas" i={i} nombre={d.nombre} total={f.deudas.length} /></Box>,
            }))} />
          </Desplegable>
        </Card>
      )}
    </>
  );
}

// ---------- 🤝 Me deben ----------
type Renglon = { fecha: string; tipo: string; monto: number; total: number };
const RENGLON: Record<string, [string, string]> = { interes: ['Interés del mes', '+ '], cobro: ['Te pagó', '− '], presto: ['Le prestaste', '+ '] };
// Cuándo y cómo se suman los intereses que no te pagan
function sumarIntereses(p: Fin) {
  const monto = Math.max(0, p.monto || 0) || 1000000, t = (p.tasa || 2) / 100, simple = monto * (1 + 6 * t), comp = monto * Math.pow(1 + t, 6);
  return (
    <>
      <CampoLista etiqueta="Sumar lo no pagado" data-cambio="fin-acumula" data-id={p.id} defaultValue={p.acumula || ''}
        opciones={[['', 'No se suma'], ['simple', 'Sí, simple'], ['compuesto', 'Sí, compuesto']]} />
      {p.acumula ? <Campo etiqueta="Empieza a contar el" type="date" data-cambio="fin-acumula-desde" data-id={p.id} defaultValue={p.desde || iso()} /> : null}
      <Box sx={{ gridColumn: '1 / -1' }}>
        <Nota>Simple: el % siempre sobre lo que prestaste. Compuesto: también sobre los intereses atrasados. {pesos(monto)} al {pct(p.tasa || 2)}, 6 meses sin pagar: {pesos(Math.round(simple))} o {pesos(Math.round(comp))}.
          {p.acumula ? ' Suma cada mes el día ' + p.dia + '. Si cambias el % o la fecha, se recalcula desde el principio.' : ''}</Nota>
      </Box>
    </>
  );
}
function tarjetaPrestamo(f: Fin, p: Fin, i: number) {
  const suma: boolean = acumulaIntereses(p), cu = cuentaPrestamo(f, p) as { interes: number; total: number; renglones: Renglon[] }, porCobrar: number = interesPorCobrar(f, p);
  const r = 'finanzas.prestamos.' + i, monto: number = p.monto || 0, int: number = interesPrestamo(p), cobrado: number = interesesCobrados(f, p.id);
  const s = monto > 0 && p.tasa && p.dia ? estadoCobro(f, p) as { estado: string } : null, nuevo = p.nombre === 'Nuevo préstamo' && !monto;
  const movs: Fin[] = f.movimientos.filter((m: Fin) => m.prestamo === p.id), debe = cu.total > 0;
  return (
    <Item key={p.id}>
      <Box sx={{ ...FILA, gap: '8px' }}><b>🤝 {p.nombre}</b>{s ? <Estado estado={s.estado}>{ESTADOS_COBRO[s.estado]}</Estado> : null}</Box>
      {debe ? (
        <Cifras datos={[
          { titulo: 'Te debe', valor: pesos(cu.total), nota: suma ? (p.acumula === 'simple' ? 'interés simple' : 'interés compuesto') : undefined },
          ...(suma ? [{ titulo: 'De lo prestado', valor: pesos(monto) }, cu.interes < 0 ? { titulo: 'Intereses que adelantó', valor: pesos(-cu.interes) } : { titulo: 'Intereses sin pagar', valor: pesos(cu.interes) }] : []),
          ...(p.tasa ? [{ titulo: 'Interés al mes (' + p.tasa + ' %)', valor: pesos(int), color: 'success.main', nota: suma ? 'suma el ' + fechaCorta(proximoInteres(p)) : p.dia ? 'el día ' + p.dia : undefined }] : []),
          ...(cobrado ? [{ titulo: 'Te ha pagado de intereses', valor: pesos(cobrado) }] : []),
        ]} />
      ) : <Nota>Pendiente{nuevo ? '' : ' sin monto'}. Si sabes cuánto es, anótalo abajo con "Le presté".</Nota>}
      {p.nota && <Nota>{p.nota}</Nota>}
      {p.limite && (p.limite < iso() ? <Aviso>Quedó de pagarte el {fechaCorta(p.limite)} y ya pasó: recuérdale.</Aviso> : <Nota>Quedó de pagarte el {fechaCorta(p.limite)}.</Nota>)}
      <Box sx={{ display: 'grid', gap: '8px' }}>
        <b>Anotar un movimiento</b>
        <Box sx={DOS}>
          <Campo dePaso etiqueta="Cuánto" inputMode="numeric" data-pesos="" placeholder={porCobrar && debe ? miles(porCobrar) : '$ 0'} data-cobro={p.id} />
          <Campo dePaso etiqueta="Fecha" type="date" data-cobro-fecha={p.id} defaultValue={iso()} max={iso()} />
        </Box>
        <Campo dePaso etiqueta="Nota (opcional)" data-cobro-nota={p.id} />
        <Box sx={debe ? DOS : undefined}>
          {debe && <Button onClick={() => accion('fin-cobrar', { id: p.id })}>Me pagó</Button>}
          <Button color="secondary" fullWidth={!debe} onClick={() => accion('fin-prestar', { id: p.id })}>Le presté{debe ? ' más' : ''}</Button>
        </Box>
        {debe && <Nota>{porCobrar ? 'Si pagó y dejas Cuánto vacío, cuenta ' + (suma ? 'los intereses' : 'el interés del mes') + ' (' + pesos(porCobrar) + '). ' : ''}De un pago, primero se cuenta el interés (eso es ingreso); lo demás baja lo que te debe.</Nota>}
      </Box>
      {suma && cu.renglones.length > 0 && (
        <Desplegable titulo={'Cuenta mes a mes (' + cu.renglones.length + ')'}>
          <ListaPares pares={cu.renglones.slice().reverse().map((x, k) => ({ id: String(k), nombre: <Box sx={{ display: 'grid' }}><span>{RENGLON[x.tipo][0]}</span><Chico>{fechaCorta(x.fecha)} {x.fecha.slice(0, 4)}</Chico></Box>, valor: <Box sx={{ display: 'grid', textAlign: 'right', whiteSpace: 'nowrap' }}><span>{RENGLON[x.tipo][1]}{pesos(x.monto)}</span><Chico>quedó en {pesos(x.total)}</Chico></Box> }))} />
        </Desplegable>
      )}
      {movs.length > 0 && <Desplegable titulo={'Movimientos (' + movs.length + ')'}>{listaMovimientos(f, movs)}</Desplegable>}
      {debe && <Button fullWidth color="secondary" onClick={() => accion('fin-saldar', { id: p.id })}>✓ Ya me pagó todo</Button>}
      <Desplegable titulo="Editar datos del préstamo" abiertoAlInicio={nuevo}>
        <Box sx={{ ...DOS, mb: '8px' }}>
          <CampoTexto titulo="Quién o qué" ruta={r + '.nombre'} valor={p.nombre} />
          <CampoPesos titulo={p.acumula ? 'De lo prestado' : 'Te debe'} ruta={r + '.monto'} valor={p.monto} />
          <CampoNumero titulo="Interés % mensual" ruta={r + '.tasa'} valor={p.tasa} />
          {p.acumula ? null : <CampoNumero titulo="Día de cobro" ruta={r + '.dia'} valor={p.dia} />}
          {sumarIntereses(p)}
          <CampoFecha titulo="Quedó de pagarte (opcional)" ruta={r + '.limite'} valor={p.limite} />
          <Selector titulo="Cuenta de los movimientos" ruta={r + '.metodo'} valor={p.metodo || 'transferencia'} opciones={cuentas()} />
        </Box>
        <Box sx={{ mb: '8px' }}><CampoTexto titulo="Nota" ruta={r + '.nota'} valor={p.nota} /></Box>
        <Controles lista="finanzas.prestamos" i={i} nombre={p.nombre} total={f.prestamos.length} />
      </Desplegable>
    </Item>
  );
}
export function prestamos(f: Fin) {
  const todos = (f.prestamos as Fin[]).map((p, i) => ({ p, i })), activos = todos.filter(({ p }) => !p.saldado), saldados = todos.filter(({ p }) => p.saldado);
  const total = activos.reduce((s, { p }) => s + totalPrestamo(f, p), 0), alMes = activos.reduce((s, { p }) => s + interesPrestamo(p), 0);
  return (
    <>
      <TarjetaPlegable vista={VISTA} clave="Te deben" titulo="Te deben" lado={<b>{pesos(total)}</b>}>
        {alMes ? <Parrafo>Intereses al mes: <Box component="b" sx={{ color: 'success.main' }}>{pesos(alMes)}</Box></Parrafo> : null}
        <Nota>Plata que prestaste y cosas pendientes (la moto, la natillera…). El día de cobro sale en Recordatorios. Lo que te deben suma en tu patrimonio.</Nota>
      </TarjetaPlegable>
      {activos.map(({ p, i }) => tarjetaPrestamo(f, p, i))}
      <Button fullWidth color="secondary" sx={GRANDE} onClick={() => accion('ed-agregar', { lista: 'finanzas.prestamos' })}>＋ Préstamo o pendiente</Button>
      {saldados.length > 0 && (
        <Card component="section" sx={{ mb: '14px', py: '4px' }}>
          <Desplegable titulo={'Ya saldados (' + saldados.length + ')'}>
            <ListaPares pares={saldados.map(({ p, i }) => ({
              id: p.id, nombre: <>{p.nombre} <Chico>· {fechaCorta(p.saldado)}</Chico></>,
              valor: <Box component="span" sx={{ display: 'flex', gap: '6px', alignItems: 'center', fontWeight: 400 }}><Button color="secondary" onClick={() => accion('fin-reabrir', { id: p.id })}>Reabrir</Button><Controles lista="finanzas.prestamos" i={i} nombre={p.nombre} total={f.prestamos.length} /></Box>,
            }))} />
          </Desplegable>
        </Card>
      )}
    </>
  );
}
