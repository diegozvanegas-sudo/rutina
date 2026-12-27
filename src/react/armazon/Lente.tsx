// 🫧 La burbuja de vidrio de los menús: se pone detrás de la opción abierta ([aria-current=page]) de su caja y se desliza hasta
// la siguiente. Va de primera dentro de la caja, que debe tener position. Si el menú solo cambió de forma (se abrió un grupo,
// salió el teclado), se acomoda sin moverse a la vista
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { tokens } from '../tema';

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function colocar(el: HTMLElement) {
  const caja = el.parentElement, actual = caja && caja.querySelector<HTMLElement>('[aria-current="page"]');
  const a = actual && actual.getBoundingClientRect();
  if (!caja || !actual || !a || !a.width) { el.style.opacity = '0'; delete el.dataset.en; return; }
  const c = caja.getBoundingClientRect(), k = actual.getAttribute('href') || '', antes = el.dataset.en, de = el.style.transform;
  const hasta = `translate(${a.left - c.left - caja.clientLeft + caja.scrollLeft}px, ${a.top - c.top - caja.clientTop + caja.scrollTop}px)`;
  Object.assign(el.style, { transform: hasta, width: a.width + 'px', height: a.height + 'px', borderRadius: getComputedStyle(actual).borderRadius, opacity: '1' });
  el.dataset.en = k;
  // Solo se desliza al cambiar de opción; a mitad de camino se estira un poco, como una gota
  if (antes === undefined || antes === k || !de || !el.animate || sinMovimiento()) return;
  el.animate([{ transform: de + ' scale(1)' }, { transform: hasta + ' scale(1.08, .92)', offset: 0.7 }, { transform: hasta + ' scale(1)' }], { duration: 250, easing: 'cubic-bezier(.3, .7, .3, 1)' });
}

export default function Lente() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { if (ref.current) colocar(ref.current); });
  useEffect(() => {
    const el = ref.current, caja = el && el.parentElement;
    if (!el || !caja || typeof ResizeObserver === 'undefined') return;
    const ojo = new ResizeObserver(() => colocar(el));
    ojo.observe(caja);
    return () => ojo.disconnect();
  }, []);
  return (
    <Box component="span" ref={ref} data-lente="" aria-hidden="true"
      sx={{ position: 'absolute', top: 0, left: 0, opacity: 0, pointerEvents: 'none', bgcolor: tokens.lente, boxShadow: `inset 0 0 0 1px ${tokens.lenteBorde}, inset 0 1px 1px ${tokens.vidrioBrillo}, 0 2px 8px ${tokens.vidrioSombra}` }} />
  );
}
