// 🧘 Movilidad antes de entrenar: 20 ejercicios (+22 de las guías con imagen: espalda, tren inferior, cuello y rostro) por zona (cadera, tobillo y rodilla, columna, hombro, dinámica) + lumbar y la
// isométrica en la pared, rutinas armadas y tu lista para marcar cada día. Sin DOM, para probarlo. Lo pinta GymMovilidad.tsx.
// Guardado (se agrega a lo de antes):
//   e().config.movilidad = { lista: [ids] }   (solo si la elegiste; sin esto la lista es la de pre-entreno y no frena nada)
//   e().dias[fecha].movilidad = [ids hechos]

export const GRUPOS_MOVILIDAD = {
  cadera: '🍑 Cadera y aductores', tobillo: '🦶 Tobillo y rodilla', columna: '🧱 Columna y postura',
  hombro: '🦾 Hombro y escápula', dinamica: '🏃 Dinámica (antes de entrenar)',
  espalda: '🧘 Espalda (estiramientos)', piernas: '🦵 Tren inferior (estiramientos)', cuello: '🙂 Cuello y rostro',
};
const m = (id, n, g, dosis, para) => ({ id, n, g, dosis, para });
export const MOVILIDAD = [
  m('mariposa', 'Mariposa', 'cadera', '40 s', 'Abre la cadera y suelta los aductores.'),
  m('90-90', '90/90', 'cadera', '40 s por lado', 'Rotación interna y externa de la cadera.'),
  m('zancada-apertura', 'Zancada con apertura', 'cadera', '40 s por lado', 'Abre la cadera y estira aductores.'),
  m('sentadilla-profunda', 'Sentadilla profunda', 'cadera', '40 s', 'Tobillos, rodillas y cadera.'),
  m('tobillo-pared', 'Estiramiento de tobillo en pared', 'tobillo', '40 s por lado', 'Mejora la dorsiflexión.'),
  m('tobillo-sentadilla', 'Movilidad de tobillo en sentadilla', 'tobillo', '30-40 s', 'En sentadilla, lleva las rodillas hacia adelante.'),
  m('circulos-tobillo', 'Círculos de tobillo', 'tobillo', '15-20 por lado', 'Círculos lentos y controlados.'),
  m('extension-rodilla-banda', 'Extensión de rodilla con banda', 'tobillo', '15-20 por pierna', 'Fortalece y estabiliza la rodilla.'),
  m('isometrica-pared', 'Isométrica en la pared', 'tobillo', '4 × 40 s', 'Fortalece el tendón de la rodilla sin moverla; calma el dolor.'),
  m('gato-vaca', 'Gato-vaca', 'columna', '10-15', 'Mueve la columna y quita la rigidez.'),
  m('lumbar', 'Lumbar adelante y atrás', 'columna', '30 s cada lado', 'Suelta la espalda baja.'),
  m('rotacion-toracica', 'Rotación torácica en cuadrupedia', 'columna', '12 por lado', 'Movilidad de la mitad de la espalda.'),
  m('angel-pared', 'Ángel en pared', 'columna', '10-15', 'Postura y movilidad de las escápulas.'),
  m('extension-toracica', 'Extensión torácica con rodillo', 'columna', '8-12', 'Suelta la espalda alta.'),
  m('circulos-hombro', 'Círculos de hombro', 'hombro', '10-15 adelante y atrás', 'Mueve y activa los hombros.'),
  m('pectoral-puerta', 'Estiramiento de pectoral en puerta', 'hombro', '30-40 s por lado', 'Abre el pecho.'),
  m('rotacion-externa', 'Rotación externa con banda', 'hombro', '15-20', 'Fortalece el manguito rotador.'),
  m('pull-apart', 'Pull apart con banda', 'hombro', '15-20', 'Activa la espalda alta y estabiliza los hombros.'),
  m('balanceo-pierna', 'Balanceo de pierna adelante y atrás', 'dinamica', '15 por pierna', 'Activa la cadera.'),
  m('balanceo-lateral', 'Balanceo lateral de pierna', 'dinamica', '15 por pierna', 'Aductores y abductores.'),
  m('giro-tronco', 'Giro de tronco de pie', 'dinamica', '15-20', 'Activa la columna y el core.'),
  m('skipping', 'Skipping suave o rodillas altas', 'dinamica', '30-45 s', 'Prepara para el esfuerzo.'),
  // De las guías con imagen (public/movilidad/*.webp): espalda, tren inferior, cuello y rostro
  m('postura-nino', 'Postura del niño', 'espalda', '30-40 s', 'Sentado en los talones, brazos adelante: suelta la espalda baja.'),
  m('nino-lateral', 'Estiramiento lateral (postura del niño)', 'espalda', '30 s por lado', 'Lleva las manos a un lado: estira el costado y el dorsal.'),
  m('cobra', 'Cobra', 'espalda', '20-30 s', 'Boca abajo, empuja con las manos y abre el pecho; sin forzar la lumbar.'),
  m('torsion-sentado', 'Torsión de tronco sentado', 'espalda', '30 s por lado', 'Pierna cruzada y gira el tronco hacia ella.'),
  m('lateral-pie', 'Estiramiento lateral de pie', 'espalda', '20-30 s por lado', 'Brazo por encima de la cabeza, inclínate al otro lado.'),
  m('rodillas-pecho', 'Rodillas al pecho', 'espalda', '30-40 s', 'Boca arriba, abraza las rodillas: descansa la lumbar.'),
  m('flexores-cadera', 'Flexores de cadera', 'piernas', '30 s por lado', 'Rodilla en el piso, lleva la cadera adelante. Bueno si pasas sentado.'),
  m('isquiotibiales', 'Isquiotibiales', 'piernas', '30 s', 'Piernas estiradas, baja con la espalda larga hacia los pies.'),
  m('cuadriceps', 'Cuádriceps', 'piernas', '30 s por lado', 'De pie, lleva el talón a la cola con las rodillas juntas.'),
  m('gluteos', 'Glúteos', 'piernas', '30 s por lado', 'Boca arriba, lleva una rodilla al hombro contrario.'),
  m('aductores', 'Aductores', 'piernas', '30 s por lado', 'Piernas abiertas, dobla una rodilla y baja hacia ese lado.'),
  m('pantorrilla', 'Pantorrilla', 'piernas', '30 s por lado', 'Manos en la pared, pierna de atrás estirada y talón en el piso.'),
  m('figura-4', 'Figura 4', 'piernas', '30 s por lado', 'Boca arriba, tobillo sobre la rodilla contraria y jala la pierna.'),
  m('cuello-extension', 'Extensión de cuello', 'cuello', '5-8 lentas', 'Mira hacia arriba despacio y vuelve.'),
  m('cuello-flexion', 'Flexión de cuello', 'cuello', '5-8 lentas', 'Lleva el mentón al pecho.'),
  m('cuello-rotacion', 'Rotación de cuello', 'cuello', '5 por lado', 'Gira la cabeza a cada lado sin subir los hombros.'),
  m('apertura-mandibular', 'Apertura mandibular', 'cuello', '8-10', 'Abre la boca despacio y ciérrala.'),
  m('presion-lateral', 'Presión lateral', 'cuello', '5 s por lado × 3', 'Presiona la mandíbula con un dedo y resiste sin moverla.'),
  m('labios', 'Movimiento de labios', 'cuello', '10', 'Lleva los labios adelante y atrás (beso y sonrisa).'),
  m('ojos', 'Movimiento de ojos', 'cuello', '5 por lado', 'Sin mover la cabeza, mira a un lado y al otro.'),
  m('cejas', 'Elevación de cejas', 'cuello', '10', 'Sube las cejas y relaja la frente.'),
  m('movilidad-mandibular', 'Movilidad mandibular', 'cuello', '30 s', 'Masajea con los dedos la articulación al lado de la oreja.'),
];
const porId = Object.fromEntries(MOVILIDAD.map((x) => [x.id, x]));
export const ejMovilidad = (id) => porId[id] || null;

