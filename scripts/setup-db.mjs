// Creates or updates the tables. Runs before every build, so a deploy needs no terminal.
// Without POSTGRES_URL_NON_POOLING there is no database and the App keeps the quotes in the browser.
// Uses the same history table as the Supabase CLI, so `supabase db push` and this script agree.
import { readdirSync, readFileSync } from 'node:fs';
import pg from 'pg';

const url = process.env.POSTGRES_URL_NON_POOLING;
if (!url || process.env.NEXT_PUBLIC_DEMO_MODE === '1') {
  console.log('setup-db: no database connected, nothing to do.');
  process.exit(0);
}
// A preview of a branch usually shares the real database. A change nobody merged must not reach it.
if (process.env.VERCEL_ENV === 'preview') {
  console.log('setup-db: this is a preview, so the tables are left as they are.');
  process.exit(0);
}

/** Supabase signs its databases with its own certificate. Check it, instead of trusting any server. */
export function connection(raw) {
  const u = new URL(raw);
  if (!/\.supabase\.(com|co)$/.test(u.hostname)) return { connectionString: raw };
  u.search = '';
  return { connectionString: u.href, ssl: { ca: readFileSync(new URL('../supabase/prod-ca-2021.crt', import.meta.url), 'utf8') } };
}

const folder = new URL('../supabase/migrations/', import.meta.url);
const files = readdirSync(folder).filter((f) => /^\d{14}_.+\.sql$/.test(f)).sort();
let db;

try {
  db = new pg.Client({ ...connection(url), connectionTimeoutMillis: 20_000 });
  await db.connect();
  await db.query('begin');
  // Two deploys at once wait for each other. The lock ends with the transaction.
  await db.query('select pg_advisory_xact_lock(7203116)');
  await db.query('create schema if not exists supabase_migrations');
  await db.query('create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text)');
  const { rows } = await db.query('select version from supabase_migrations.schema_migrations');
  const done = new Set(rows.map((r) => r.version));
  for (const file of files) {
    const version = file.slice(0, 14);
    if (done.has(version)) continue;
    const sql = readFileSync(new URL(file, folder), 'utf8');
    await db.query(sql);
    await db.query('insert into supabase_migrations.schema_migrations (version, statements, name) values ($1, $2, $3)', [version, [sql], file.slice(15, -4)]);
    console.log(`setup-db: ran ${file}`);
  }
  await db.query("notify pgrst, 'reload schema'");
  await db.query('commit');
  console.log('setup-db: the tables are ready.');
} catch (error) {
  // Never print the error object: it can hold the whole address, password included.
  if (error.code === 'ERR_INVALID_URL') {
    console.error('setup-db: POSTGRES_URL_NON_POOLING is not a valid address. If the password has characters like / # ? @, write them percent-encoded (/ is %2F).');
  } else {
    console.error(`setup-db: could not prepare the database. ${error.message}`);
    console.error('If this is a free Supabase project it may be paused. Open it at supabase.com, resume it, and deploy again.');
  }
  process.exitCode = 1;
} finally {
  await db?.end().catch(() => {});
}
