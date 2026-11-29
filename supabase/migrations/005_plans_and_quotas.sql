-- ============================================================
-- 005 — Plans (Free / Pro), subscriptions and quotas
-- Limits are enforced in the database, so they cannot be skipped by
-- calling the Supabase API directly. Existing data above a limit stays;
-- only new rows are blocked. Safe to run more than once.
-- ============================================================

begin;

-- ── Plans ──────────────────────────────────────────────────
create table if not exists public.plans (
  id              text primary key,
  name            text not null,
  price_monthly   integer not null default 0,   -- IDR
  price_yearly    integer not null default 0,   -- IDR
  max_projects    integer,                      -- null = unlimited
  max_cv_variants integer,                      -- null = unlimited
  ai_per_month    integer not null default 0,
  storage_mb      integer not null default 20,
  remove_branding boolean not null default false,
  sort_order      integer not null default 0
);

insert into public.plans (id, name, price_monthly, price_yearly, max_projects, max_cv_variants, ai_per_month, storage_mb, remove_branding, sort_order) values
  ('free', 'Free', 0, 0, 6, 1, 5, 20, false, 0),
  ('pro',  'Pro',  29000, 249000, null, 10, 100, 1024, true, 1)
on conflict (id) do update set
  name = excluded.name, price_monthly = excluded.price_monthly, price_yearly = excluded.price_yearly,
  max_projects = excluded.max_projects, max_cv_variants = excluded.max_cv_variants, ai_per_month = excluded.ai_per_month,
  storage_mb = excluded.storage_mb, remove_branding = excluded.remove_branding, sort_order = excluded.sort_order;

alter table public.plans enable row level security;
drop policy if exists "Public read" on public.plans;
create policy "Public read" on public.plans for select using (true);

