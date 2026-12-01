import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  esc, rango, duracion, colores, contraste, COMBINACIONES, TEXTO_COLUMNA, normalizar, nuevaHoja, duplicar, referenciasEnOrden,
  nombreArchivo, plantilla, documento, habilidadesPortales, porLlenar, leerRuta, ponerRuta, revisarAlto, paraExportar, leerImportado, FRASES, frasesPara, faltaLlenar, hojasEnOrden,
} from '../src/hojas-de-vida.js';

// Sin las etiquetas que separan cada texto (no cambian lo que se ve): para comparar el HTML
const sp = (s) => s.replace(/<\/?span[^>]*>/g, '');

// Una hoja de prueba (inventada) con un ascenso en la misma empresa
const prueba = () => normalizar({
  nombre: 'Prueba', datos: { nombre: 'Ana Pérez', apellidos: 'Gómez', ciudad: 'Cali', telefono: '300 000 0000', correo: 'ana@correo.co' },
  titulo: 'Auxiliar administrativa', tituloPortales: 'Auxiliar Administrativa | Archivo', perfil: 'Perfil en primera persona.', perfilPortales: 'Perfil en tercera persona.',
  experiencia: [
    { empresa: 'Oficina Uno', ciudad: 'Cali', cargos: [{ cargo: 'Auxiliar', desde: '2025-05', hasta: '', vinetas: [{ t: 'Archivo de documentos.' }, { t: 'Solo en diseño.', en: 'diseno' }, { t: 'Solo en portales, más larga.', en: 'portales' }] }] },
    { empresa: 'Centro de llamadas', ciudad: 'Cali', nota: 'Ascenso a supervisora', cargos: [
      { cargo: 'Supervisora', desde: '2024-10', hasta: '2025-05', duracion: true, vinetas: ['Equipo de __ asesores.'] },
      { cargo: 'Agente', desde: '2023-08', hasta: '2024-09', vinetas: ['Ventas.'] }] },
  ],
  formacion: [{ titulo: 'Técnico', lugar: 'Colegio', fecha: '2022' }],
  herramientas: [{ nombre: 'Excel', nivel: 75 }], competencias: ['Orden'], idiomas: [{ nombre: 'Español', nivel: 'Nativo', pct: 100 }],
  fortalezas: ['Archivo'],
  referencias: [{ tipo: 'personal', nombre: 'P1', detalle: 'Operario', telefono: '1' }, { tipo: 'laboral', nombre: 'L1', detalle: 'Jefe · Empresa', telefono: '2' }, { tipo: 'personal', nombre: 'P2' }],
});

test('hojas de vida: escapar el texto (un < o un & no rompe la hoja)', () => {
  assert.equal(esc('a < b & "c"'), 'a &lt; b &amp; &quot;c&quot;');
  const h = prueba();
  h.datos.nombre = '<script>alert(1)</script>';
  h.experiencia[0].cargos[0].vinetas[0].t = 'Ventas & cobros <50%>';
  h.fortalezas = ['A&B'];
  for (const f of ['diseno', 'portales']) {
    const { cuerpo } = plantilla(h, f);
    assert.ok(!cuerpo.includes('<script>'), f);
    assert.ok(cuerpo.includes('&lt;SCRIPT&gt;') || cuerpo.includes('&lt;script&gt;'), f);
    assert.ok(cuerpo.includes('Ventas &amp; cobros &lt;50%&gt;'), f);
  }
  assert.ok(!/<title>[^<]*<script/i.test(documento(h, 'diseno')));
});

test('hojas de vida: fechas cortas, largas y duración', () => {
  assert.equal(rango('2025-05', ''), 'May 2025 – Actual');
  assert.equal(rango('2023-08', '2024-09', true), 'Agosto 2023 – Septiembre 2024');
  assert.equal(rango('', ''), '');
  assert.equal(duracion('2024-10', '2025-05'), '8 meses');
  assert.equal(duracion('2023-08', '2024-09'), '1 año y 2 meses');
  assert.equal(duracion('2020-01', '2021-12'), '2 años');
  assert.equal(duracion('2025-01', '', '2025-01'), '1 mes');
  assert.equal(duracion('mal', '2025-01'), '');
});

