// Los recorridos de punta a punta: cada uno es tests/e2e/<nombre>.mjs. Uno nuevo se agrega aquí (y nada más): debe pasar
// solo, con datos limpios, porque en GitHub cada uno corre en su propio Chrome.
// El número son los segundos que tarda más o menos (medidos con tools/e2e-grupos.mjs, que los muestra al final): sirven
// para repartirlos parejo entre las máquinas de GitHub.
// Los usan todo.mjs (todos seguidos, en un solo Chrome) y tools/e2e-grupos.mjs (cada uno en su Chrome, por grupos).
// nube va al final en todo.mjs: cambia la nube por una de mentira y la cuenta por una de prueba.
export const RECORRIDOS = {
  calendario: 20, compras: 31, ventas: 33, finanzas: 183, planb: 93, gym: 34, gymdia: 67, gymfoco: 30, gymdolor: 25, gymextra: 34, gymeditar: 24, gymdiaextra: 30, gymmodo: 30, cliente: 28,
  progresion: 25, recordatorios: 49, dieta: 48, equivalencias: 41, administrar: 35, libros: 40, lugares: 35, metas: 17,
  suplementos: 21, manana: 16, estudiar: 40, sesiones: 18, hoy: 25, progreso: 22, motor: 28, contexto: 31, tablero: 18,
  visual: 25, editar: 43, clientes: 65, ajustes: 28, entrenador: 27, menu: 21, flotante: 14, reproductor: 25, entrar: 29,
  nuevo: 29, prediccion: 14, mivida: 34, metasgrandes: 15, diahoras: 15, voz: 18, adulto: 26, guia: 13, hojas: 52, notas: 112, diario: 18, guardado: 17,
  minicut: 40, jugos: 12, tareas: 18, 'tareas-etiquetas': 20, anotar: 35, tanqueo: 20, 'tope-maquina': 45, 'aviso-copia': 20, nube: 32, arreglos: 25,
};
