// Todos los recorridos de punta a punta, uno tras otro, en un solo Chrome (npm run e2e -- <carpeta de capturas>).
// La lista está en lista.mjs. GitHub no usa este archivo: corre cada recorrido en su Chrome, por grupos (tools/e2e-grupos.mjs).
import { RECORRIDOS } from './lista.mjs';

export default async (p) => {
  for (const nombre of Object.keys(RECORRIDOS)) await (await import('./' + nombre + '.mjs')).default(p);
};
