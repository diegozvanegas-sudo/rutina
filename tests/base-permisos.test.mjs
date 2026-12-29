// Los permisos de la nube, con supabase/esquema.sql de verdad en un Postgres de prueba dentro de Node (PGlite): no toca la
// base real ni necesita internet. Lo de Supabase y microrrutas que el esquema da por hecho va imitado abajo.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const ESQUEMA = fs.readFileSync(new URL('../supabase/esquema.sql', import.meta.url), 'utf8');
const id = (n) => '00000000-0000-4000-a000-0000000000' + n;
const ANA = id('01'), BETO = id('02'), ENT = id('03'), ADMIN = id('04'), SIN = id('05'), ENT2 = id('06');
let db;

before(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text unique, last_sign_in_at timestamptz, instance_id uuid, aud text, role text, encrypted_password text,
      email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz, confirmation_token text,
      recovery_token text, email_change_token_new text, email_change text, email_change_token_current text, reauthentication_token text);
    create table auth.identities (id uuid primary key, user_id uuid references auth.users (id) on delete cascade, provider_id text, provider text, identity_data jsonb,
      last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
    create schema extensions; create extension pgcrypto schema extensions;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    create table public.accesos (usuario uuid references auth.users (id) on delete cascade, app text, primary key (usuario, app));
    revoke all on public.accesos from public, anon, authenticated;
    create function public.tiene_app(app text) returns boolean language sql stable security definer set search_path = public as
      $$ select exists (select 1 from public.accesos a where a.usuario = auth.uid() and a.app = tiene_app.app) $$;
    -- Supabase da estos permisos por defecto a todo lo nuevo de public: el esquema tiene que quitarlos
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  await db.exec(ESQUEMA);
  for (const [u, correo, rol] of [[ANA, 'ana@p.local', 'estudiante'], [BETO, 'beto@p.local', 'estudiante'], [ENT, 'ent@p.local', 'entrenador'], [ENT2, 'ent2@p.local', 'entrenador'], [ADMIN, 'admin@p.local', 'admin'], [SIN, 'sin@p.local', null]]) {
    await db.query('insert into auth.users (id, email) values ($1, $2)', [u, correo]);
    if (!rol) continue;
    await db.query(`insert into public.accesos values ($1, 'rutina')`, [u]);
    await db.query('insert into rutina.perfiles (usuario, rol) values ($1, $2)', [u, rol]);
  }
});
after(() => db.close());

// Como entra la API: con el rol anon o authenticated y el usuario del token
async function como(usuario, sql, args = []) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [usuario || '']);
  await db.exec('set role ' + (usuario ? 'authenticated' : 'anon'));
  try { const { rows } = await db.query(sql, args); return rows.length ? Object.values(rows[0])[0] : null; } finally { await db.exec('reset role'); }
}
const guardar = (u, datos, version) => como(u, 'select public.rutina_guardar($1::jsonb, $2, 999)', [JSON.stringify({ version: 1, rutina: [], ...datos }), version]);
const leer = (u) => como(u, 'select to_jsonb(x) from public.rutina_leer() x');
const invitar = (u, local) => como(u, 'select public.rutina_coach_invitar($1)', [local]);
const aceptar = (u, codigo) => como(u, 'select public.rutina_cliente_aceptar($1)', [codigo]);

test('el esquema se puede aplicar dos veces sin perder datos', async () => {
  await guardar(ANA, { nota: 'de Ana', cambio: 1 }, 1000);
  await db.exec(ESQUEMA);
  assert.equal((await leer(ANA)).datos.nota, 'de Ana');
});

test('todas las tablas de rutina tienen RLS y ninguna se lee ni se escribe desde la API', async () => {
  const { rows } = await db.query(`select c.relname t, c.relrowsecurity rls from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'rutina' and c.relkind = 'r'`);
  assert.ok(rows.length >= 9, 'tablas encontradas: ' + rows.length);
  for (const { t, rls } of rows) {
    assert.equal(rls, true, t + ' sin RLS');
    for (const u of [null, ANA, ADMIN]) {
      await assert.rejects(como(u, `select count(*) from rutina.${t}`), /permission denied/, t);
      await assert.rejects(como(u, `delete from rutina.${t}`), /permission denied/, t);
    }
  }
});