test('hojas de vida: diseño con ascenso en la misma empresa, viñetas por formato y la actual marcada', () => {
  const cuerpo = sp(plantilla(prueba(), 'diseno', '2026-11').cuerpo);
  assert.ok(cuerpo.includes('<div class="exp actual"><div class="t"><h4>Auxiliar</h4>May 2025 – Actual'));
  assert.ok(cuerpo.includes('<div class="emp">Oficina Uno · Cali</div>'));
  // La empresa arriba con todo su tiempo y cada cargo con sus fechas (y la duración si se pidió)
  assert.ok(cuerpo.includes('<h4>Centro de llamadas</h4>Ago 2023 – May 2025'));
  assert.ok(cuerpo.includes('<div class="emp">Cali · Ascenso a supervisora</div>'));
  assert.ok(cuerpo.includes('<div class="rol">Supervisora<small>Oct 2024 – May 2025 · 8 meses</small></div>'));
  assert.ok(cuerpo.includes('<div class="rol">Agente<small>Ago 2023 – Sep 2024</small></div>'));
  assert.ok(cuerpo.includes('Solo en diseño.') && !cuerpo.includes('Solo en portales'));
  assert.ok(cuerpo.indexOf('Supervisora') < cuerpo.indexOf('Agente'));
  // Título y perfil del diseño (no los de portales)
  assert.ok(cuerpo.includes('Perfil en primera persona.') && !cuerpo.includes('tercera persona'));
  assert.ok(cuerpo.includes('<h1 data-s="Nombre">Ana Pérez<br>Gómez</h1>'));
});

test('hojas de vida: portales a una columna, sin foto, cada cargo aparte y con lo propio de portales', () => {
  const h = prueba();
  h.foto = 'data:image/jpeg;base64,AAAA';
  const { cuerpo: html, css } = plantilla(h, 'portales'), cuerpo = sp(html);
  assert.ok(!cuerpo.includes('<img') && !cuerpo.includes('<table') && !cuerpo.includes('<svg'));
  assert.ok(/font-family:Arial,Arimo/.test(css));
  assert.ok(cuerpo.includes('<h1 data-s="Nombre">ANA PÉREZ GÓMEZ</h1>'));
  assert.ok(cuerpo.includes('Auxiliar Administrativa | Archivo') && cuerpo.includes('Perfil en tercera persona.'));
  assert.ok(cuerpo.includes('<div class="t">SupervisoraOctubre 2024 – Mayo 2025</div><div class="emp">Centro de llamadas – Cali</div>'));
  assert.ok(cuerpo.includes('<div class="t">AgenteAgosto 2023 – Septiembre 2024</div><div class="emp">Centro de llamadas – Cali</div>'));
  assert.ok(cuerpo.includes('Solo en portales, más larga.') && !cuerpo.includes('Solo en diseño'));
  assert.ok(cuerpo.includes('<div class="datos" data-s="Datos">Cali · 300 000 0000 · ana@correo.co</div>'));
  // Sin texto propio, el título y el perfil de portales son los del diseño
  const sin = prueba(); sin.tituloPortales = ''; sin.perfilPortales = '';
  assert.ok(plantilla(sin, 'portales').cuerpo.includes('Perfil en primera persona.'));
});

test('hojas de vida: referencias, las laborales primero (en las dos plantillas)', () => {
  const h = prueba();
  assert.deepEqual(referenciasEnOrden(h.referencias).map((r) => r.nombre), ['L1', 'P1', 'P2']);
  const d = sp(plantilla(h, 'diseno').cuerpo);
  assert.ok(d.indexOf('L1') < d.indexOf('P1') && d.indexOf('P1') < d.indexOf('P2'));
  // Corto: el teléfono en la misma línea (como en la hoja hecha a mano); largo: debajo
  assert.ok(d.includes('<i>Laboral</i><b>L1</b>Jefe · Empresa · 2</div>'));
  const largo = prueba(); largo.referencias[1].detalle = 'Jefe de Operaciones · Una empresa grande';
  assert.ok(sp(plantilla(largo, 'diseno').cuerpo).includes('Jefe de Operaciones · Una empresa grande<br>2</div>'));
  assert.ok(d.includes('<i>Personales</i><b>P1</b>'));
  assert.ok(!/<i>Personales<\/i><b>P2/.test(d), 'la etiqueta va solo en la primera de cada tipo');
  const p = sp(plantilla(h, 'portales').cuerpo);
  assert.ok(p.includes('<li><b>Laboral:</b> L1 – Jefe, Empresa – 2</li>'));
  assert.ok(p.indexOf('L1') < p.indexOf('P1'));
});

test('hojas de vida: habilidades de portales salen de las listas o de lo escrito para portales', () => {
  const h = prueba();
  assert.deepEqual(habilidadesPortales(h), [['Herramientas', 'Excel.'], ['Administrativas', 'Archivo.'], ['Personales', 'Orden.'], ['Idiomas', 'Español Nativo.']]);
  h.portales.herramientas = 'Excel (tablas), Word.';
  h.idiomas = [];
  assert.deepEqual(habilidadesPortales(h).map(([k, v]) => k + ':' + v), ['Herramientas:Excel (tablas), Word.', 'Administrativas:Archivo.', 'Personales:Orden.']);
});

