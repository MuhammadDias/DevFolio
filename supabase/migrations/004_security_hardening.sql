-- ============================================================
-- 004 — Security hardening
-- * SECURITY DEFINER functions get a fixed search_path
-- * Usernames are validated in the database (not only in the browser)
-- * Dangerous URL schemes (javascript:, data:, ...) are rejected
-- * Upper bounds on free-text fields
-- Safe to run more than once. Constraints are added NOT VALID: existing rows
-- are not re-checked, every new insert/update is.
-- ============================================================

begin;

-- ── Reserved names (would clash with app routes) ───────────
create or replace function public.is_reserved_username(name text)
returns boolean language sql immutable set search_path = public as $$
  select lower(name) = any (array[
    'admin','api','app','auth','callback','cv','dashboard','login','logout','register',
    'settings','static','public','assets','_next','favicon.ico','robots.txt','sitemap.xml',
    'www','root','support','help','about','null','undefined'
  ]);
$$;

-- ── Signup trigger: sanitised, unique username; fixed search_path ──
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  n int := 0;
begin
  base := lower(coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(new.email, '@', 1), 'user'));
  base := regexp_replace(base, '[^a-z0-9_-]+', '-', 'g');
  base := trim(both '-' from base);
  base := left(base, 24);
  if char_length(base) < 3 then base := rpad(coalesce(nullif(base, ''), 'user'), 3, '0'); end if;
  if public.is_reserved_username(base) then base := base || '-1'; end if;

  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := left(base, 24) || '-' || n::text;
  end loop;

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    candidate,
    left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), 120),
    case when coalesce(new.raw_user_meta_data->>'avatar_url', '') ~* '^https://' then new.raw_user_meta_data->>'avatar_url' else '' end
  );
  return new;
end;
$$;

create or replace function public.update_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── Username changes after signup must stay valid ─────────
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
  -- The profile id is the auth user id and never changes.
  if new.id is distinct from old.id then
    raise exception 'Profile id cannot be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_check_username on public.profiles;
create trigger profiles_check_username
  before update on public.profiles
  for each row execute procedure public.check_username_change();

-- ── Constraint helper ──────────────────────────────────────
-- A URL column is safe when, after removing whitespace/control characters
-- (browsers ignore them inside a scheme), it does not start with a script-capable scheme.
create or replace function public.is_safe_url(value text)
returns boolean language sql immutable set search_path = public as $$
  select value is null
      or regexp_replace(value, '[[:space:][:cntrl:]]', '', 'g') !~* '^(javascript|data|vbscript|file|blob):';
$$;

do $$
declare
  spec text[];
  specs text[][] := array[
    -- table, column, kind ('url' or max length)
    array['profiles', 'website', 'url'], array['profiles', 'github', 'url'], array['profiles', 'linkedin', 'url'],
    array['profiles', 'twitter', 'url'], array['profiles', 'avatar_url', 'url'],
    array['portfolio_items', 'image_url', 'url'], array['portfolio_items', 'project_url', 'url'], array['portfolio_items', 'github_url', 'url'],
    array['certifications', 'credential_url', 'url'],
    array['cv_profiles', 'website', 'url'], array['cv_profiles', 'linkedin', 'url'], array['cv_profiles', 'github', 'url'],
    array['profiles', 'bio', '5000'], array['profiles', 'full_name', '200'], array['profiles', 'address', '500'],
    array['portfolio_items', 'title', '300'], array['portfolio_items', 'description', '10000'], array['portfolio_items', 'role_notes', '3000'],
    array['experiences', 'description', '10000'], array['experiences', 'company', '300'], array['experiences', 'position', '300'],
    array['skills', 'name', '100'], array['education', 'description', '5000'], array['education', 'institution', '300'],
    array['certifications', 'name', '300'], array['cv_profiles', 'summary', '5000'], array['cv_variants', 'summary', '5000'],
    array['cv_variants', 'slug', '60']
  ];
  cname text;
begin
  foreach spec slice 1 in array specs loop
    cname := format('%s_%s_%s', spec[1], spec[2], case when spec[3] = 'url' then 'safe_url' else 'max_len' end);
    if not exists (select 1 from pg_constraint where conname = cname) then
      if spec[3] = 'url' then
        execute format('alter table public.%I add constraint %I check (public.is_safe_url(%I)) not valid', spec[1], cname, spec[2]);
      else
        execute format('alter table public.%I add constraint %I check (char_length(%I) <= %s) not valid', spec[1], cname, spec[2], spec[3]);
      end if;
    end if;
  end loop;
end $$;

-- Variant links are used in URLs.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cv_variants_slug_format') then
    alter table public.cv_variants add constraint cv_variants_slug_format check (slug ~ '^[a-z0-9-]{1,60}$') not valid;
  end if;
end $$;

-- ── Least privilege on helper functions ────────────────────
revoke all on function public.handle_new_user() from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