// Rutinas armadas (la de cadera y lumbar es la de quien calienta sentado: 90/90, zancada, lumbar, sentadilla, mariposa, gato-vaca)
export const RUTINAS_MOVILIDAD = {
  'cadera-lumbar': { n: '🍑 Cadera y lumbar', min: '8-10 min', ids: ['90-90', 'zancada-apertura', 'lumbar', 'sentadilla-profunda', 'mariposa', 'gato-vaca', 'isometrica-pared'] },
  pre: { n: '🏃 Pre-entreno', min: '5-8 min', ids: ['balanceo-pierna', 'balanceo-lateral', 'giro-tronco', 'skipping', '90-90', 'tobillo-pared'] },
  brazos: { n: '🦾 Día de brazos y espalda', min: '6-8 min', ids: ['circulos-hombro', 'rotacion-externa', 'pull-apart', 'angel-pared', 'rotacion-toracica', 'gato-vaca'] },
  post: { n: '🧘 Post-entreno', min: '8-12 min', ids: MOVILIDAD.filter((x) => ['cadera', 'tobillo', 'columna'].includes(x.g) && x.id !== 'isometrica-pared' && x.id !== 'lumbar').map((x) => x.id) },
  // Con imagen (la guía que se ve en 🔥 Calentamiento)
  espalda: { n: '🧘 Espalda', min: '6-8 min', img: 'movilidad/espalda.webp', ids: ['gato-vaca', 'postura-nino', 'rotacion-toracica', 'nino-lateral', 'cobra', 'torsion-sentado', 'lateral-pie', 'rodillas-pecho'] },
  piernas: { n: '🦵 Tren inferior', min: '8-10 min', img: 'movilidad/tren-inferior.webp', ids: ['flexores-cadera', 'isquiotibiales', 'cuadriceps', 'gluteos', 'aductores', 'pantorrilla', 'mariposa', 'figura-4', 'sentadilla-profunda'] },
  cuello: { n: '🙂 Cuello y rostro', min: '4-5 min', img: 'movilidad/cuello-rostro.webp', ids: ['cuello-extension', 'cuello-flexion', 'cuello-rotacion', 'apertura-mandibular', 'presion-lateral', 'labios', 'ojos', 'cejas', 'movilidad-mandibular'] },
};
// La rutina con imagen que es igual a tu lista (para mostrar su guía), o null
export const rutinaDeLista = (lista) => Object.entries(RUTINAS_MOVILIDAD).find(([, r]) => r.img && r.ids.length === lista.length && r.ids.every((id) => lista.includes(id)))?.[0] || null;
export const CONSEJOS_MOVILIDAD = [
  'Antes de entrenar: 5-8 min. Después: 8-12 min. Día de descanso: 12-15 min eligiendo 8-12.',
  '3-5 veces por semana; a diario si estás rígido o con molestias, y siempre antes del fútbol.',
  'Movimientos controlados, respiración profunda. No debe doler: solo tensión suave.',
];