test('hojas de vida: lo vacío no sale (sin secciones sin nada)', () => {
  const h = nuevaHoja('Vacía');
  h.datos.nombre = 'Solo Nombre';
  for (const f of ['diseno', 'portales']) {
    const { cuerpo } = plantilla(h, f);
    for (const s of ['Experiencia', 'Formación', 'Referencias', 'Herramientas', 'Fortalezas', 'Contacto', 'Habilidades']) assert.ok(!cuerpo.includes(s), f + ': ' + s);
  }
  assert.ok(!plantilla(h, 'diseno').cuerpo.includes('class="foto"'));
});

test('hojas de vida: colores que siempre se leen', () => {
  // Las combinaciones listas son exactas; la primera es la de la plantilla hecha a mano
  const c = colores({ principal: '#173a63', acento: '#3aa6a0' });
  assert.deepEqual([c.azul, c.azul2, c.acento, c.claro, c.linea], ['#173a63', '#24588f', '#3aa6a0', '#eef3f8', '#cfdbe8']);
  for (const x of COMBINACIONES) {
    assert.ok(contraste(TEXTO_COLUMNA, x.principal) >= 4.5, x.id + ' texto de la columna');
    assert.ok(contraste('#ffffff', x.secundario) >= 4.5, x.id + ' fechas');
    assert.ok(contraste('#ffffff', x.acento) >= 2.8, x.id + ' acento');
  }
  // Un amarillo claro de principal y de acento: se oscurecen y se avisa
  const claro = colores({ principal: '#ffe066', acento: '#fff3b0' });
  assert.ok(contraste(TEXTO_COLUMNA, claro.azul) >= 4.5);
  assert.ok(contraste('#ffffff', claro.azul2) >= 4.5);
  assert.ok(contraste('#ffffff', claro.acento) >= 2.8);
  assert.ok(claro.avisos.length >= 2);
  // Un color que no es color: el de siempre
  assert.equal(colores({ principal: 'rojo' }).azul, '#173a63');
});

test('hojas de vida: normalizar deja solo valores válidos', () => {
  const h = normalizar({ nombre: 5, foto: 'javascript:alert(1)', colores: { principal: 'red' }, herramientas: [{ nombre: 'X', nivel: 500 }], experiencia: [{ cargos: [{ desde: '2025-13', vinetas: ['a', { t: 'b', en: 'otro' }] }] }], referencias: [{ tipo: 'raro' }] });
  assert.equal(h.nombre, '5');
  assert.equal(h.foto, '');
  assert.equal(h.colores.principal, '#173a63');
  assert.equal(h.herramientas[0].nivel, 100);
  assert.equal(h.experiencia[0].cargos[0].desde, '');
  assert.deepEqual(h.experiencia[0].cargos[0].vinetas.map((v) => [v.t, v.en]), [['a', 'ambas'], ['b', 'ambas']]);
  assert.equal(h.referencias[0].tipo, 'laboral');
  assert.ok(normalizar({ foto: 'data:image/jpeg;base64,/9j/AAAA' }).foto);
});

test('hojas de vida: duplicar con ids nuevos, nombre del archivo y orden de la lista', () => {
  const h = prueba(), c = duplicar(h, '2026-11-30T00:00:00Z');
  assert.notEqual(c.id, h.id);
  assert.notEqual(c.experiencia[1].cargos[0].id, h.experiencia[1].cargos[0].id);
  assert.notEqual(c.experiencia[1].cargos[0].vinetas[0].id, h.experiencia[1].cargos[0].vinetas[0].id);
  assert.equal(c.nombre, 'Prueba (copia)');
  assert.equal(c.experiencia[1].cargos[0].vinetas[0].t, 'Equipo de __ asesores.');
  assert.equal(nombreArchivo(h, 'diseno'), 'Ana Pérez - Hoja de vida (diseño)');
  assert.equal(nombreArchivo(h, 'portales'), 'Ana Pérez - Hoja de vida (portales ATS)');
  assert.equal(nombreArchivo({ ...h, datos: { ...h.datos, nombre: 'A/B: "C"' } }, 'diseno'), 'A B C - Hoja de vida (diseño)');
  const est = { hojasVida: { a: { id: 'a', cambio: '2026-01-01' }, b: { id: 'b', cambio: '2026-06-01' } } };
  assert.deepEqual(hojasEnOrden(est).map((x) => x.id), ['b', 'a']);
});

