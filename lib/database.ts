import type { SupabaseClient } from '@supabase/supabase-js';
import { DEMO_MODE } from './demo';

// Both are public by design: they only say which project to talk to. What a person may read or
// change is decided by the policies in supabase/migrations. Vercel fills them in when Supabase is
// connected. Next.js copies them in at build time, so their full names have to appear here.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when this copy keeps the quotes in a Supabase database. Otherwise it stays in the browser. */
export const HAS_DATABASE = !DEMO_MODE && Boolean(url && key);

/** Where this copy keeps the quotes, for the Data label. The demo shows what a deployed copy does. */
export const STORED_IN = HAS_DATABASE || DEMO_MODE ? 'user-database' : 'browser';

let shared: Promise<SupabaseClient> | null = null;

/** The one connection this page uses. Loaded only when there is a database. */
export function database(): Promise<SupabaseClient> {
  if (!HAS_DATABASE) throw new Error('no database is connected');
  shared ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!));
  return shared;
}