// Tu lista: la que elegiste o, si no, la de pre-entreno
export const listaMovilidad = (config) => {
  const l = ((config || {}).movilidad || {}).lista;
  return (Array.isArray(l) && l.length ? l : RUTINAS_MOVILIDAD.pre.ids).filter((id) => porId[id]);
};
export const usaMovilidad = (config) => !!((config || {}).movilidad || {}).lista;

// Lo de hoy: { lista, hechos, faltan, completo }
export function movilidadDelDia(est, fecha) {
  const lista = listaMovilidad(est.config), marc = new Set((((est.dias || {})[fecha] || {}).movilidad) || []);
  const hechos = lista.filter((id) => marc.has(id));
  return { lista, hechos, faltan: lista.length - hechos.length, completo: lista.length > 0 && hechos.length === lista.length };
}
// ¿Calentaste hoy? null si no usas la lista (no frena nada); true/false si la usas
export const calentadoHoy = (est, fecha) => (usaMovilidad(est.config) ? movilidadDelDia(est, fecha).completo : null);

// Marcar/desmarcar un ejercicio (o todos). Devuelve la lista nueva de hechos
export function marcarMovilidad(hechos, id, lista) {
  const s = new Set(hechos || []);
  if (id === '*') return s.size >= lista.length ? [] : [...lista];
  if (s.has(id)) s.delete(id); else s.add(id);
  return [...s];
}
