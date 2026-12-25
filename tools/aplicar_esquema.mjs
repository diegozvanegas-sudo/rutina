// Crea el esquema "rutina" (supabase/esquema.sql) en la base de Supabase.
// Usa DATABASE_URL de .env; si esta carpeta no tiene .env, toma el de microrrutas (mismo proyecto).
import fs from 'node:fs';
import { conectar } from './base.mjs';

const db = await conectar();
try {
  await db.query(fs.readFileSync(new URL('../supabase/esquema.sql', import.meta.url), 'utf8'));
  const { rows } = await db.query("select count(*)::int n from rutina.estado");
  console.log('Esquema rutina listo (' + rows[0].n + ' usuario(s) con datos guardados).');
} finally {
  await db.end();
}