-- ── Subscriptions (written only by admins / payment webhooks) ──
create table if not exists public.subscriptions (
  user_id            uuid primary key references auth.users(id) on delete cascade,
  plan_id            text not null references public.plans(id) default 'free',
  status             text not null default 'active' check (status in ('active', 'canceled', 'expired', 'past_due')),
  current_period_end timestamptz,               -- null = no end date
  provider           text,                      -- 'manual', 'midtrans', 'xendit', ...
  provider_ref       text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
drop policy if exists "Owner read" on public.subscriptions;
create policy "Owner read" on public.subscriptions for select to authenticated using (auth.uid() = user_id);
-- No insert/update/delete policy: users can never change their own plan.

-- ── AI usage log ───────────────────────────────────────────
create table if not exists public.ai_usage (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_month_idx on public.ai_usage (user_id, created_at);

alter table public.ai_usage enable row level security;
drop policy if exists "Owner read" on public.ai_usage;
create policy "Owner read" on public.ai_usage for select to authenticated using (auth.uid() = user_id);
-- Rows are only written through consume_ai_credit().

-- ── Plan helpers ───────────────────────────────────────────
create or replace function public.current_plan_id(uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((
    select s.plan_id from public.subscriptions s
    where s.user_id = uid and s.status = 'active'
      and (s.current_period_end is null or s.current_period_end > now())
  ), 'free');
$$;

create or replace function public.plan_for(uid uuid)
returns public.plans language sql stable security definer set search_path = public as $$
  select p.* from public.plans p where p.id = public.current_plan_id(uid);
$$;

-- Public pages need to know whether to show the "Made with DevFolio" badge.
create or replace function public.shows_branding(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not coalesce((public.plan_for(uid)).remove_branding, false);
$$;

create or replace function public.storage_used_bytes(uid uuid)
returns bigint language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum(coalesce((o.metadata->>'size')::bigint, 0)), 0)::bigint
  from storage.objects o
  where o.bucket_id = 'portfolio' and (storage.foldername(o.name))[1] = uid::text;
$$;

-- Storage used by the signed-in user only (used by the storage policy).
create or replace function public.my_storage_used_bytes()
returns bigint language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then 0 else public.storage_used_bytes(auth.uid()) end;
$$;

-- ── Limit triggers ─────────────────────────────────────────
create or replace function public.enforce_project_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim integer;
begin
  perform pg_advisory_xact_lock(hashtext('projects:' || new.user_id::text));
  lim := (public.plan_for(new.user_id)).max_projects;
  if lim is not null and (select count(*) from public.portfolio_items where user_id = new.user_id) >= lim then
    raise exception 'Your plan allows up to % projects. Upgrade to Pro for unlimited projects.', lim
      using errcode = 'P0001', hint = 'PLAN_LIMIT';
  end if;
  return new;
end;
$$;

drop trigger if exists portfolio_items_plan_limit on public.portfolio_items;
create trigger portfolio_items_plan_limit before insert on public.portfolio_items
  for each row execute procedure public.enforce_project_limit();

create or replace function public.enforce_cv_variant_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim integer;
begin
  perform pg_advisory_xact_lock(hashtext('cv_variants:' || new.user_id::text));
  lim := (public.plan_for(new.user_id)).max_cv_variants;
  if lim is not null and (select count(*) from public.cv_variants where user_id = new.user_id) >= lim then
    raise exception 'Your plan allows % CV variant(s). Upgrade to Pro for more CV variants.', lim
      using errcode = 'P0001', hint = 'PLAN_LIMIT';
  end if;
  return new;
end;
$$;

drop trigger if exists cv_variants_plan_limit on public.cv_variants;
create trigger cv_variants_plan_limit before insert on public.cv_variants
  for each row execute procedure public.enforce_cv_variant_limit();

-- ── AI quota ───────────────────────────────────────────────
-- Called by the API route with the user's session before each AI request.
create or replace function public.consume_ai_credit(p_kind text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  lim integer;
  used integer;
  new_id uuid;
begin
  if uid is null then raise exception 'Login required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('ai:' || uid::text));
  lim := (public.plan_for(uid)).ai_per_month;
  select count(*) into used from public.ai_usage where user_id = uid and created_at >= date_trunc('month', now());
  if used >= lim then
    raise exception 'AI quota for this month is used up (% of %). Upgrade to Pro for more AI requests.', used, lim
      using errcode = 'P0001', hint = 'AI_QUOTA';
  end if;
  insert into public.ai_usage (user_id, kind) values (uid, left(coalesce(p_kind, 'ai'), 40)) returning id into new_id;
  return jsonb_build_object('usage_id', new_id, 'used', used + 1, 'limit', lim);
end;
$$;

-- Gives a credit back when the AI call itself failed (only own, recent rows).
create or replace function public.refund_ai_credit(p_usage_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from public.ai_usage
  where id = p_usage_id and user_id = auth.uid() and created_at > now() - interval '10 minutes';
$$;

-- ── Status for the dashboard ───────────────────────────────
create or replace function public.my_plan_status()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  p public.plans;
  sub public.subscriptions;
begin
  if uid is null then return null; end if;
  p := public.plan_for(uid);
  select * into sub from public.subscriptions where user_id = uid;
  return jsonb_build_object(
    'plan', to_jsonb(p),
    'status', coalesce(sub.status, 'active'),
    'current_period_end', sub.current_period_end,
    'usage', jsonb_build_object(
      'projects', (select count(*) from public.portfolio_items where user_id = uid),
      'cv_variants', (select count(*) from public.cv_variants where user_id = uid),
      'ai_this_month', (select count(*) from public.ai_usage where user_id = uid and created_at >= date_trunc('month', now())),
      'storage_bytes', public.storage_used_bytes(uid)
    )
  );
end;
$$;

-- ── Storage quota: uploads stop once the plan's storage is used ──
drop policy if exists "Users upload own portfolio images" on storage.objects;
create policy "Users upload own portfolio images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.my_storage_used_bytes() < (public.plan_for(auth.uid())).storage_mb::bigint * 1024 * 1024
  );

-- ── Manual plan changes (SQL editor / service role only) ──
-- Example: select public.admin_set_plan('user@example.com', 'pro', 12);
create or replace function public.admin_set_plan(p_email text, p_plan text, p_months integer default 1)
returns text language plpgsql security definer set search_path = public, auth as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then raise exception 'No user with email %', p_email; end if;
  if not exists (select 1 from public.plans where id = p_plan) then raise exception 'Unknown plan %', p_plan; end if;
  insert into public.subscriptions (user_id, plan_id, status, current_period_end, provider, updated_at)
  values (uid, p_plan, 'active', case when p_plan = 'free' or p_months is null then null else now() + make_interval(months => p_months) end, 'manual', now())
  on conflict (user_id) do update set
    plan_id = excluded.plan_id, status = 'active', current_period_end = excluded.current_period_end,
    provider = 'manual', updated_at = now();
  return format('%s is now on %s until %s', p_email, p_plan, coalesce((select current_period_end::text from public.subscriptions where user_id = uid), 'no end date'));
end;
$$;

-- ── Function privileges (least privilege) ─────────────────
revoke all on function public.admin_set_plan(text, text, integer) from public, anon, authenticated;
revoke all on function public.storage_used_bytes(uuid) from public, anon, authenticated;
revoke all on function public.enforce_project_limit() from public, anon, authenticated;
revoke all on function public.enforce_cv_variant_limit() from public, anon, authenticated;
revoke all on function public.consume_ai_credit(text) from public, anon;
revoke all on function public.refund_ai_credit(uuid) from public, anon;
revoke all on function public.my_plan_status() from public, anon;
revoke all on function public.my_storage_used_bytes() from public, anon;
grant execute on function public.my_storage_used_bytes() to authenticated;
grant execute on function public.consume_ai_credit(text) to authenticated;
grant execute on function public.refund_ai_credit(uuid) to authenticated;
grant execute on function public.my_plan_status() to authenticated;
grant execute on function public.shows_branding(uuid) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
