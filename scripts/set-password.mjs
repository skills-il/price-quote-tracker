// Sets a new password for the owner of this copy. For when it was forgotten.
// Usage: npm run db:password   (needs the settings in .env.local, see docs/setup.md)
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run: npx vercel env pull .env.local');
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: owner, error } = await db.from('members').select('user_id').eq('is_owner', true).maybeSingle();
if (error || !owner) {
  console.error(error ? `Could not read the owner. ${error.message}` : 'This copy has no owner yet. Open the App to create one.');
  process.exit(1);
}
const password = randomBytes(12).toString('base64url');
const { data, error: failed } = await db.auth.admin.updateUserById(owner.user_id, { password });
if (failed) {
  console.error(`Could not change the password. ${failed.message}`);
  process.exit(1);
}
console.log(`New password for ${data.user.email}: ${password}`);
