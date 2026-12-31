-- Run as project owner in the Supabase SQL Editor, in a dedicated project.
-- Do not add mt_private to Data API exposed schemas.
begin;
create schema if not exists mt_private;
revoke all on schema mt_private from public, anon, authenticated;

create table if not exists mt_private.download_registrations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  gender text not null check (gender in ('Female','Male','Non-binary','Other','Prefer not to say')),
  email text not null check (char_length(email) between 3 and 254),
  email_verified boolean not null check (email_verified),
  consent_version text not null check (consent_version = '2026-12-31'),
  first_registered_at timestamptz not null default now(),
  last_registered_at timestamptz not null default now()
);
create unique index if not exists mt_download_email_unique on mt_private.download_registrations (lower(email));
alter table mt_private.download_registrations enable row level security;
-- No client policies and no client table permissions: neither anonymous nor authenticated visitors
-- can read, list, insert, update or delete entries directly, even if private schema is exposed inadvertently.
revoke all on table mt_private.download_registrations from public, anon, authenticated;

create or replace function mt_private.save_registration(p_name text, p_gender text, p_consent_version text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Email verification required' using errcode = '42501';
  end if;
  select lower(u.email) into v_email
    from auth.users as u
    where u.id = v_uid and u.email_confirmed_at is not null and u.email is not null;
  if v_email is null or lower(coalesce(auth.jwt()->>'email', '')) <> v_email then
    raise exception 'Verified email required' using errcode = '42501';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 80
      or p_gender is null or p_gender not in ('Female','Male','Non-binary','Other','Prefer not to say')
      or p_consent_version is distinct from '2026-12-31' then
    raise exception 'Invalid registration' using errcode = '22023';
  end if;
  insert into mt_private.download_registrations
    (user_id, full_name, gender, email, email_verified, consent_version)
  values (v_uid, btrim(p_name), p_gender, v_email, true, p_consent_version)
  on conflict (user_id) do update set
    full_name = excluded.full_name,
    gender = excluded.gender,
    email = excluded.email,
    email_verified = true,
    consent_version = excluded.consent_version,
    last_registered_at = now();
  return true;
end;
$$;
revoke all on function mt_private.save_registration(text,text,text) from public, anon, authenticated;
-- These grants allow only this tightly scoped function, not the table.
grant usage on schema mt_private to authenticated;
grant execute on function mt_private.save_registration(text,text,text) to authenticated;

-- Exposed RPC wrapper is SECURITY INVOKER; the private helper checks authenticated identity.
create or replace function public.mt_register_download(p_name text, p_gender text, p_consent_version text)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select mt_private.save_registration(p_name, p_gender, p_consent_version);
$$;
revoke all on function public.mt_register_download(text,text,text) from public, anon, authenticated;
grant execute on function public.mt_register_download(text,text,text) to authenticated;
commit;
notify pgrst, 'reload schema';
