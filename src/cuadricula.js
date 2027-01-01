// 📐 Cuadrícula de 8 del diseño 🔥 Noche: los espacios escritos en las pantallas (10px, 14px…) se llevan al múltiplo de 8 más
// cercano al pintar (react/tema.ts). El diseño 🌙 Clásico no pasa por aquí: conserva sus espacios de siempre. Sin DOM.

// Hasta 4 se deja igual (bordes, −1px y el medio paso entre un ícono y su texto); de 5 en adelante, 8, 16, 24…
export function aOcho(n) {
  const a = Math.abs(n);
  if (a <= 4) return n;
  return Math.sign(n) * Math.max(8, Math.floor((a + 4) / 8) * 8);
}
// Un valor de CSS: número (px) o texto ('10px 14px'). Lo que va en calc() o var() no se toca: son medidas de barras y botones
export function espacio(v) {
  if (typeof v === 'number') return aOcho(v);
  if (typeof v !== 'string' || /\(/.test(v)) return v;
  return v.replace(/-?\d+(?:\.\d+)?(?=px)/g, (n) => String(aOcho(Number(n))));
}
// Todo un objeto de estilos, también con tamaños de pantalla adentro ({ '@media …': { padding } })
export const enCuadricula = (css) => (css && typeof css === 'object'
  ? Object.fromEntries(Object.entries(css).map(([k, v]) => [k, v && typeof v === 'object' ? enCuadricula(v) : espacio(v)])) : css);