test('sin sesión no se ejecuta ninguna función (salvo crear la cuenta con código), y las internas no las ejecuta nadie', async () => {
  const { rows } = await db.query(`select n.nspname e, p.proname f, p.prosecdef definer, p.proconfig::text conf,
      has_function_privilege('anon', p.oid, 'execute') anon, has_function_privilege('authenticated', p.oid, 'execute') auth
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'rutina' or (n.nspname = 'public' and p.proname like 'rutina\\_%')`);
  // La única que se llama sin sesión, y solo así
  const registro = rows.find((x) => x.f === 'rutina_registrar');
  assert.deepEqual([registro.anon, registro.auth, registro.definer], [true, false, true]);
  assert.match(registro.conf || '', /search_path/);
  const publicas = rows.filter((x) => x.e === 'public' && x !== registro);
  assert.ok(publicas.length >= 20, 'funciones públicas: ' + publicas.length);
  for (const x of publicas) {
    assert.equal(x.anon, false, x.f + ' se puede ejecutar sin sesión');
    assert.equal(x.auth, true, x.f + ' no se puede ejecutar con sesión');
    assert.equal(x.definer, true, x.f + ' no es security definer');
    assert.match(x.conf || '', /search_path/, x.f + ' sin search_path fijo');
  }
  // Las de rutina quedan detrás del esquema, al que la API no entra
  for (const r of ['anon', 'authenticated']) assert.equal((await db.query(`select has_schema_privilege($1, 'rutina', 'usage') u`, [r])).rows[0].u, false);
});

test('una cuenta sin acceso a la app no lee, no guarda y no invita', async () => {
  for (const q of ['select public.rutina_version()', 'select public.rutina_leer()', `select public.rutina_guardar('{}'::jsonb, 1, 999)`, 'select public.rutina_historial()', 'select public.rutina_cambios(0)',
    'select public.rutina_mis_permisos()', `select public.rutina_coach_invitar('x')`, `select public.rutina_cliente_aceptar('x')`, 'select public.rutina_cliente_planes()']) {
    await assert.rejects(como(SIN, q), /Sin acceso a Rutina/, q);
  }
});

test('cada persona lee y restaura solo lo suyo', async () => {
  await guardar(ANA, { nota: 'secreto de Ana', cambio: 2 }, 2000);
  await guardar(BETO, { nota: 'de Beto', cambio: 1 }, 1000);
  assert.equal((await leer(BETO)).datos.nota, 'de Beto');
  assert.equal((await leer(ANA)).datos.nota, 'secreto de Ana');
  assert.equal(await leer(ADMIN), null, 'el admin tampoco lee por aquí lo de otros');
  const { rows } = await db.query('select id from rutina.historial where usuario = $1 limit 1', [ANA]);
  assert.equal(rows.length, 1, 'hay una copia de Ana en el historial');
  await assert.rejects(como(BETO, 'select public.rutina_restaurar($1)', [rows[0].id]));
  assert.equal((await leer(BETO)).datos.nota, 'de Beto');
});

test('lo de administrar es solo del admin, y siempre queda uno', async () => {
  const intentos = ['select public.rutina_admin_datos()', 'select public.rutina_admin_entrenadores()', 'select public.rutina_admin_errores()', `select public.rutina_admin_rol('${ANA}', 'admin')`,
    `select public.rutina_admin_permiso('seccion', 'gym', 'estudiante', null, false)`, `select public.rutina_admin_guardar_rol('x', 'X')`, `select public.rutina_admin_borrar_rol('cliente')`];
  for (const u of [ANA, ENT]) for (const q of intentos) await assert.rejects(como(u, q), /Solo el administrador/, q);
  assert.ok((await como(ADMIN, intentos[0])).usuarios.length >= 5);
  await assert.rejects(como(ADMIN, `select public.rutina_admin_rol('${ADMIN}', 'estudiante')`), /al menos un administrador/);
});

test('entrenador y cliente: solo ellos dos, y el resumen se borra al terminar', async () => {
  await assert.rejects(invitar(ANA, 'c1'), /rol de entrenador/);
  const inv = await invitar(ENT, 'c1');
  assert.match(inv.codigo, /^[0-9A-F]{12}$/);
  const dias = (new Date(inv.vence) - Date.now()) / 864e5;
  assert.ok(dias > 29 && dias < 31, 'vence en ' + dias + ' días');
  assert.equal((await invitar(ENT, 'c1')).codigo, inv.codigo, 'mientras sirva, es el mismo código');
  assert.match((await aceptar(ENT, inv.codigo)).error, /es tuyo/);
  assert.equal((await aceptar(ANA, ' ' + inv.codigo.toLowerCase())).entrenador, 'ent@p.local');
  assert.match((await aceptar(BETO, inv.codigo)).error, /otra persona/);
  await como(ENT, `select public.rutina_coach_publicar('c1', '{"nombre":"Ana"}'::jsonb)`);
  await como(ANA, 'select public.rutina_cliente_compartir($1::jsonb)', [JSON.stringify({ semanas: [{ n: 1, hechas: 20, plan: 25 }], finanzas: { saldo: 9 } })]);
  const [mio] = await como(ENT, 'select public.rutina_coach_clientes()');
  assert.equal(mio.resumen.semanas[0].hechas, 20);
  assert.equal(mio.resumen.finanzas, undefined, 'el servidor tira lo que no va en el resumen');
  assert.deepEqual(await como(ENT2, 'select public.rutina_coach_clientes()'), [], 'otro entrenador no lo ve');
  assert.deepEqual(await como(BETO, 'select public.rutina_cliente_planes()'), [], 'otra persona no recibe el plan');
  await como(ENT2, `select public.rutina_coach_terminar('c1')`);
  assert.equal((await como(ENT, 'select public.rutina_coach_clientes()')).length, 1, 'otro entrenador no lo puede cortar');
  await como(ENT, `select public.rutina_coach_terminar('c1')`);
  const { rows } = await db.query('select estado, resumen from rutina.asignaciones where codigo = $1', [inv.codigo]);
  assert.deepEqual(rows, [{ estado: 'terminado', resumen: null }]);
});

