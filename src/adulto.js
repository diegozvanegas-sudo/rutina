// 🧭 Vida adulta: lo de las imágenes «Capturas que todo joven adulto debería tener» en una sección. Seis temas (hogar,
// cocinar, casa, sin agotarte, no olvidar y compras), cada uno con bloques plegables: listas para marcar que se reinician
// solas (cada día, semana o mes), listas de "lo tengo" que no se reinician y consejos para leer. Sin pantalla, para poder
// probarlo; la pantalla está en src/react/pantallas/Adulto.tsx.
// Guardado: est.adulto.marcas = { 'bloque@periodo': { item: true } } (periodo: la fecha, el lunes de la semana, AAAA-MM o 'siempre')
import { e, guardar } from './estado.js';
import { iso, sumarDias, lunesDeFecha } from './fechas.js';
import { adivinarCategoria, claveCompra, pendientes } from './compras.js';

// cada: 'dia' | 'semana' | 'mes' (se reinicia), 'siempre' (lo tengo / ya lo hago) o null (para leer)
const B = (id, titulo, cada, items, nota) => ({ id, titulo, cada, items: items.map((x, i) => (typeof x === 'string' ? { id: id + i, t: x } : { id: id + i, ...x })), nota });

export const TEMAS = [
  { id: 'hogar', icono: '🧽', nombre: 'Hogar', intro: 'La rutina mínima para que la casa no se te venga encima: poco cada día y nada se acumula.', bloques: [
    B('hd', 'Cada día', 'dia', ['Hacer la cama', 'Abrir las ventanas', 'Lavar los platos', 'Limpiar la estufa', 'Guardar lo que esté fuera de lugar', 'Sacar la basura si está llena', 'Dejar la cocina mínimamente organizada']),
    B('hs', 'Cada semana', 'semana', ['Lavar la ropa', 'Cambiar las sábanas', 'Limpiar el baño', 'Barrer o trapear el piso', 'Organizar las superficies', 'Limpiar la nevera rápido', 'Revisar los alimentos por vencer']),
    B('hm', 'Cada mes', 'mes', ['Limpiar los armarios', 'Organizar los cajones', 'Limpiar la cocina y el horno a fondo', 'Lavar la caneca de la basura', 'Revisar productos acumulados', 'Desechar lo que no usas']),
  ] },
  { id: 'cocinar', icono: '🍚', nombre: 'Cocinar', intro: 'Cinco preparaciones base resuelven casi todas las comidas de la semana. Cocinar en cantidad una vez es lo que evita el domicilio.', bloques: [
    B('cs', 'Cocina base de la semana', 'semana', ['Arroz en cantidad', 'Frijoles y congelar en porciones', 'Pollo sazonado en cantidad y congelado', 'Huevos cocidos para los días sin energía']),
    B('ca', '🍚 Arroz', null, ['Aprende la medida básica: 1 taza de arroz por 2 de agua, sal y un chorrito de aceite', 'Haz cantidad suficiente para 3-4 días', 'Guárdalo bien: frío y tapado, en la nevera hasta 4 días', 'Úsalo como base para varias preparaciones: con huevo, con pollo, arroz frito']),
    B('cf', '🫘 Frijoles', null, ['Congela porciones individuales', 'Sazónalos de forma simple: hogao, comino y sal', 'Haz una cantidad mayor: es el mismo trabajo', 'Te facilitan las comidas de toda la semana']),
    B('cp', '🍗 Pollo', null, ['Aprende un sazonado básico: ajo, sal, pimienta y un ácido (limón o vinagre)', 'Prepáralo en cantidad y congélalo', 'Úsalo en distintas recetas: arroz, pasta, ensalada, wrap', 'Evita depender de comida ya hecha']),
    B('ch', '🥚 Huevos', null, ['Omelette', 'Huevo revuelto', 'Huevo cocido', 'Es la solución rápida cuando falta energía para cocinar']),
    B('cn', '🍝 Pasta', null, ['Las salsas simples salvan: tomate, ajo y aceite', 'Úsala con verduras y proteína juntas', 'Es una opción rápida y nutritiva', 'Evita que termines pidiendo domicilio']),
    B('cc', 'Ten en casa (facilitan mucho)', 'siempre', ['Ajo congelado o en pasta', 'Verduras congeladas', 'Sazonadores simples', 'Comidas ya listas en el congelador', 'Preparaciones repetidas, sin culpa'], 'Comer lo mismo varios días no es fracasar: es lo que hace que el plan se cumpla.'),
  ] },
  { id: 'casa', icono: '🏠', nombre: 'Casa', intro: 'Sistemas que hacen que la casa funcione sola. Marca los que ya tienes armados: no se reinician.', bloques: [
    B('kc', 'Cocina', 'siempre', ['Lo básico siempre en el mismo lugar', 'El fregadero lo más limpio posible', 'Porciones de comida individuales congeladas', 'Revisas la nevera antes de hacer compras']),
    B('kr', 'Ropa', 'siempre', ['La ropa separada por categoría', 'Lavas antes de que se acumule todo', 'Doblas y guardas el mismo día', 'Tienes ropa «comodín» para el día a día']),
    B('kd', 'Documentos', 'siempre', ['Carpeta de documentos', 'Cuentas organizadas', 'Guardas los comprobantes importantes', 'Digitalizas lo que se pueda (foto a 🖼️ Imágenes)']),
    B('kl', 'Limpieza', 'siempre', ['Sigues una rutina mínima definida (🧽 Hogar)', 'Limpieza rápida antes de que el desorden se descontrole', 'Productos de limpieza a la mano']),
    B('kf', 'Cosas que facilitan mucho la vida', 'siempre', ['Cesto para la ropa sucia', 'Productos de limpieza básicos', 'Paño extra', 'Bolsas de basura de repuesto', 'Caja organizadora', 'Recipientes para alimentos', 'Artículos esenciales duplicados', 'Comidas congeladas listas', 'Lista de pendientes']),
  ] },
  { id: 'energia', icono: '🔋', nombre: 'Sin agotarte', intro: 'El agotamiento mental viene de muchas decisiones y pendientes abiertos, no de trabajar mucho. Esto los cierra.', bloques: [
    B('ed', 'Plan de hoy', 'dia', ['Elegí 1 tarea grande, 3 medianas y 5 pequeñas', 'Empecé por la más difícil (cómete la rana)', 'Lo de menos de 2 minutos lo hice de una', 'Trabajé en bloques de 25 minutos con descanso'], 'La rana es la tarea que más pereza da: hecha primero, el resto del día se siente liviano.'),
    B('e2', '⏱ Regla de los 2 minutos', null, ['Si algo toma menos de 2 minutos, hazlo ya', 'Evita que los pendientes pequeños se acumulen', 'Reduce la carga mental']),
    B('e5', '🚀 Regla de los 5 segundos', null, ['Cuenta 5-4-3-2-1 y muévete', 'No esperes a tener motivación', 'Rompe la resistencia del comienzo']),
    B('ep', '🍅 Técnica pomodoro', null, ['25 minutos de enfoque', '5 minutos de descanso', 'Repite los ciclos', 'Cada 4 ciclos, un descanso más largo']),
    B('e1', '1-3-5 diaria', null, ['1 tarea grande', '3 tareas medianas', '5 tareas pequeñas']),
    B('er', '🐸 Cómete la rana', null, ['Empieza por la tarea más difícil', 'Resuelve primero lo más pesado', 'Te da impulso para el resto del día']),
    B('en', '🚫 Lista de «no hacer»', null, ['Identifica las tareas innecesarias', 'Delega cuando sea posible', 'Protege tu energía mental']),
  ] },
  { id: 'olvidar', icono: '🧠', nombre: 'No olvidar', intro: 'Tu mente no fue hecha para almacenar todo. Repetir sistemas funciona mejor que la motivación.', bloques: [
    B('os', 'Tu sistema básico', 'siempre', [
      { t: 'Carpeta de documentos', ir: '#imagenes', d: '🖼️ Imágenes' }, { t: 'Notas en el celular', ir: '#notas', d: '📝 Notas' }, { t: 'Calendario', ir: '#calendario', d: '📅 Calendario' },
      { t: 'Lista de compras fija', ir: '#compras', d: '🛒 Compras' }, { t: 'Lista de tareas simple', ir: '#recordatorios', d: '🔔 Recordatorios' }, { t: 'Rutina semanal mínima', ir: '#adulto/hogar', d: '🧽 Hogar' },
    ], 'Cada cosa ya tiene su lugar en la app: toca el enlace.'),
    B('oc', 'Deja de guardar todo «en la cabeza»', null, ['Anótalo inmediatamente', 'Usa recordatorios sin vergüenza', 'Pon el compromiso en el calendario en el momento', 'Ten un solo lugar fijo para toda la información']),
    B('oa', 'Lo que más te ayuda', null, ['Checklists', 'Agenda', 'Alarmas', 'Rutina repetida', 'Dejar los objetos importantes siempre en el mismo lugar', 'Sacar las tareas de la cabeza']),
    B('om', 'Lo que perjudica tu memoria', null, ['Exceso de estímulos', 'Dormir mal', 'Ansiedad', 'Tratar de hacer mil cosas al mismo tiempo', 'Exceso de información', 'No anotar nada']),
    B('ol', 'Reglas importantes', null, ['Tu mente no fue hecha para almacenar todo', 'La organización reduce la carga mental', 'Repetir sistemas funciona mejor que la motivación', 'Cuantas menos decisiones, menos desgaste mental']),
  ] },
  { id: 'compras', icono: '🛒', nombre: 'Compras', intro: 'Cómo hacer el mercado sin gastar una fortuna. Las dos primeras listas se reinician cada semana.', bloques: [
    B('pa', 'Antes de salir', 'semana', ['Revisé lo que ya tengo en casa', 'Hice la lista (y la voy a seguir)', 'Definí un límite de gasto', 'No voy con hambre', 'Pensé en comidas, no en productos sueltos', 'Planeé comidas con ingredientes parecidos']),
    B('ps', 'En el supermercado', 'semana', ['Empecé por los alimentos básicos', 'Comparé precios por peso o tamaño', 'Evité el pasillo de «tentaciones»', 'No compré algo solo porque estaba en promoción', 'Prioricé alimentos naturales y versátiles'], 'Si vas cansado o ansioso, evita el pasillo de dulces y paquetes: ahí se va la plata.'),
    B('pb', 'Básicos que facilitan la vida', 'siempre', ['Arroz', 'Frijoles', 'Huevos', 'Pasta', 'Verduras congeladas', 'Frutas fáciles', 'Pan', 'Proteína congelada', 'Avena', 'Yogur', 'Salsa de tomate', 'Queso', 'Condimentos básicos'], 'Marca los que tienes en casa; los que no, pásalos a la lista del mercado.'),
    B('pg', 'Lo que te hace gastar más sin darte cuenta', null, ['Pedir comida por aplicación con frecuencia', 'Comprar sin lista', 'Desperdiciar comida', 'Comprar productos «fitness» sin necesidad', 'Ir al supermercado varias veces por semana', 'Comprar ingredientes elaborados que nunca usas']),
  ] },
  { id: 'emergencia', icono: '🆘', nombre: 'Emergencia', intro: 'Lo que alguien necesita saber si te pasa algo. Tus datos se guardan solo en este celular, nunca en la nube.', bloques: [
    B('ue', 'Estar preparado', 'siempre', ['Ficha médica en el celular (se ve con la pantalla bloqueada): en iPhone, Salud → Ficha médica; en Android, Ajustes → Seguridad y emergencia', 'Mis contactos de emergencia marcados en el celular', 'Alguien de confianza tiene copia de mis llaves', 'Botiquín en casa y en la maleta del gym (curas, venda, analgésico)', 'Sé el número de emergencias: 123', 'Alguien sabe dónde está mi carpeta de documentos'], 'Lo más útil es la ficha médica del celular: los paramédicos la buscan primero, y la puedes llenar con lo que anotes abajo.'),
  ] },
  { id: 'trucos', icono: '💡', nombre: 'Trucos', intro: 'Pequeños cambios que ahorran tiempo, plata y cabeza. Marca los que ya haces: la meta es sumar uno por semana, no todos de una.', bloques: [
    B('tc', '🍳 Cocina y comida', 'siempre', ['Congela en bolsas planas y con fecha: se descongelan rápido y se apilan', 'Marina el pollo en la misma bolsa en la que lo congelas', 'Pica cebolla, pimentón y cilantro de una vez y congélalos en porciones', 'Pasa al refrigerador lo de mañana la noche anterior (no al mesón)', 'Cocina arroz de más: el del otro día es el mejor para arroz frito', 'Limpia mientras se cocina: al servir ya no hay loza acumulada', 'Huevos cocidos: 10-12 minutos y a agua fría, se pelan solos', 'Pan y arepas al congelador: del congelador directo al sartén o la tostadora']),
    B('tl', '🧹 Limpieza y orden', 'siempre', ['Regla de un toque: lo que coges lo guardas en su sitio, no «por ahora» en la silla', '10 minutos de recoger antes de dormir: amaneces con la casa en orden', 'Limpia de arriba hacia abajo y de lo seco a lo húmedo', 'Microondas: una taza de agua con limón 3 minutos y se limpia con un paño', 'Cada cosa se limpia donde se usa: un kit en el baño y otro en la cocina', 'La ropa limpia se dobla al sacarla, no se deja «para después» en la cama', 'Desagüe lento: bicarbonato, vinagre y agua caliente antes de llamar a alguien']),
    B('tp', '💰 Plata', 'siempre', ['El día que te pagan, primero el ahorro (automático) y luego gastas lo que queda', 'Separa la plata en bolsillos: gastos fijos, mercado, ahorro y libre', 'Antes de una compra grande, espera 48 horas (o ponla en ✨ Deseos)', 'Revisa cada mes las suscripciones y cancela las que no usas', 'Compara el precio por kilo o por unidad, no el precio de la etiqueta', 'Lo básico en tiendas de descuento; lo especial donde valga la pena', 'Paga las cuentas fijas con débito automático y una alerta un día antes', 'Anota el gasto en el momento: al final del mes nadie se acuerda']),
    B('td', '📱 Celular y digital', 'siempre', ['Notificaciones solo de personas; las apps no te interrumpen', 'Foto de la cédula, licencia y carnés en una carpeta del celular', 'Gestor de contraseñas y verificación en dos pasos en el correo y el banco', 'Respaldo automático de las fotos en la nube', 'No molestar programado en la noche', 'En la pantalla de inicio solo las apps que te ayudan; las que te roban tiempo, a una carpeta', 'Correo: borra o archiva en el momento; la bandeja no es una lista de tareas']),
    B('tb', '😴 Cuerpo y salud', 'siempre', ['La maleta del gym lista la noche anterior', 'Botella de agua siempre a la vista: se toma lo que se ve', 'La alarma lejos de la cama: te obliga a pararte', 'Luz del sol los primeros 10-15 minutos del día', 'Chequeo médico una vez al año y odontólogo cada 6 meses', 'Un botiquín básico en casa: acetaminofén, curas, suero oral, termómetro', 'Si te cuesta dormir, misma hora de acostarte todos los días, también el fin de semana']),
    B('tt', '🗂️ Trámites y papeles', 'siempre', ['Fechas de vencimiento (SOAT, tecnomecánica, licencia, pasaporte) en 🔔 Recordatorios', 'Los certificados (EPS, pensión, laboral, bancarios) casi todos se descargan en línea: no hagas fila', 'Los trámites presenciales, a primera hora y con cita', 'Lleva siempre fotocopias, lapicero y los documentos en una carpeta', 'Guarda los comprobantes de pago hasta que salga el siguiente', 'Cada año, antes de la declaración de renta, junta los certificados en una sola carpeta']),
    B('tm', '🧠 Menos decisiones', 'siempre', ['Desayuno casi siempre igual: una decisión menos cada mañana', 'Un menú que rota cada 2 semanas', 'Ropa «uniforme»: pocas combinaciones que te gustan', 'Si X, entonces Y: «si llueve, entreno en casa»', 'Decide la noche anterior lo de mañana: ropa, comida y la tarea grande', 'Si dudas entre dos opciones parecidas, elige la primera: ambas sirven']),
  ] },
];

