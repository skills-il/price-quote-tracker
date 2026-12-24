'use server';

import { createClient } from '@supabase/supabase-js';
import { HAS_DATABASE } from '@/lib/database';
import { checkSetupCode } from '@/lib/setup-code';
import { MIN_PASSWORD, type OwnerResult } from '@/lib/account';

// The only code that uses the secret key. It runs on the server and does two things: say whether
// this copy already has an owner, and create that owner once.
function admin() {
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!HAS_DATABASE || !secret) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function ownerState(): Promise<'none' | 'exists' | 'not-configured' | 'unreachable'> {
  const db = admin();
  if (!db) return 'not-configured';
  const { data, error } = await db.from('members').select('user_id').eq('is_owner', true).limit(1);
  if (error) return 'unreachable';
  return data.length > 0 ? 'exists' : 'none';
}

/** Whoever has the setup code becomes the owner of a new copy. After that this always answers 'exists'. */
export async function createOwner(email: unknown, password: unknown, code: unknown): Promise<OwnerResult> {
  // A server action is a public address, so nothing about its input can be assumed.
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 72) return 'failed';
  const db = admin();
  if (!db) return 'not-configured';
  const state = await ownerState();
  if (state !== 'none') return state === 'exists' ? 'exists' : 'failed';
  const allowed = checkSetupCode(code, process.env.SETUP_CODE);
  if (allowed === 'wrong') return 'wrong-code';
  if (allowed !== 'ok') return allowed === 'not-set' ? 'code-not-set' : 'code-too-short';
  if (password.length < MIN_PASSWORD) return 'weak-password';

  // Confirmed at once: a new Supabase project can not send email to everyone.
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (error.code === 'email_exists') return 'email-taken';
    return error.code === 'weak_password' ? 'weak-password' : 'failed';
  }
  const added = await db.from('members').insert({ user_id: data.user.id, is_owner: true });
  if (!added.error) return 'created';
  // Two people at the same moment: the database lets one of them in.
  await db.auth.admin.deleteUser(data.user.id);
  return added.error.code === '23505' ? 'exists' : 'failed';
}
