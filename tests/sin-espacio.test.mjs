// Con el navegador lleno, lo nuevo se guarda quitando las copias internas (primero «:antes», luego «:base»); si ni así cabe, avisa una vez
import { test } from 'node:test';
import assert from 'node:assert/strict';

const guardado = new Map();
let cupo = Infinity;
const avisos = [];
globalThis.alert = (t) => avisos.push(t);
globalThis.localStorage = {
  getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
  setItem(k, v) {
    let total = String(v).length;
    for (const [q, w] of guardado) if (q !== k) total += w.length;
    if (total > cupo) throw new Error('QuotaExceededError');
    guardado.set(k, String(v));
  },
  removeItem: (k) => guardado.delete(k),
};
const est = await import('../src/estado.js');
const K = 'rutina_v1:U', usado = () => [...guardado.values()].reduce((s, x) => s + x.length, 0);
const agua = () => JSON.parse(guardado.get(K)).dias['2026-12-24'].metas.agua;
const anotar = (n, nota = '') => { const d = est.dia('2026-12-24'); d.metas.agua = n; d.nota = nota; est.guardar(false); };

test('lleno: se va «:antes» y, si hace falta, «:base»; lo nuevo queda guardado', () => {
  est.usarUsuario('U');
  est.marcarNube({ usuario: 'U', base: 100 });
  est.guardarBase({ x: 'b'.repeat(3000) }); est.guardarAntes({ x: 'a'.repeat(3000) });
  anotar(250);
  cupo = usado() + 10;
  anotar(500, 'n'.repeat(1000));
  assert.deepEqual([agua(), guardado.has(K + ':antes'), guardado.has(K + ':base')], [500, false, true]);
  cupo = usado() + 10;
  anotar(750, 'n'.repeat(3000));
  assert.deepEqual([agua(), guardado.has(K + ':base')], [750, false]);
  assert.equal(est.leerBase(), null);
});

test('si ni así cabe, no se borra lo guardado y avisa una sola vez', async () => {
  cupo = usado() + 10;
  anotar(1000, 'n'.repeat(9000)); anotar(1250, 'n'.repeat(9000));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(agua(), 750);
  assert.equal(avisos.length, 1);
  cupo = Infinity;
  anotar(1500);
  assert.equal(agua(), 1500);
});

test('guardar la copia de base quita «:antes» si no cabe', () => {
  est.guardarAntes({ x: 'a'.repeat(3000) });
  cupo = usado() + 10;
  est.guardarBase({ x: 'b'.repeat(2000) });
  assert.deepEqual([guardado.has(K + ':antes'), guardado.has(K + ':base')], [false, true]);
  cupo = Infinity;
});
