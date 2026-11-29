-- ============================================================
-- 007 — Superadmin: admins, audit log, account suspension,
--       admin-only functions for stats / users / plans
-- Every admin action goes through a SECURITY DEFINER function that
-- checks is_admin() itself and writes to the audit log.
-- Safe to run more than once.
--
-- Make yourself the first admin (SQL Editor, once):
--   select public.admin_grant('you@example.com');
-- ============================================================

begin;

-- ── Admins (no policies: invisible and read-only for every API user) ──
create table if not exists public.app_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.app_admins where user_id = auth.uid());
$$;

create or replace function public.assert_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
end;
$$;

-- SQL Editor only.
create or replace function public.admin_grant(p_email text)
returns text language plpgsql security definer set search_path = public, auth as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then raise exception 'No user with email %', p_email; end if;
  insert into public.app_admins (user_id) values (uid) on conflict do nothing;
  return format('%s is now an admin', p_email);
end;
$$;

create or replace function public.admin_revoke(p_email text)
returns text language plpgsql security definer set search_path = public, auth as $$
begin
  delete from public.app_admins where user_id = (select id from auth.users where lower(email) = lower(p_email));
  return format('%s is no longer an admin', p_email);
end;
$$;

-- ── Audit log ──────────────────────────────────────────────
create table if not exists public.admin_audit_log (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid references auth.users(id) on delete set null,
  action      text not null,
  target_user uuid,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;

create or replace function public.admin_log(p_action text, p_target uuid, p_details jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.admin_audit_log (admin_id, action, target_user, details) values (auth.uid(), p_action, p_target, coalesce(p_details, '{}'::jsonb));
$$;

-- ── Suspension ─────────────────────────────────────────────
alter table public.profiles add column if not exists suspended_at timestamptz;
alter table public.profiles add column if not exists suspended_reason text;

create or replace function public.is_suspended(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = uid and suspended_at is not null);
$$;

-- Users cannot lift (or set) a suspension on their own profile.
create or replace function public.check_username_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.username is distinct from old.username then
    if new.username !~ '^[a-z0-9_-]{3,30}$' then
      raise exception 'Username must be 3-30 characters: a-z, 0-9, _ or -' using errcode = '23514';
    end if;
    if public.is_reserved_username(new.username) then
      raise exception 'This username is reserved' using errcode = '23514';
    end if;
  end if;
  if new.id is distinct from old.id then
    raise exception 'Profile id cannot be changed' using errcode = '42501';
  end if;
  if (new.suspended_at is distinct from old.suspended_at or new.suspended_reason is distinct from old.suspended_reason)
     and current_user in ('anon', 'authenticated') then
    raise exception 'Only an admin can change account suspension' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Public pages and the API stop showing a suspended user's content.
-- The owner still sees their own rows (owner policies), admins see everything.
drop policy if exists "Public can view profiles" on public.profiles;
create policy "Public can view profiles" on public.profiles for select
  using (suspended_at is null or auth.uid() = id or public.is_admin());

drop policy if exists "Public can view portfolio items" on public.portfolio_items;
create policy "Public can view portfolio items" on public.portfolio_items for select using (not public.is_suspended(user_id));
drop policy if exists "Public can view experiences" on public.experiences;
create policy "Public can view experiences" on public.experiences for select using (not public.is_suspended(user_id));
drop policy if exists "Public can view skills" on public.skills;
create policy "Public can view skills" on public.skills for select using (not public.is_suspended(user_id));

do $$
declare t text;
begin
  foreach t in array array['education', 'certifications', 'cv_variants', 'cv_profiles'] loop
    execute format('drop policy if exists "Public read" on public.%I', t);
    execute format('create policy "Public read" on public.%I for select using (not public.is_suspended(user_id))', t);
  end loop;
end $$;

-- Suspended accounts cannot use AI.
create or replace function public.consume_ai_credit(p_kind text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  lim integer;
  used integer;
  new_id uuid;
begin
  if uid is null then raise exception 'Login required' using errcode = '42501'; end if;
  if public.is_suspended(uid) then
    raise exception 'Your account is suspended' using errcode = '42501';
  end if;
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

-- ── Admin: statistics ──────────────────────────────────────
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
begin
  perform public.assert_admin();
  return jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'users_30d', (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'active_30d', (select count(*) from auth.users where last_sign_in_at >= now() - interval '30 days'),
    'pro_active', (select count(*) from public.subscriptions where plan_id = 'pro' and status = 'active' and (current_period_end is null or current_period_end > now())),
    'pro_expiring_14d', (select count(*) from public.subscriptions where plan_id = 'pro' and status = 'active' and current_period_end between now() and now() + interval '14 days'),
    'suspended', (select count(*) from public.profiles where suspended_at is not null),
    'projects_total', (select count(*) from public.portfolio_items),
    'ai_this_month', (select count(*) from public.ai_usage where created_at >= date_trunc('month', now())),
    'signups_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'count', c) order by d), '[]'::jsonb)
      from (
        select g.d, (select count(*) from auth.users u where u.created_at >= g.d and u.created_at < g.d + interval '1 day') c
        from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') as g(d)
      ) s
    )
  );
end;
$$;

-- ── Admin: users ───────────────────────────────────────────
create or replace function public.admin_list_users(p_search text default null, p_plan text default null, p_status text default null, p_limit integer default 25, p_offset integer default 0)
returns table (
  id uuid, email text, username text, full_name text, created_at timestamptz, last_sign_in_at timestamptz,
  plan_id text, plan_until timestamptz, suspended_at timestamptz, suspended_reason text, is_admin boolean,
  projects bigint, ai_this_month bigint, total_count bigint
)
language plpgsql stable security definer set search_path = public, auth as $$
declare q text := nullif(trim(coalesce(p_search, '')), '');
begin
  perform public.assert_admin();
  return query
  with base as (
    select u.id, u.email::text, p.username, p.full_name, u.created_at, u.last_sign_in_at,
           public.current_plan_id(u.id) as plan_id,
           (select s.current_period_end from public.subscriptions s where s.user_id = u.id) as plan_until,
           p.suspended_at, p.suspended_reason,
           exists (select 1 from public.app_admins a where a.user_id = u.id) as is_admin
    from auth.users u
    left join public.profiles p on p.id = u.id
    where (q is null or u.email ilike '%' || q || '%' or p.username ilike '%' || q || '%' or p.full_name ilike '%' || q || '%')
  ), filtered as (
    select * from base b
    where (p_plan is null or b.plan_id = p_plan)
      and (p_status is null or (p_status = 'suspended' and b.suspended_at is not null) or (p_status = 'active' and b.suspended_at is null))
  )
  select f.id, f.email, f.username, f.full_name, f.created_at, f.last_sign_in_at, f.plan_id, f.plan_until,
         f.suspended_at, f.suspended_reason, f.is_admin,
         (select count(*) from public.portfolio_items pi where pi.user_id = f.id),
         (select count(*) from public.ai_usage au where au.user_id = f.id and au.created_at >= date_trunc('month', now())),
         count(*) over ()
  from filtered f
  order by f.created_at desc
  limit least(greatest(coalesce(p_limit, 25), 1), 100) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create or replace function public.admin_update_plan(p_user_id uuid, p_plan text, p_months integer default 1)
returns void language plpgsql security definer set search_path = public as $$
declare period_end timestamptz;
begin
  perform public.assert_admin();
  if not exists (select 1 from public.plans where id = p_plan) then raise exception 'Unknown plan %', p_plan; end if;
  if not exists (select 1 from auth.users where id = p_user_id) then raise exception 'Unknown user'; end if;
  if p_plan <> 'free' and (p_months is null or p_months < 1 or p_months > 36) then raise exception 'Months must be between 1 and 36'; end if;
  period_end := case when p_plan = 'free' then null else now() + make_interval(months => p_months) end;
  insert into public.subscriptions (user_id, plan_id, status, current_period_end, provider, updated_at)
  values (p_user_id, p_plan, 'active', period_end, 'manual', now())
  on conflict (user_id) do update set plan_id = excluded.plan_id, status = 'active',
    current_period_end = excluded.current_period_end, provider = 'manual', updated_at = now();
  perform public.admin_log('set_plan', p_user_id, jsonb_build_object('plan', p_plan, 'months', p_months, 'until', period_end));
end;
$$;

create or replace function public.admin_set_suspended(p_user_id uuid, p_suspend boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_admin();
  if p_user_id = auth.uid() then raise exception 'You cannot suspend your own account'; end if;
  if p_suspend and exists (select 1 from public.app_admins where user_id = p_user_id) then
    raise exception 'Admins cannot be suspended. Revoke admin access first.';
  end if;
  update public.profiles
     set suspended_at = case when p_suspend then now() else null end,
         suspended_reason = case when p_suspend then left(nullif(trim(coalesce(p_reason, '')), ''), 500) else null end
   where id = p_user_id;
  if not found then raise exception 'Unknown user'; end if;
  perform public.admin_log(case when p_suspend then 'suspend' else 'unsuspend' end, p_user_id, jsonb_build_object('reason', p_reason));
end;
$$;

create or replace function public.admin_reset_ai_quota(p_user_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare removed integer;
begin
  perform public.assert_admin();
  delete from public.ai_usage where user_id = p_user_id and created_at >= date_trunc('month', now());
  get diagnostics removed = row_count;
  perform public.admin_log('reset_ai_quota', p_user_id, jsonb_build_object('removed', removed));
  return removed;
end;
$$;

create or replace function public.admin_list_audit(p_limit integer default 50)
returns table (id uuid, created_at timestamptz, action text, admin_email text, target_email text, target_username text, details jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  perform public.assert_admin();
  return query
  select l.id, l.created_at, l.action, a.email::text, t.email::text, p.username, l.details
  from public.admin_audit_log l
  left join auth.users a on a.id = l.admin_id
  left join auth.users t on t.id = l.target_user
  left join public.profiles p on p.id = l.target_user
  order by l.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
end;
$$;

-- ── Privileges ─────────────────────────────────────────────
revoke all on function public.admin_grant(text) from public, anon, authenticated;
revoke all on function public.admin_revoke(text) from public, anon, authenticated;
revoke all on function public.admin_log(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.assert_admin() from public, anon;
revoke all on function public.admin_stats() from public, anon;
revoke all on function public.admin_list_users(text, text, text, integer, integer) from public, anon;
revoke all on function public.admin_update_plan(uuid, text, integer) from public, anon;
revoke all on function public.admin_set_suspended(uuid, boolean, text) from public, anon;
revoke all on function public.admin_reset_ai_quota(uuid) from public, anon;
revoke all on function public.admin_list_audit(integer) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_list_users(text, text, text, integer, integer) to authenticated;
grant execute on function public.admin_update_plan(uuid, text, integer) to authenticated;
grant execute on function public.admin_set_suspended(uuid, boolean, text) to authenticated;
grant execute on function public.admin_reset_ai_quota(uuid) to authenticated;
grant execute on function public.admin_list_audit(integer) to authenticated;

notify pgrst, 'reload schema';

commit;
