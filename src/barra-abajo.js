// 📱 La barra de abajo del celular (react/armazon/Abajo.tsx): 4 secciones al alcance del pulgar y «☰ Más» (el menú).
// Cada usuario elige cuáles (config.barra.abajo, en Ajustes → 🎨 Cómo se ve) o la apaga (config.barra.sinAbajo).
// Sin elegir: Hoy, Gym, Dieta y Finanzas, o las primeras de su menú que pueda abrir
export const MAX_ABAJO = 4;
export const PREFERIDAS = ['hoy', 'gym', 'dieta', 'finanzas'];

// ⭐ Con el orden por uso (src/uso.js), sin elegir: Hoy y las que más abres (puntaje de al menos MIN_USO); lo que falte, las de siempre
export const MIN_USO = 2;
const porUso = (lista, pts) => {
  const pt = (k) => (k === 'hoy' ? Infinity : (pts[k] || 0) >= MIN_USO ? pts[k] : 0);
  return lista.map((k, i) => [k, i]).sort((a, b) => pt(b[0]) - pt(a[0]) || a[1] - b[1]).map(([k]) => k);
};

// disponibles: ids que puede abrir, en el orden de su menú. pts: puntajes de uso (solo si ordena por uso)
export function idsAbajo(barra, disponibles, pts) {
  const puede = new Set(disponibles), propias = Array.isArray(barra && barra.abajo) ? barra.abajo : null;
  if (propias) return [...new Set(propias)].filter((k) => puede.has(k)).slice(0, MAX_ABAJO);
  const salida = PREFERIDAS.filter((k) => puede.has(k));
  for (const k of disponibles) if (!salida.includes(k)) salida.push(k);
  return (pts ? porUso(salida, pts) : salida).slice(0, MAX_ABAJO);
}

// Poner o quitar una sección de la barra; si ya hay 4, la nueva entra en lugar de la última. Devuelve la lista nueva
export function alternarAbajo(barra, disponibles, id, pts) {
  const actuales = idsAbajo(barra, disponibles, pts);
  const nuevas = actuales.includes(id) ? actuales.filter((k) => k !== id) : [...actuales.slice(0, MAX_ABAJO - 1), id];
  barra.abajo = nuevas;
  return nuevas;
}
