// Todos los recorridos de punta a punta, uno tras otro (npm run e2e -- <carpeta de capturas>).
// Cada pantalla migrada a React suma aquí el suyo.
import calendario from './calendario.mjs';
import compras from './compras.mjs';
import ventas from './ventas.mjs';
import finanzas from './finanzas.mjs';
import planb from './planb.mjs';
import gym from './gym.mjs';
import gymdia from './gymdia.mjs';
import gymextra from './gymextra.mjs';
import gymeditar from './gymeditar.mjs';
import progresion from './progresion.mjs';
import recordatorios from './recordatorios.mjs';
import dieta from './dieta.mjs';
import administrar from './administrar.mjs';
import libros from './libros.mjs';
import lugares from './lugares.mjs';
import metas from './metas.mjs';
import suplementos from './suplementos.mjs';
import manana from './manana.mjs';
import estudiar from './estudiar.mjs';
import sesiones from './sesiones.mjs';
import hoy from './hoy.mjs';
import progreso from './progreso.mjs';
import motor from './motor.mjs';
import contexto from './contexto.mjs';
import tablero from './tablero.mjs';
import visual from './visual.mjs';
import editar from './editar.mjs';
import clientes from './clientes.mjs';
import ajustes from './ajustes.mjs';
import entrenador from './entrenador.mjs';
import menu from './menu.mjs';
import flotante from './flotante.mjs';
import reproductor from './reproductor.mjs';
import entrar from './entrar.mjs';
import diario from './diario.mjs';
import nuevo from './nuevo.mjs';
import prediccion from './prediccion.mjs';
import mivida from './mivida.mjs';
import voz from './voz.mjs';
import adulto from './adulto.mjs';
import guia from './guia.mjs';
import hojas from './hojas.mjs';
import notas from './notas.mjs';
import equivalencias from './equivalencias.mjs';
import guardado from './guardado.mjs';
// Al final: cambia la nube por una de mentira y la cuenta por una de prueba
import nube from './nube.mjs';

export default async (p) => {
  for (const recorrido of [calendario, compras, ventas, finanzas, planb, gym, gymdia, gymextra, gymeditar, progresion, recordatorios, dieta, equivalencias, administrar, libros, lugares, metas, suplementos, manana, estudiar, sesiones, hoy, progreso, motor, contexto, tablero, visual, editar, clientes, ajustes, entrenador, menu, flotante, reproductor, entrar, nuevo, prediccion, mivida, voz, adulto, guia, hojas, notas, diario, guardado, nube]) await recorrido(p);
};
