import type { Session, SupabaseClient } from '@supabase/supabase-js';
import type { Line } from '../../supabase/functions/_shared/scenes';
import { merge, parse, type Progress } from './progress';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const configured = !!(url && key);

let client: Promise<SupabaseClient> | null = null;
const sb = () => client ??= import('@supabase/supabase-js').then(m => m.createClient(url!, key!));

export const onSession = (fn: (s: Session | null) => void) => {
  if (!configured) return () => {};
  let off = () => {}, dead = false;
  sb().then(c => { if (!dead) { const { data } = c.auth.onAuthStateChange((_e, s) => fn(s)); off = () => data.subscription.unsubscribe(); } });
  return () => { dead = true; off(); };
};
export const signIn = async (email: string) => {
  const { error } = await (await sb()).auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split(/[?#]/)[0] } });
  if (error) throw error;
};
export const signOut = async () => { await (await sb()).auth.signOut(); };

/** Lit la version en ligne, fusionne, réécrit. Rend l'état fusionné. */
export const sync = async (userId: string, local: Progress): Promise<Progress> => {
  const c = await sb();
  const { data, error } = await c.from('progress').select('data').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  const all = data ? merge(local, parse(data.data)) : local;
  const { error: e2 } = await c.from('progress').upsert({ user_id: userId, data: all, updated_at: new Date().toISOString() });
  if (e2) throw e2;
  return all;
};

export interface TurnReply { lines: Line[]; verdict: 'ok' | 'petit' | 'faux'; fix: { it: string; fr: string; why: string } | null; goals: string[]; insult: { it: string; fr: string } | null }
export interface RoastReply { it: string; fr: string }
export class GinoError extends Error { constructor(public code: string) { super(code); } }
export const askGino = async <T,>(body: unknown, timeout: number): Promise<T> => {
  const c = await sb();
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
  try {
    const { data, error } = await c.functions.invoke('gino', { body: body as Record<string, unknown>, signal: ctl.signal });
    if (error) {
      const ctx = (error as { context?: unknown }).context;
      const code = ctx instanceof Response ? (await ctx.json().catch(() => ({}))).error : '';
      throw new GinoError(code || 'unavailable');
    }
    return data as T;
  } finally { clearTimeout(t); }
};
