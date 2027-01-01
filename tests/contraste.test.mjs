// Los colores de texto del tema (oscuro y claro) se leen sobre los fondos de la app: 4,5 de contraste como mínimo (WCAG AA).
// tema.ts trae MUI y no se puede importar aquí: se leen los colores del archivo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLORES } from '../src/apariencia.js';

const fuente = readFileSync(new URL('../src/react/tema.ts', import.meta.url), 'utf8');
const bloque = (nombre) => {
  const desde = fuente.indexOf('const ' + nombre), hasta = fuente.indexOf('\n};', desde);
  assert.ok(desde >= 0 && hasta > desde, 'no está ' + nombre + ' en tema.ts');
  return Object.fromEntries([...fuente.slice(desde, hasta).matchAll(/(\w+): '(#[0-9a-f]{6})'/gi)].map((m) => [m[1], m[2]]));
};
const OSCURO = bloque('OSCURO'), CLARO = { ...OSCURO, ...bloque('CLARO') };
const luz = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// [texto, fondo] que la app usa juntos
const TEXTOS = ['ink', 'muted', 'brand', 'verde', 'amarillo', 'azul', 'rojo'];
const PARES = [
  ...TEXTOS.flatMap((t) => ['bg', 'surface', 'surface2'].map((f) => [t, f])),
  ['brand', 'brandSoft'], ['amarillo', 'amarilloFondo'], ['azul', 'azulFondo'], ['azul', 'subeFondo'], ['rojoSuave', 'rojoFondo'],
  ['topInk', 'topFondo'], ['moradoInk', 'moradoFondo'], ['brandInk', 'brand'], ['amarilloInk', 'amarillo'], ['azulInk', 'azul'],
];
// 🫧 Vidrio de los menús: el color translúcido se suma a lo que pasa por detrás, y encima va la burbuja de la opción abierta
const rgba = (nombre, clave) => {
  const m = fuente.slice(fuente.indexOf('const ' + nombre)).match(new RegExp('\\b' + clave + ": 'rgba\\((\\d+), (\\d+), (\\d+), ([\\d.]+)\\)'"));
  assert.ok(m, 'no está ' + clave + ' en ' + nombre);
  return m.slice(1).map(Number);
};
const encima = ([r, g, b, a], hex) => '#' + [r, g, b].map((v, i) => Math.round(v * a + parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
for (const [nombre, tema] of [['OSCURO', OSCURO], ['CLARO', CLARO]]) {
  test('vidrio ' + nombre + ': el menú se lee aunque por detrás pase un botón de color', () => {
    const malos = [];
    for (const atras of ['bg', 'surface', 'surface2', 'brand', 'azul', 'rojo']) {
      const vidrio = encima(rgba(nombre, 'vidrio'), tema[atras]), lente = encima(rgba(nombre, 'lente'), vidrio);
      for (const [t, f, donde] of [['ink', vidrio, 'vidrio'], ['brand', lente, 'burbuja']]) if (!(contraste(tema[t], f) >= 4.5)) malos.push(t + ' en ' + donde + ' con ' + atras + ' detrás ' + contraste(tema[t], f).toFixed(2));
    }
    assert.deepEqual(malos, []);
  });
}
test('la cuenta de contraste es la de WCAG', () => {
  assert.equal(contraste('#000000', '#ffffff').toFixed(2), '21.00');
  assert.equal(contraste('#777777', '#777777'), 1);
});
for (const [nombre, tema] of [['oscuro', OSCURO], ['claro', CLARO]]) {
  test('tema ' + nombre + ': los textos se leen sobre sus fondos', () => {
    const malos = PARES.map(([t, f]) => [t, f, contraste(tema[t], tema[f])]).filter(([, , c]) => !(c >= 4.5)).map(([t, f, c]) => t + ' sobre ' + f + ' ' + c.toFixed(2));
    assert.deepEqual(malos, []);
  });
}

// 🔥 Noche: el texto va sobre la foto o sobre vidrio. Se mide contra lo más claro que queda de la foto ya con su sombra
// (medido el 2026-12-31 en Hoy, celular): si se cambia public/fondo-gym.webp o su sombra en estilosArmazon.ts, volver a medir
const FOTO_CLARA = '#705436';
for (const [color, , acento] of COLORES) test('🔥 Noche ' + color + ': los textos se leen sobre la foto, las tarjetas de vidrio y los menús', () => {
  const NOCHE = { ...OSCURO, ...bloque('NOCHE'), ...acento };
  // La burbuja del menú es el mismo color al 20 % (tema.ts)
  const lente = acento.brand ? [...[1, 3, 5].map((i) => parseInt(acento.brand.slice(i, i + 2), 16)), .2] : rgba('NOCHE', 'lente');
  const tarjeta = encima(rgba('NOCHE', 'surface'), FOTO_CLARA), caja = encima(rgba('NOCHE', 'surface2'), tarjeta), menu = encima(rgba('NOCHE', 'vidrio'), FOTO_CLARA);
  const pares = [['ink', FOTO_CLARA, 'foto'], ['muted', FOTO_CLARA, 'foto'], ...TEXTOS.flatMap((t) => [[t, tarjeta, 'tarjeta'], [t, NOCHE.papel, 'papel'], [t, NOCHE.bg, 'fondo']]),
    ['ink', caja, 'caja'], ['muted', caja, 'caja'], ['ink', menu, 'menú'], ['brand', encima(lente, menu), 'burbuja'],
    ['brand', NOCHE.brandSoft, 'brandSoft'], ['ink', NOCHE.brandSoft, 'brandSoft'], ['brandInk', NOCHE.brand, 'brand'], ['brandInk', NOCHE.verde, 'verde'], ['azul', NOCHE.subeFondo, 'subeFondo'], ['ink', NOCHE.subeFondo, 'subeFondo']];
  assert.deepEqual(pares.map(([t, f, d]) => [t + ' en ' + d, contraste(NOCHE[t], f)]).filter(([, c]) => !(c >= 4.5)).map(([n, c]) => n + ' ' + c.toFixed(2)), []);
  assert.ok(contraste(NOCHE.brand, FOTO_CLARA) >= 3, 'el dato grande (48 px) necesita 3');
});
