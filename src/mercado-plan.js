// 🛒 El mercado sale del plan de Dieta: suma lo que comes en los próximos días según el plan que toca cada día (pierna, torso,
// fútbol, descanso, con los cambios de ese día) y lo deja listo para la lista del mercado con cantidades. Sin pantalla, para
// poder probarlo; la tarjeta está en src/react/pantallas/MercadoPlan.tsx (Compras y 🧭 Vida adulta → Compras)
import { claveCompra, pendientes, adivinarCategoria } from './compras.js';

// El arroz del plan está cocido: en crudo es más o menos un tercio
const CRUDO = { arroz: 1 / 3 };

// planes: un plan por día ({ comidas: [{ items: [{ alimento, cant }] }] }); alimentos: los de la dieta.
// Devuelve [{ id, nombre, por, cant, dias, texto }] de más a menos, sin lo que no tiene calorías (café, agua)
export function sumarPlanes(planes, alimentos) {
  const m = {};
  for (const plan of planes) {
    const usados = new Set();
    for (const c of (plan && plan.comidas) || []) for (const i of c.items || []) {
      const a = (alimentos || []).find((x) => x.id === i.alimento), n = Number(i.cant) || 0;
      if (!a || !n || !(Number(a.kcal) > 0)) continue;
      const x = (m[a.id] ??= { id: a.id, nombre: a.nombre, por: a.por, cant: 0, dias: 0 });
      x.cant += n;
      if (!usados.has(a.id)) { usados.add(a.id); x.dias++; }
    }
  }
  return Object.values(m).map((x) => ({ ...x, texto: cantidad(x) })).sort((a, b) => b.dias - a.dias || a.nombre.localeCompare(b.nombre));
}

const coma = (n) => String(n).replace('.', ',');
// "1,8 kg", "450 g", "14 unidades", "3 porciones"; el arroz cocido también en crudo
export function cantidad(x) {
  if (x.por === 'g') {
    const g = x.cant * (CRUDO[x.id] || 1), t = g >= 1000 ? coma(Math.round(g / 100) / 10) + ' kg' : Math.round(g / 10) * 10 + ' g';
    return CRUDO[x.id] ? t + ' en crudo' : t;
  }
  const n = Math.ceil(x.cant * 2) / 2;
  if (x.por === 'u' && /scoop/i.test(x.nombre)) return coma(n) + (n === 1 ? ' scoop' : ' scoops');
  return coma(n) + (x.por === 'u' ? (n === 1 ? ' unidad' : ' unidades') : n === 1 ? ' porción' : ' porciones');
}

// Lo pasa a la lista del mercado (compras.lista): lo que ya está pendiente con ese nombre solo actualiza la cantidad
export function alMercado(compras, lista, hoy, id = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)) {
  compras.lista ??= [];
  const ya = new Map(pendientes(compras.lista, 'mercado').map((x) => [claveCompra(x.nombre), x]));
  let nuevos = 0, cambiados = 0;
  for (const x of lista) {
    const nombre = x.nombre.replace(/\s*\(cocido\)/i, ''), viejo = ya.get(claveCompra(nombre));
    if (viejo) { if (viejo.cant !== x.texto) { viejo.cant = x.texto; cambiados++; } continue; }
    compras.lista.push({ id: id(), tipo: 'mercado', nombre, cant: x.texto, creado: hoy, hecho: false, cat: adivinarCategoria(nombre) });
    nuevos++;
  }
  return { nuevos, cambiados };
}
