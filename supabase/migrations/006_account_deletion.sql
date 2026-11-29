-- ============================================================
-- 006 — Account deletion + more reserved usernames
-- Safe to run more than once.
-- ============================================================

begin;

-- New static pages (/terms, /privacy, /pricing, /settings ...) must not be usernames.
create or replace function public.is_reserved_username(name text)
returns boolean language sql immutable set search_path = public as $$
  select lower(name) = any (array[
    'admin','api','app','auth','callback','cv','dashboard','login','logout','register',
    'settings','static','public','assets','_next','favicon.ico','robots.txt','sitemap.xml',
    'www','root','support','help','about','null','undefined',
    'terms','privacy','pricing','billing','superadmin','forgot-password','reset-password','contact','blog'
  ]);
$$;

-- Deletes the signed-in user's account. Every table that references
-- auth.users uses ON DELETE CASCADE, so profile, projects, experience,
-- skills, education, certifications, CV data, subscription and AI usage
-- go with it. Uploaded files are removed by the app (Storage API) first.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

notify pgrst, 'reload schema';

commit;