test('a quien le quitan el rol de entrenador deja de ver a sus clientes y no publica; al devolvérselo sigue igual', async () => {
  await invitar(ENT2, 'z1');
  await como(ENT2, `select public.rutina_coach_publicar('z1', '{"nombre":"Z"}'::jsonb)`);
  await db.query(`update rutina.perfiles set rol = 'estudiante' where usuario = $1`, [ENT2]);
  await assert.rejects(como(ENT2, 'select public.rutina_coach_clientes()'), /rol de entrenador/);
  await assert.rejects(como(ENT2, `select public.rutina_coach_publicar('z1', '{"nombre":"Y"}'::jsonb)`), /rol de entrenador/);
  await db.query(`update rutina.perfiles set rol = 'entrenador' where usuario = $1`, [ENT2]);
  assert.equal((await como(ENT2, 'select public.rutina_coach_clientes()')).length, 1);
  await como(ENT2, `select public.rutina_coach_terminar('z1')`);
});

test('la protección cuenta los clientes, y de las notas que se quitan queda una copia', async () => {
  const lista = (n) => Array.from({ length: n }, (_, i) => ({ id: 'c' + i })), notas = (n) => Object.fromEntries(lista(n).map((x) => [x.id, { titulo: 'n' }]));
  await guardar(BETO, { clientes: lista(12), notas: notas(40) }, 9e12);
  await assert.rejects(guardar(BETO, { clientes: [], notas: notas(40) }, 9e12 + 1), /Protección.*clientes: 12 → 0/);
  assert.equal(Number(await guardar(BETO, { clientes: lista(11), notas: {} }, 9e12 + 2)), 9e12 + 2);
  const { rows } = await db.query(`select motivo, cuenta->>'notas' n from rutina.historial where usuario = $1 order by guardado desc, id desc limit 1`, [BETO]);
  assert.deepEqual(rows, [{ motivo: 'quita datos', n: '40' }]);
});

test('un código vencido no sirve y al volver a invitar sale otro; los de antes no vencen', async () => {
  const inv = await invitar(ENT, 'c2');
  await db.query(`update rutina.asignaciones set vence = now() - interval '1 minute' where codigo = $1`, [inv.codigo]);
  assert.match((await aceptar(BETO, inv.codigo)).error, /venció/);
  const otro = await invitar(ENT, 'c2');
  assert.notEqual(otro.codigo, inv.codigo);
  assert.match((await aceptar(BETO, inv.codigo)).error, /no existe/);
  assert.equal((await aceptar(BETO, otro.codigo)).entrenador, 'ent@p.local');
  // Ya aceptado, que pase la fecha no corta la relación
  await db.query(`update rutina.asignaciones set vence = now() - interval '1 day' where codigo = $1`, [otro.codigo]);
  assert.equal((await invitar(ENT, 'c2')).codigo, otro.codigo);
  assert.equal((await aceptar(BETO, otro.codigo)).entrenador, 'ent@p.local');
  await db.query(`insert into rutina.asignaciones (entrenador, cliente_local, codigo) values ($1, 'viejo', 'AB12CD')`, [ENT]);
  assert.equal((await aceptar(ANA, 'ab12cd')).entrenador, 'ent@p.local');
});

test('tras 8 códigos malos hay que esperar', async () => {
  for (let i = 0; i < 8; i++) assert.match((await aceptar(ENT2, 'NOEXISTE')).error, /no existe/);
  assert.match((await aceptar(ENT2, 'NOEXISTE')).error, /Demasiados intentos/);
});

