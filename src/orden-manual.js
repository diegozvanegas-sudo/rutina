// ↕ Ordenar a mano: pestañas de una sección (Finanzas, Dieta…) y atajos de «Lo que más anotas» en Finanzas. Sin pantalla.
// config.pestanas = { [seccion]: { orden: [ids], arriba: [ids] } }: si existe, manda sobre el orden por uso (src/uso.js);
//   arriba = las que siempre se ven (el resto va en «⋯ Más»). Restablecer la borra y vuelve lo de antes.
// fin.atajos = { [tipo]: ['categoria|sub', …] }: los fijados salen primero en «Lo que más anotas», en ese orden.

// Los ids en el orden guardado; los que no estaban (pestañas nuevas) al final, en su orden de siempre
export function enOrdenGuardado(ids, orden) {
  const pos = new Map((orden || []).map((id, i) => [id, i]));
  return [...ids].sort((a, b) => (pos.has(a) ? pos.get(a) : 1e3 + ids.indexOf(a)) - (pos.has(b) ? pos.get(b) : 1e3 + ids.indexOf(b)));
}

// Las pestañas de una sección: { orden, principales, manual }. porUso: las principales de siempre (o por uso)
export function pestanasDe(config, seccion, ids, porUso) {
  const m = ((config && config.pestanas) || {})[seccion];
  if (!m) return { orden: ids, principales: porUso, manual: false };
  return { orden: enOrdenGuardado(ids, m.orden), principales: (m.arriba || []).filter((id) => ids.includes(id)), manual: true };
}

const conManual = (config, seccion, ids, porUso) => {
  const p = (config.pestanas ??= {});
  if (!p[seccion]) p[seccion] = { orden: [...ids], arriba: [...porUso] };
  else p[seccion].orden = enOrdenGuardado(ids, p[seccion].orden);
  return p[seccion];
};
// Subir (n = -1) o bajar (n = 1) una pestaña. La primera vez guarda el orden que se veía
export function moverPestana(config, seccion, ids, porUso, id, n) {
  const m = conManual(config, seccion, ids, porUso), i = m.orden.indexOf(id), j = i + Number(n);
  if (i < 0 || j < 0 || j >= m.orden.length) return false;
  [m.orden[i], m.orden[j]] = [m.orden[j], m.orden[i]];
  return true;
}
// 📌 Siempre a la vista (o pasarla a «⋯ Más»); al menos una queda arriba
export function fijarPestana(config, seccion, ids, porUso, id) {
  const m = conManual(config, seccion, ids, porUso), a = (m.arriba ||= []);
  if (a.includes(id)) { if (a.length > 1) a.splice(a.indexOf(id), 1); else return false; } else a.push(id);
  return true;
}
export function restablecerPestanas(config, seccion) {
  if (!config.pestanas || !config.pestanas[seccion]) return false;
  delete config.pestanas[seccion];
  return true;
}

// ---------- 📌 Atajos de Finanzas ----------
export const claveAtajo = (x) => x.categoria + '|' + (x.sub || '');
const deClave = (k) => { const [categoria, sub] = k.split('|'); return { categoria, sub: sub || null }; };
// Lo que sale en «Lo que más anotas»: los fijados (que sigan existiendo) y después los frecuentes, hasta `max`
// (con más fijados que max, salen todos los fijados). existe(categoria, sub) dice si sigue en la app
/** @param {(categoria: string, sub: string | null) => boolean} [existe] */
export function atajosDe(fin, tipo, frecuentes, existe = (_c, _s) => true, max = 6) {
  const fijos = (((fin.atajos || {})[tipo]) || []).map(deClave).filter((x) => existe(x.categoria, x.sub));
  const ya = new Set(fijos.map(claveAtajo)), resto = frecuentes.filter((x) => !ya.has(claveAtajo(x)));
  return [...fijos.map((x) => ({ ...x, fijo: true })), ...resto.slice(0, Math.max(0, max - fijos.length))];
}
export function fijarAtajo(fin, tipo, x) {
  const l = ((fin.atajos ??= {})[tipo] ??= []), k = claveAtajo(x), i = l.indexOf(k);
  if (i < 0) l.push(k); else l.splice(i, 1);
  return i < 0;
}
export function moverAtajo(fin, tipo, k, n) {
  const l = ((fin.atajos || {})[tipo]) || [], i = l.indexOf(k), j = i + Number(n);
  if (i < 0 || j < 0 || j >= l.length) return false;
  [l[i], l[j]] = [l[j], l[i]];
  return true;
}
