// La conexión a la base de Supabase para las herramientas de esta carpeta. Usa DATABASE_URL de .env; si esta carpeta no
// tiene .env, toma el de microrrutas (mismo proyecto). El certificado del servidor se revisa contra el de Supabase
// (supabase/ca-supabase.crt, público): sin eso, alguien en la misma red podría hacerse pasar por la base.
import fs from 'node:fs';
import dotenv from 'dotenv';
import pg from 'pg';

export async function conectar() {
  const propio = new URL('../.env', import.meta.url);
  dotenv.config({ path: fs.existsSync(propio) ? propio : new URL('../../microrutas/.env', import.meta.url), quiet: true });
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL (en .env de esta carpeta o en el de microrutas)');
  const ca = fs.readFileSync(new URL('../supabase/ca-supabase.crt', import.meta.url), 'utf8');
  const db = new pg.Client({ connectionString: url.replace(/[?&]sslmode=[^&]*/, ''), ssl: { ca, rejectUnauthorized: true } });
  await db.connect();
  return db;
}
