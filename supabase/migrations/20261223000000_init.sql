-- Progression : une ligne par personne, lisible et modifiable par elle seule.
create table public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 1000000),
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "lire sa progression" on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "créer sa progression" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "modifier sa progression" on public.progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.progress from anon, authenticated;
grant select, insert, update on public.progress to authenticated;
grant all on public.progress to service_role;

-- Compteur d'appels à Claude par jour : protège la facture. Aucun accès depuis le navigateur.
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  calls integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant all on public.ai_usage to service_role;

-- Compte un appel ; rend false une fois la limite atteinte. Atomique.
create function public.take_ai_call(p_user uuid, p_limit integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  insert into public.ai_usage as u (user_id, calls) values (p_user, 1)
  on conflict (user_id, day) do update set calls = u.calls + 1 where u.calls < p_limit
  returning u.calls into n;
  return n is not null;
end $$;
revoke all on function public.take_ai_call(uuid, integer) from public, anon, authenticated;
grant execute on function public.take_ai_call(uuid, integer) to service_role;
