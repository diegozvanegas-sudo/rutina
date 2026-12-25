// Lo que comparten Finanzas (finanzas.js) y Recordatorios (recordatorios.js): fechas de pago, estado de cada pago y los
// recordatorios que salen solos. Va aparte para que esos dos archivos no se importen en círculo. finanzas.js lo re-exporta.
import { desdeIso, iso, sumarDias, diasEntre } from './fechas.js';

export const mesDe = (fecha) => fecha.slice(0, 7);
export function diasDelMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m, 0).getDate();
}
export function sumarMeses(fecha, n) {
  const d = desdeIso(fecha), dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}

// ---------- Pagos fijos, deudas y préstamos ----------
// Fecha de pago de un mes (día 31 en un mes de 30 → día 30)
export function fechaPago(dia, mes) {
  return mes + '-' + String(Math.min(Number(dia) || 1, diasDelMes(mes))).padStart(2, '0');
}
// ¿Ese movimiento paga ese mes? mesFijo: cuando se pagó por adelantado o atrasado, el mes que cubre (si no, el de su fecha)
export const cubreMes = (m, clave, mes) => m.fijo === clave && (m.mesFijo || mesDe(m.fecha)) === mes;
export function estadoFijo(fin, fijo, hoy = iso()) {
  const mes = mesDe(hoy), fecha = fechaPago(fijo.dia, mes);
  const pago = fin.movimientos.find((m) => cubreMes(m, fijo.id, mes));
  if (pago) return { estado: 'pagado', fecha, pago };
  const faltan = diasEntre(hoy, fecha);
  return { estado: faltan < 0 ? 'vencido' : faltan <= 5 ? 'pronto' : 'pendiente', fecha, faltan };
}
// Lo que falta pagar de uno fijo, mirando también el mes de al lado: lo del mes pasado sin pagar (hasta 15 días después, si
// ya se había pagado antes: uno nuevo no nace vencido) y, con este mes ya pagado, el próximo si cae en 7 días o menos.
// mes: el que se está pagando. Con todo al día devuelve el estado de este mes ('pagado')
export function pagoPendiente(fin, fijo, hoy = iso()) {
  const mes = mesDe(hoy), en = (n) => mesDe(sumarMeses(mes + '-01', n)), previo = en(-1), sigue = en(1), movs = fin.movimientos;
  const fPrevia = fechaPago(fijo.dia, previo), atraso = diasEntre(fPrevia, hoy);
  const venia = movs.some((m) => m.fijo === fijo.id && (m.mesFijo || mesDe(m.fecha)) < previo);
  const aMano = fijo.categoria && movs.some((m) => !m.fijo && m.categoria === fijo.categoria && mesDe(m.fecha) === previo && Math.abs(m.monto - fijo.monto) <= fijo.monto * 0.1);
  if (atraso > 0 && atraso <= 15 && venia && !aMano && !movs.some((m) => cubreMes(m, fijo.id, previo))) return { estado: 'vencido', fecha: fPrevia, faltan: -atraso, mes: previo };
  const s = estadoFijo(fin, fijo, hoy);
  if (s.estado === 'pagado') {
    const fecha = fechaPago(fijo.dia, sigue), faltan = diasEntre(hoy, fecha);
    if (faltan <= 7 && !movs.some((m) => cubreMes(m, fijo.id, sigue))) return { estado: faltan <= 5 ? 'pronto' : 'pendiente', fecha, faltan, mes: sigue };
  }
  return { ...s, mes };
}
export const claveDeuda = (d) => ({ id: 'deuda:' + d.id, dia: d.dia });
export const clavePrestamo = (p) => ({ id: 'prestamo:' + p.id, dia: p.dia });
export function estadoDeuda(fin, deuda, hoy = iso()) {
  return estadoFijo(fin, { id: 'deuda:' + deuda.id, dia: deuda.dia }, hoy);
}
export const interesPrestamo = (p) => Math.round(Math.max(0, p.monto || 0) * ((p.tasa || 0) / 100));
export const estadoCobro = (fin, p, hoy = iso()) => estadoFijo(fin, { id: 'prestamo:' + p.id, dia: p.dia }, hoy);

// ---------- Recordatorios ----------
// km por día según las lecturas del odómetro de los últimos 90 días (para estimar la fecha de un cambio por km)
export function ritmoKm(lecturas, hoy = iso()) {
  const desde = sumarDias(hoy, -90), l = lecturas.filter((x) => x.fecha >= desde).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (l.length < 2) return null;
  const dias = diasEntre(l[0].fecha, l[l.length - 1].fecha);
  return dias > 0 ? (l[l.length - 1].km - l[0].km) / dias : null;
}
export const kmActual = (lecturas) => (lecturas.length ? Math.max(...lecturas.map((x) => x.km)) : null);

// Recordatorios que salen solos de Finanzas: pagos fijos, cuotas de deudas e intereses por cobrar de este mes
// (y lo del mes pasado sin pagar o lo de los primeros días del que viene: pagoPendiente)
export function recordatoriosAutomaticos(fin, hoy = iso()) {
  const lista = [];
  for (const f of fin.fijos) {
    if (f.tipo === 'ingreso') continue; // el salario no es un pago
    const s = pagoPendiente(fin, f, hoy);
    if (s.estado !== 'pagado') lista.push({ tipo: 'fijo', id: f.id, nombre: f.nombre, monto: f.monto, ...s });
  }
  for (const d of fin.deudas) {
    if (!(d.saldo > 0) || !d.dia) continue;
    const s = pagoPendiente(fin, claveDeuda(d), hoy);
    if (s.estado !== 'pagado') lista.push({ tipo: 'deuda', id: d.id, nombre: 'Cuota ' + d.nombre, monto: d.cuota, ...s });
  }
  // Corte de las tarjetas, 3 días antes: lo que compres hasta ese día entra en el próximo pago
  for (const d of fin.deudas) {
    if (!d.corte || !(d.tipo === 'tarjeta' || (!d.tipo && d.metodo))) continue;
    const fecha = fechaPago(d.corte, mesDe(hoy)), faltan = diasEntre(hoy, fecha);
    if (faltan >= 0 && faltan <= 3) lista.push({ tipo: 'corte', id: d.id, nombre: 'Corte de ' + d.nombre, monto: Math.max(0, d.saldo || 0), estado: 'pronto', fecha, faltan });
  }
  for (const p of fin.prestamos || []) {
    if (p.saldado || !(p.monto > 0) || !p.tasa || !p.dia) continue;
    const s = pagoPendiente(fin, clavePrestamo(p), hoy);
    if (s.estado !== 'pagado') lista.push({ tipo: 'cobro', id: p.id, nombre: 'Cobrar intereses: ' + p.nombre, monto: interesPrestamo(p), ...s });
  }
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
}