export const temaDe = (id) => TEMAS.find((t) => t.id === id) || TEMAS[0];
export const bloqueDe = (id) => { for (const t of TEMAS) for (const b of t.bloques) if (b.id === id) return b; return null; };

// El periodo de un bloque en una fecha: la fecha (día), el lunes (semana), AAAA-MM (mes) o 'siempre'
export function periodo(cada, fecha = iso()) {
  return cada === 'dia' ? fecha : cada === 'semana' ? lunesDeFecha(fecha) : cada === 'mes' ? fecha.slice(0, 7) : 'siempre';
}
const clave = (b, fecha) => b.id + '@' + periodo(b.cada, fecha);
export const marcasDe = (b, fecha = iso(), est = e()) => (((est.adulto || {}).marcas || {})[clave(b, fecha)]) || {};
export const hechos = (b, fecha = iso(), est = e()) => b.items.filter((x) => marcasDe(b, fecha, est)[x.id]).length;

// Marca o desmarca un ítem; borra los periodos viejos (más de 40 días) para que no crezca sin fin
export function marcar(bloqueId, itemId, fecha = iso()) {
  const est = e();
  const b = bloqueDe(bloqueId);
  if (!b || !b.cada || !b.items.some((x) => x.id === itemId)) return false;
  const m = ((est.adulto ??= {}).marcas ??= {}), k = clave(b, fecha), h = (m[k] ??= {});
  if (h[itemId]) delete h[itemId]; else h[itemId] = true;
  if (!Object.keys(h).length) delete m[k];
  const limite = sumarDias(fecha, -40);
  for (const x of Object.keys(m)) { const p = x.split('@')[1]; if (p !== 'siempre' && (p.length === 7 ? p + '-31' : p) < limite) delete m[x]; }
  guardar();
  return !!h[itemId];
}

// Avance de un tema: lo marcable que toca hoy (día, semana y mes; sin «lo tengo»)
export function avanceTema(t, fecha = iso(), est = e()) {
  let hechas = 0, total = 0;
  for (const b of t.bloques) if (b.cada && b.cada !== 'siempre') { hechas += hechos(b, fecha, est); total += b.items.length; }
  return { hechas, total };
}

// 🛒 Los básicos que no tienes marcados, a la lista del mercado (sin repetir lo que ya está pendiente). Devuelve los agregados
export function basicosAlMercado(hoy = iso()) {
  const est = e(), b = bloqueDe('pb'), m = marcasDe(b, hoy, est), compras = (est.compras ??= { lista: [], veces: {} }); compras.lista ??= [];
  const ya = new Set(pendientes(compras.lista, 'mercado').map((x) => claveCompra(x.nombre)));
  const nuevos = b.items.filter((x) => !m[x.id] && !ya.has(claveCompra(x.t)))
    .map((x, i) => ({ id: 'a' + Date.now().toString(36) + i, tipo: 'mercado', nombre: x.t, creado: hoy, hecho: false, cat: adivinarCategoria(x.t) }));
  compras.lista.push(...nuevos);
  if (nuevos.length) guardar();
  return nuevos;
}