const crear = (codigo, correo, clave = 'clave-larga-1') => como(null, 'select public.rutina_registrar($1, $2, $3)', [codigo, correo, clave]);
const cuentas = async () => (await db.query('select count(*)::int n from auth.users')).rows[0].n;

test('crear la cuenta con el código: queda de cliente, solo con Rutina y conectada a su entrenador', async () => {
  const { codigo } = await invitar(ENT, 'nuevo1');
  await como(ENT, `select public.rutina_coach_publicar('nuevo1', '{"nombre":"Laura"}'::jsonb)`);
  assert.deepEqual(await crear(' ' + codigo.toLowerCase() + ' ', ' Laura@P.local '), { ok: true, entrenador: 'ent@p.local' });
  const { rows: [u] } = await db.query(`select id, encrypted_password = extensions.crypt('clave-larga-1', encrypted_password) clave, email_confirmed_at is not null confirmado from auth.users where email = 'laura@p.local'`);
  assert.deepEqual([u.clave, u.confirmado], [true, true]);
  assert.deepEqual((await db.query('select app from public.accesos where usuario = $1', [u.id])).rows, [{ app: 'rutina' }]);
  assert.equal((await db.query('select count(*)::int n from auth.identities where user_id = $1', [u.id])).rows[0].n, 1);
  assert.equal((await como(u.id, 'select public.rutina_mis_permisos()')).rol, 'cliente');
  assert.equal((await como(u.id, 'select public.rutina_cliente_planes()'))[0].plan.nombre, 'Laura');
  // El mismo código no crea otra cuenta
  assert.match((await crear(codigo, 'otra@p.local')).error, /ya se usó/);
});

test('sin un código vivo, o con datos malos, no se crea nada', async () => {
  const antes = await cuentas(), { codigo } = await invitar(ENT, 'nuevo2');
  for (const malo of [null, '', 'ABC', 'ZZZZZZZZZZZZ']) assert.match((await crear(malo, 'x@p.local')).error, /no sirve/);
  assert.match((await crear('000000000000', 'x@p.local')).error, /no existe/);
  await db.query(`insert into rutina.asignaciones (entrenador, cliente_local, codigo) values ($1, 'viejo6', 'AB12CE')`, [ENT]);
  assert.match((await crear('AB12CE', 'x@p.local')).error, /no sirve/, 'uno de 6 se puede adivinar');
  for (const correo of [null, '', 'sin-arroba', 'a@b', 'a b@c.co']) assert.match((await crear(codigo, correo)).error, /correo/);
  for (const clave of [null, '', '1234567', 'a'.repeat(73), 'ñ'.repeat(37)]) assert.match((await crear(codigo, 'x@p.local', clave)).error, /contraseña/);
  assert.match((await crear(codigo, 'ANA@p.local')).error, /ya tiene cuenta/);
  assert.equal(await cuentas(), antes);
  // Los intentos malos no gastan el código, pero vencido o cancelado ya no sirve
  await db.query(`update rutina.asignaciones set vence = now() - interval '1 minute' where codigo = $1`, [codigo]);
  assert.match((await crear(codigo, 'x@p.local')).error, /venció/);
  const otro = (await invitar(ENT, 'nuevo2')).codigo;
  await como(ENT, `select public.rutina_coach_terminar('nuevo2')`);
  assert.match((await crear(otro, 'x@p.local')).error, /no existe/);
  assert.equal(await cuentas(), antes);
});

test('con un código no se puede averiguar qué correos tienen cuenta: a los 10 deja de servir', async () => {
  const { codigo } = await invitar(ENT, 'nuevo4');
  for (let i = 0; i < 10; i++) assert.match((await crear(codigo, 'ana@p.local')).error, /ya tiene cuenta/);
  assert.match((await crear(codigo, 'ana@p.local')).error, /Demasiados intentos/);
  assert.match((await crear(codigo, 'libre@p.local')).error, /Demasiados intentos/);
  // Otra invitación empieza de cero
  await como(ENT, `select public.rutina_coach_terminar('nuevo4')`);
  assert.equal((await crear((await invitar(ENT, 'nuevo4')).codigo, 'libre@p.local')).ok, true);
});

test('el código de quien ya no es entrenador no crea cuentas', async () => {
  const { codigo } = await invitar(ENT2, 'nuevo3');
  await db.query(`update rutina.perfiles set rol = 'estudiante' where usuario = $1`, [ENT2]);
  assert.match((await crear(codigo, 'x@p.local')).error, /no existe/);
  await db.query(`update rutina.perfiles set rol = 'entrenador' where usuario = $1`, [ENT2]);
  assert.deepEqual(await crear(codigo, 'x@p.local'), { ok: true, entrenador: 'ent2@p.local' });
});