test('hojas de vida: exportar e importar (y lo que no es una hoja no entra)', () => {
  const h = prueba(), texto = JSON.stringify(paraExportar(h));
  const vuelta = leerImportado(texto, '2026-11-30T00:00:00Z');
  assert.notEqual(vuelta.id, h.id);
  assert.equal(vuelta.datos.nombre, 'Ana Pérez');
  assert.equal(vuelta.experiencia[1].cargos.length, 2);
  assert.equal(plantilla(vuelta, 'portales').cuerpo, plantilla(h, 'portales').cuerpo);
  // Una hoja suelta (sin el sobre) también entra
  assert.equal(leerImportado(JSON.stringify({ datos: { nombre: 'X' } })).datos.nombre, 'X');
  for (const [mal, motivo] of [['', /vacío/], ['{', /json válido/], ['[]', /no tiene una hoja/], ['{"tipo":"otra-cosa","hoja":{}}', /no es una hoja de vida de Rutina/],
    ['{"hola":1}', /no tiene datos/], [JSON.stringify({ datos: { nombre: 'X' }, foto: 'data:text/html;base64,PHNjcmlwdD4=' }), /foto/]]) {
    assert.throws(() => leerImportado(mal), motivo, mal);
  }
});

test('hojas de vida: el aviso de «no cabe» dice qué sección se pasa y por cuánto', () => {
  const piezas = [{ seccion: 'Nombre', abajo: 40 }, { seccion: 'Experiencia laboral', abajo: 200 }, { seccion: 'Fortalezas para el cargo', abajo: 305 }];
  const r = revisarAlto({ formato: 'diseno', columnas: [{ nombre: 'izquierda', alto: 250, limite: 289, borde: 297, piezas: [] }, { nombre: 'derecha', alto: 305, limite: 291, borde: 297, piezas }] });
  assert.equal(r.cabe, false);
  assert.equal(r.avisos.length, 1);
  assert.match(r.avisos[0].texto, /columna derecha se pasa 14 mm y se cortaría desde «Fortalezas para el cargo»/);
  // Dentro del margen de abajo: se ve, pero se avisa
  const justa = revisarAlto({ formato: 'diseno', columnas: [{ nombre: 'izquierda', alto: 292, limite: 289, borde: 297, piezas: [{ seccion: 'Referencias', abajo: 292 }] }] });
  assert.equal(justa.cabe, true);
  assert.match(justa.avisos[0].texto, /Muy justa.*3 mm.*Referencias/);
  // Portales: lo que pasa del margen sigue en otra hoja
  const p = revisarAlto({ formato: 'portales', columnas: [{ nombre: 'hoja', alto: 300.4, limite: 287, borde: 297, piezas: [{ seccion: 'Habilidades', abajo: 280 }, { seccion: 'Referencias', abajo: 300.4 }] }] });
  assert.equal(p.cabe, false);
  assert.match(p.avisos[0].texto, /se pasa 13 mm y desde «Referencias» sigue en una segunda hoja/);
  assert.deepEqual(revisarAlto({ formato: 'portales', columnas: [{ nombre: 'hoja', alto: 250, limite: 287, borde: 297, piezas: [] }] }), { cabe: true, avisos: [] });
});

test('hojas de vida: frases por cargo, sin cifras inventadas', () => {
  const ids = FRASES.map((f) => f.id);
  for (const id of ['aux-admin', 'aux-inmob', 'call-agente', 'call-super', 'ventas', 'operario']) assert.ok(ids.includes(id), id);
  for (const f of FRASES) {
    assert.ok(f.vinetas.length >= 5 && f.perfil.length >= 1, f.id);
    for (const t of [...f.perfil, ...f.vinetas]) assert.ok(!/\d/.test(t), 'una frase trae un número inventado: ' + t);
  }
  assert.equal(frasesPara('Supervisora Encargada')[0].id, 'call-super');
  assert.equal(frasesPara('Auxiliar Inmobiliaria')[0].id, 'aux-inmob');
  assert.equal(frasesPara('Piloto').length, FRASES.length);
  assert.ok(faltaLlenar('equipo de __ asesores') && !faltaLlenar('equipo de 14 asesores'));
});

test('hojas de vida: avisa dónde quedó un «__» por llenar', () => {
  assert.deepEqual(porLlenar(prueba()), ['Experiencia (Supervisora)']);
  assert.deepEqual(porLlenar(nuevaHoja()), []);
});

