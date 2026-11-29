-- ============================================================
-- 003 — Admin features: categories, image uploads, education,
--       certifications, CV builder (profile, variants, AI text)
-- Safe to run more than once (idempotent).
-- ============================================================

begin;

-- ── Projects: category chips + CV fields ───────────────────
alter table public.portfolio_items add column if not exists category    text;
alter table public.portfolio_items add column if not exists show_in_cv  boolean not null default true;
alter table public.portfolio_items add column if not exists cv_title    text;
alter table public.portfolio_items add column if not exists role        text;
alter table public.portfolio_items add column if not exists role_notes  text;
alter table public.portfolio_items add column if not exists cv_summary  text;
alter table public.portfolio_items add column if not exists cv_bullets  jsonb not null default '[]'::jsonb;
alter table public.portfolio_items add column if not exists cv_ai       jsonb;

-- ── Experiences: category + CV fields ──────────────────────
alter table public.experiences add column if not exists category    text;
alter table public.experiences add column if not exists show_in_cv  boolean not null default true;
alter table public.experiences add column if not exists cv_bullets  jsonb not null default '[]'::jsonb;
alter table public.experiences add column if not exists cv_ai       jsonb;
alter table public.experiences add column if not exists created_at  timestamptz not null default now();

-- ── Skills: level 0–100, icon, order, CV toggle ────────────
alter table public.skills add column if not exists icon        text;
alter table public.skills add column if not exists order_index integer not null default 0;
alter table public.skills add column if not exists show_in_cv  boolean not null default true;
alter table public.skills add column if not exists created_at  timestamptz not null default now();

-- Convert the old 1–5 scale to 0–100 exactly once (only while the old check exists).
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'skills_level_check'
      and conrelid = 'public.skills'::regclass
      and pg_get_constraintdef(oid) like '%<= 5)%'
  ) then
    alter table public.skills drop constraint skills_level_check;
    update public.skills set level = level * 20 where level is not null;
    alter table public.skills add constraint skills_level_check check (level between 0 and 100);
  end if;
end $$;

-- ── Education ──────────────────────────────────────────────
create table if not exists public.education (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  institution text not null,
  degree      text,
  field       text,
  start_date  date,
  end_date    date,
  is_current  boolean not null default false,
  gpa         text,
  description text,
  show_in_cv  boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists education_user_id_idx on public.education (user_id);

-- ── Certifications ─────────────────────────────────────────
create table if not exists public.certifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references auth.users(id) on delete cascade not null,
  name           text not null,
  issuer         text,
  issue_date     date,
  credential_url text,
  show_in_cv     boolean not null default true,
  created_at     timestamptz not null default now()
);
create index if not exists certifications_user_id_idx on public.certifications (user_id);

-- ── CV profile (one row per user, publicly readable) ───────
create table if not exists public.cv_profiles (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  full_name         text,
  headline          text,
  target_role       text,
  summary           text,
  email             text,
  phone             text,          -- null when hide_phone_public = true
  location          text,
  linkedin          text,
  github            text,
  website           text,
  languages         jsonb not null default '[]'::jsonb,  -- [{ "name": "English", "level": "Professional" }]
  cv_language       text not null default 'en' check (cv_language in ('en', 'id')),
  education_first   boolean not null default true,
  hide_phone_public boolean not null default false,
  updated_at        timestamptz not null default now()
);

-- Real phone number, readable only by its owner.
create table if not exists public.cv_private (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  phone      text,
  updated_at timestamptz not null default now()
);

-- ── CV variants (e.g. "Developer", "Design") ───────────────
create table if not exists public.cv_variants (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references auth.users(id) on delete cascade not null,
  name           text not null,
  slug           text not null,
  headline       text,
  target_role    text,
  summary        text,
  project_ids    jsonb not null default '[]'::jsonb,   -- order = order in the CV
  experience_ids jsonb not null default '[]'::jsonb,
  is_default     boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index if not exists cv_variants_user_slug_key on public.cv_variants (user_id, slug);

-- ── RLS: public read, owner write ──────────────────────────
do $$
declare t text;
begin
  foreach t in array array['education', 'certifications', 'cv_variants'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Public read" on public.%I', t);
    execute format('drop policy if exists "Owner write" on public.%I', t);
    execute format('create policy "Public read" on public.%I for select using (true)', t);
    execute format('create policy "Owner write" on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

alter table public.cv_profiles enable row level security;
drop policy if exists "Public read" on public.cv_profiles;
drop policy if exists "Owner write" on public.cv_profiles;
create policy "Public read" on public.cv_profiles for select using (true);
create policy "Owner write" on public.cv_profiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.cv_private enable row level security;
drop policy if exists "Owner only" on public.cv_private;
create policy "Owner only" on public.cv_private for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.cv_private from anon;

-- ── Storage: public bucket, files under "<user_id>/..." ────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Portfolio images are public" on storage.objects;
drop policy if exists "Users upload own portfolio images" on storage.objects;
drop policy if exists "Users update own portfolio images" on storage.objects;
drop policy if exists "Users delete own portfolio images" on storage.objects;

create policy "Portfolio images are public" on storage.objects
  for select using (bucket_id = 'portfolio');
create policy "Users upload own portfolio images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own portfolio images" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own portfolio images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';

commit;
