import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { SCENES } from '../_shared/scenes.ts';
import { roastPrompt, SYSTEM, turnPrompt } from './prompt.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
const MODEL = env('CLAUDE_MODEL') || 'claude-opus-5-6';
const DAILY = Number(env('DAILY_LIMIT')) || 200;
const ALLOWED = env('ALLOWED_EMAILS').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);

const Troll = z.number().int().min(0).max(2);
const Body = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('turn'), scene: z.string().max(20), troll: Troll, level: z.number().int().min(0).max(2),
    goals: z.array(z.string().max(20)).max(5), patience: z.number().int().min(0).max(5), mute: z.boolean(),
    shame: z.array(z.string().max(120)).max(5),
    log: z.array(z.object({ who: z.enum(['me', 'lara', 'gino']), text: z.string().max(400) })).min(1).max(16),
  }),
  z.object({ kind: z.literal('roast'), said: z.string().max(200), it: z.string().max(200), fr: z.string().max(200), troll: Troll }),
]);
const Pair = z.object({ it: z.string(), fr: z.string() });
const Turn = z.object({
  lines: z.array(z.object({ who: z.enum(['lara', 'gino']), text: z.string(), lang: z.enum(['it', 'fr']), fr: z.string() })),
  verdict: z.enum(['ok', 'petit', 'faux']),
  fix: z.object({ it: z.string(), fr: z.string(), why: z.string() }).nullable(),
  goals: z.array(z.string()),
  insult: Pair.nullable(),
});

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) => Response.json(body, { status, headers: cors });
const claude = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') || 'absente', timeout: 30_000, maxRetries: 1 });

const ask = async <T extends z.ZodType>(schema: T, content: string): Promise<z.infer<T>> => {
  const r = await claude.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    // En cas de refus du filtre de sécurité, l'API relance d'elle-même sur un autre modèle.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages: [{ role: 'user', content }],
    output_config: { effort: 'low', format: betaZodOutputFormat(schema) },
  });
  if (r.stop_reason !== 'end_turn' || !r.parsed_output) throw new Error(`réponse inutilisable : ${r.stop_reason}`);
  return r.parsed_output as z.infer<T>;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  if (!env('ANTHROPIC_API_KEY')) return reply(503, { error: 'not_configured' });

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
  const { data: auth } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!auth.user) return reply(401, { error: 'signed_out' });
  // Liste vide = personne : mieux vaut un refus qu'une facture surprise.
  if (!ALLOWED.includes((auth.user.email ?? '').toLowerCase())) return reply(403, { error: 'not_allowed' });

  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return reply(400, { error: 'bad_request' });
  const x = body.data;
  const scene = x.kind === 'turn' ? SCENES.find((s) => s.id === x.scene) : undefined;
  if (x.kind === 'turn' && !scene) return reply(400, { error: 'bad_request' });

  const { data: allowed, error } = await db.rpc('take_ai_call', { p_user: auth.user.id, p_limit: DAILY });
  if (error) { console.error(error); return reply(500, { error: 'unavailable' }); }
  if (!allowed) return reply(429, { error: 'daily_limit' });

  try {
    return reply(200, x.kind === 'roast' ? await ask(Pair, roastPrompt(x)) : await ask(Turn, turnPrompt(scene!, x)));
  } catch (e) {
    console.error(e);
    if (e instanceof Anthropic.RateLimitError) return reply(429, { error: 'busy' });
    if (e instanceof Anthropic.AuthenticationError) return reply(503, { error: 'not_configured' });
    return reply(502, { error: 'unavailable' });
  }
});
