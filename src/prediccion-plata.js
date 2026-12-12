// 🔮 Cuánto gastas en el día a día, día por día (sin pantalla, para poder probarlo). Lo usa flujo.js (📅 Lo que viene).
// El promedio plano de 3 meses trata igual un martes que un sábado, el día 3 que el 28 y noviembre que diciembre. El perfil
// aprende de tus meses pasados: día de la semana, 1.ª o 2.ª quincena y, si hay el mismo mes del año pasado, ese mes.
// Antes de usarse se prueba contra tus meses pasados: si no acierta más que el promedio plano, se sigue con el plano.
import { iso, sumarDias, diaSemana } from './fechas.js';
import { mesDe, sumarMeses, diasDelMes, esCredito } from './finanzas.js';

// Lo que no es fijo (comida, transporte, salidas…), pagado con plata de tus cuentas: las compras con tarjeta salen cuando
// pagas la cuota, que ya está en la lista de Lo que viene
export const esVariable = (fin, m) => m.tipo === 'gasto' && !m.fijo && !m.deuda && !esCredito(fin, m.metodo);

const promedio = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const acotar = (x) => Math.min(2, Math.max(0.5, x));
const mesAnterior = (mes, n = 1) => mesDe(sumarMeses(mes + '-01', -n));
const diasDe = (mes) => Array.from({ length: diasDelMes(mes) }, (_, i) => mes + '-' + String(i + 1).padStart(2, '0'));

// { diario: { fecha: total }, porMes: { mes: total } } de lo variable
function datos(fin) {
  const diario = {}, porMes = {};
  for (const m of fin.movimientos || []) {
    if (!esVariable(fin, m) || !(m.monto > 0)) continue;
    diario[m.fecha] = (diario[m.fecha] || 0) + m.monto;
    porMes[mesDe(m.fecha)] = (porMes[mesDe(m.fecha)] || 0) + m.monto;
  }
  return { diario, porMes };
}

// Los meses completos con gasto antes del mes de `hoy` (hasta `meses`, mirando 12 hacia atrás): igual que gastoVariableDia
function mesesBase(d, hoy, meses) {
  const out = [];
  for (let i = 1; i <= 12 && out.length < meses; i++) {
    const mes = mesAnterior(mesDe(hoy), i);
    if (d.porMes[mes] > 0) out.push(mes);
  }
  return out;
}

function perfilDe(d, hoy, meses = 3) {
  const lista = mesesBase(d, hoy, meses);
  if (!lista.length) return null;
  const dias = lista.flatMap(diasDe), valor = (f) => d.diario[f] || 0;
  const base = dias.reduce((s, f) => s + valor(f), 0) / dias.length;
  if (!base) return null;
  // Día de la semana (1 = lunes): con menos de 4 días de ese tipo no se sabe, queda en 1. Se normaliza a promedio 1
  const semana = [1, 2, 3, 4, 5, 6, 7].map((k) => {
    const xs = dias.filter((f) => diaSemana(f) === k).map(valor);
    return xs.length >= 4 ? promedio(xs) / base : 1;
  });
  const ms = promedio(semana);
  // 1.ª quincena (1 al 15) y 2.ª
  const q = [dias.filter((f) => Number(f.slice(8)) <= 15), dias.filter((f) => Number(f.slice(8)) > 15)].map((xs) => promedio(xs.map(valor)) / base);
  // El mes más caro (por día): el escenario prudente
  const mesMalo = Math.max(...lista.map((m) => d.porMes[m] / diasDelMes(m)));
  return { d, base, semana: semana.map((x) => acotar(x / ms)), quincena: q.map(acotar), mesMalo, meses: lista, cache: {} };
}

export function perfilGasto(fin, hoy = iso(), meses = 3) {
  return perfilDe(datos(fin), hoy, meses);
}

// Factor de un mes del año: el mismo mes del año pasado contra los 3 de antes. Sin ese mes, 1 (no se inventa)
function factorMes(p, mes) {
  if (p.cache[mes] != null) return p.cache[mes];
  const hace = mesAnterior(mes, 12), antes = [1, 2, 3].map((n) => mesAnterior(hace, n)).filter((m) => p.d.porMes[m] > 0);
  let f = 1;
  if (p.d.porMes[hace] > 0 && antes.length) {
    const diaHace = p.d.porMes[hace] / diasDelMes(hace), diaAntes = promedio(antes.map((m) => p.d.porMes[m] / diasDelMes(m)));
    f = acotar(diaHace / diaAntes);
  }
  return (p.cache[mes] = f);
}

// Lo que se espera gastar ese día en lo variable
export function gastoEsperado(p, fecha) {
  return p.base * p.semana[diaSemana(fecha) - 1] * p.quincena[Number(fecha.slice(8)) <= 15 ? 0 : 1] * factorMes(p, mesDe(fecha));
}

// Prueba contra tu pasado: en cada mes pasado, desde los días 1, 10 y 20, ¿cuánto se gastaría el resto del mes? Se compara
// el perfil con el promedio plano (lo de antes) y con lo que de verdad se gastó. Error en pesos por día
export function probarPlata(fin, hoy = iso()) {
  const d = datos(fin), errM = [], errI = [];
  for (const mes of Object.keys(d.porMes).filter((m) => m < mesDe(hoy)).sort()) {
    for (const dia of [1, 10, 20]) {
      const desde = mes + '-' + String(dia).padStart(2, '0'), p = perfilDe(d, desde);
      if (!p) continue;
      const resto = diasDe(mes).filter((f) => f >= desde);
      const real = resto.reduce((s, f) => s + (d.diario[f] || 0), 0);
      const perfil = resto.reduce((s, f) => s + gastoEsperado(p, f), 0), plano = p.base * resto.length;
      errM.push(Math.abs(perfil - real) / resto.length);
      errI.push(Math.abs(plano - real) / resto.length);
    }
  }
  if (!errM.length) return { n: 0, veredicto: 'pocas' };
  const r = { n: errM.length, modelo: promedio(errM), sinModelo: promedio(errI) };
  return { ...r, veredicto: r.n < 3 ? 'pocas' : r.modelo < r.sinModelo ? 'gana' : 'pierde' };
}

// Una línea para la pantalla
export function textoPruebaPlata(p) {
  const $ = (n) => '$ ' + Math.round(n).toLocaleString('es-CO');
  if (!p.n) return 'Con un mes completo de gastos anotados se empieza a probar contra tu pasado.';
  const base = 'Probado ' + p.n + ' veces con tus meses pasados: ';
  if (p.veredicto === 'gana') return base + 'contando el día de la semana y la quincena se equivoca ' + $(p.modelo) + ' por día; con el promedio de siempre, ' + $(p.sinModelo) + '. Por eso se usa el día a día.';
  if (p.veredicto === 'pierde') return base + 'el promedio de siempre acierta más (' + $(p.sinModelo) + ' por día contra ' + $(p.modelo) + '), así que se usa ese.';
  return base + 'todavía son pocas pruebas: se usa el promedio de siempre.';
}

// Hasta qué día alcanza la plata (desde mañana; lo de hoy ya se fue registrando), con `gasto(fecha)` en el día a día
export function hastaCuando(inicial, eventos, hoy, dias, gasto) {
  let s = inicial, i = 0;
  for (let n = 0; n <= dias; n++) {
    const fecha = sumarDias(hoy, n);
    if (n > 0) s -= gasto(fecha);
    for (; i < eventos.length && eventos[i].fecha === fecha; i++) if (eventos[i].cuenta) s += eventos[i].signo * eventos[i].monto;
    if (s < 0) return { fecha, saldo: s };
  }
  return null;
}