test('hojas de vida: la sección solo la ve el admin (ni otro rol, ni el admin viendo como otro, ni sin nube)', async () => {
  const { ve, ponerPermisos, ponerVerComo, quitarPermisos, catalogo } = await import('../src/permisos.js');
  quitarPermisos();
  assert.equal(ve('seccion', 'hojas'), false, 'sin nube');
  assert.equal(ve('seccion', 'gym'), true);
  ponerPermisos('u', { rol: 'entrenador', reglas: [] });
  assert.equal(ve('seccion', 'hojas'), false, 'entrenador');
  ponerPermisos('u', { rol: 'admin', reglas: [] });
  assert.equal(ve('seccion', 'hojas'), true, 'admin');
  ponerVerComo('Cliente', { rol: 'cliente', reglas: [] });
  assert.equal(ve('seccion', 'hojas'), false, 'admin viendo como cliente');
  quitarPermisos();
  assert.ok(!catalogo('seccion').hojas, 'no sale para esconderla en Administrar');
});

test('hojas de vida: la plantilla no corta lo escrito aunque sea mucho', () => {
  const h = prueba();
  h.experiencia[0].cargos[0].vinetas = Array.from({ length: 60 }, (_, i) => ({ t: 'Viñeta ' + i }));
  for (const f of ['diseno', 'portales']) assert.ok(plantilla(h, f).cuerpo.includes('Viñeta 59'), f);
});

test('hojas de vida: campos por ruta (formulario y escribir sobre la hoja)', () => {
  const h = prueba(), x = h.experiencia[1], c = x.cargos[0], v = c.vinetas[0];
  assert.equal(leerRuta(h, 'datos.nombre'), 'Ana Pérez');
  assert.equal(leerRuta(h, 'experiencia.' + x.id + '.cargos.' + c.id + '.vinetas.' + v.id + '.t'), 'Equipo de __ asesores.');
  assert.equal(leerRuta(h, 'fortalezas.0'), 'Archivo');
  assert.equal(leerRuta(h, 'nada.de.esto'), undefined);
  assert.equal(leerRuta(h, 'experiencia.no-existe.empresa'), undefined);
  assert.ok(ponerRuta(h, 'experiencia.' + x.id + '.cargos.' + c.id + '.vinetas.' + v.id + '.t', '  Equipo de 14 asesores. '));
  assert.equal(v.t, 'Equipo de 14 asesores.');
  assert.equal(ponerRuta(h, 'datos.nombre', 'Ana Pérez'), false, 'igual: no cambia');
  assert.ok(ponerRuta(h, 'portales.herramientas', 'Excel, Word.'));
  assert.equal(h.portales.herramientas, 'Excel, Word.');
  // En las listas de textos, vacío quita
  assert.ok(ponerRuta(h, 'fortalezas.0', ''));
  assert.deepEqual(h.fortalezas, []);
  // No crea campos ni toca lo que no es texto
  assert.equal(ponerRuta(h, 'datos.raro', 'x'), false);
  assert.equal(ponerRuta(h, 'herramientas.' + h.herramientas[0].id + '.nivel', '5'), false);
  assert.equal(ponerRuta(h, 'id', 'x'), false);
});

test('hojas de vida: en la vista cada texto lleva su campo y el PDF sale sin marcas (y se ve igual)', () => {
  const h = prueba();
  for (const f of ['diseno', 'portales']) {
    const ed = plantilla(h, f, '2026-11', { editable: true }).cuerpo, pdf = plantilla(h, f, '2026-11').cuerpo;
    assert.ok(!/data-(ruta|abrir)/.test(pdf), f + ': el PDF lleva marcas');
    assert.equal(ed.replace(/ data-(ruta|abrir)="[^"]*"/g, ''), pdf, f + ': lo editable cambia lo que se ve');
    // Cada ruta marcada existe en la hoja
    for (const [, ruta] of ed.matchAll(/data-ruta="([^"]*)"/g)) assert.notEqual(leerRuta(h, ruta.replace(/&amp;/g, '&')), undefined, f + ': ' + ruta);
    assert.ok(ed.includes('data-abrir="experiencia"'), f);
  }
  const d = plantilla(h, 'diseno', '2026-11', { editable: true }).cuerpo;
  assert.ok(d.includes('data-ruta="perfil"') && d.includes('data-ruta="datos.nombre"') && d.includes('data-ruta="fortalezas.0"'));
  // Portales: se edita lo que se ve (el título propio de portales si lo hay)
  assert.ok(plantilla(h, 'portales', '', { editable: true }).cuerpo.includes('data-ruta="tituloPortales"'));
  const sin = prueba(); sin.tituloPortales = '';
  assert.ok(plantilla(sin, 'portales', '', { editable: true }).cuerpo.includes('<div class="cargo" data-s="Cargo" data-ruta="titulo">'));
});
