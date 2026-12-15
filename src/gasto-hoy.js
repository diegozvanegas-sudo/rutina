// 💸 Cuánto puedes gastar hoy en el día a día (comida, transporte, salidas…) sin quedarte corto antes del próximo pago.
// Sale de 📅 Lo que viene (src/flujo.js): lo libre hasta el ingreso fijo (saldo de tus cuentas menos los pagos que vienen
// antes), repartido en los días que faltan. Se calcula con el saldo de como empezó el día: lo gastado hoy ya bajó el
// saldo, y si no se sumara de vuelta, cada gasto bajaría también el cupo del día (contaría dos veces).
// Prudente como flujo.js: lo que te deben y el salario que no ha llegado no cuentan; las compras con tarjeta no salen
// de aquí (salen cuando pagas la cuota). Sin pantalla, para probarlo; lo pinta PlataHoy (HoyTarjetas.tsx).
import { iso } from './fechas.js';
import { loQueViene } from './flujo.js';
import { esVariable } from './prediccion-plata.js';

// Lo que gastaste hoy en el día a día, con plata de tus cuentas
export function gastadoHoy(fin, hoy = iso()) {
  return (fin.movimientos || []).filter((m) => m.fecha === hoy && esVariable(fin, m)).reduce((s, m) => s + (m.monto || 0), 0);
}

// null si falta el saldo de las cuentas (no se puede saber). estado: 'bien' (< 80 %), 'cerca' (80-100 %), 'pasado'
export function cupoDeHoy(fin, hoy = iso()) {
  if (!fin) return null;
  const r = loQueViene(fin, hoy);
  if (r.libres == null) return { sinSaldo: true };
  const gastado = gastadoHoy(fin, hoy), cupo = Math.max(0, Math.round((r.libres + gastado) / r.diasHasta));
  const quedan = cupo - gastado, parte = cupo ? gastado / cupo : gastado > 0 ? 1.01 : 0;
  return {
    cupo, gastado, quedan, dias: r.diasHasta, pago: r.pago ? { fecha: r.pago.fecha, nombre: r.pago.nombre } : null,
    // Lo de siempre: si el cupo no alcanza para lo que sueles gastar al día, toca apretarse
    normal: r.variable, apretado: r.variable != null && cupo < r.variable,
    estado: quedan < 0 ? 'pasado' : parte >= 0.8 ? 'cerca' : 'bien', sinLibre: r.libres <= 0,
  };
}
