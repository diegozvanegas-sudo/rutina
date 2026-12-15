// 🖼️ Vista previa de las imágenes que crea la app (resumen del día, rutina semanal, plan de comida, rutina de un cliente):
// entregarImagen (src/imagen.js) la pide aquí antes de compartir o descargar, y la pinta armazon/VistaPrevia.tsx.
// Sin pantalla montada (pruebas) no hay vista previa y la imagen se entrega como antes.
let oyente = null;

export function escucharVistaPrevia(fn) {
  oyente = fn;
  return () => { if (oyente === fn) oyente = null; };
}
export const hayVistaPrevia = () => !!oyente;
// datos: { url, titulo, puedeCompartir } → 'compartir' | 'descargar' | 'cerrar'
export function pedirVistaPrevia(datos) {
  if (!oyente) return Promise.resolve('descargar');
  return new Promise((ok) => oyente({ ...datos, responder: ok }));
}
