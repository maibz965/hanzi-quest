-- Hanzi Quest database schema
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run again: it drops and recreates the functions and policies.

create extension if not exists pgcrypto;

-- ───────────────────────── tables ─────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Learner' check (char_length(display_name) between 1 and 30),
  friend_code text not null unique,
  current_streak int not null default 0,
  created_at timestamptz not null default now()
);

-- every answered question; the id is made on the device so offline answers sync without duplicates
create table if not exists public.attempts (
  id uuid primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  item_id text not null,
  skill text not null,
  lesson text,
  correct boolean not null,
  xp int not null default 0 check (xp between -20 and 50),
  answered_at timestamptz not null
);
create index if not exists attempts_user_time on public.attempts (user_id, answered_at desc);

-- flashcard schedule and mistake tracking per item
create table if not exists public.item_progress (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  item_id text not null,
  data jsonb not null,
  updated_at timestamptz not null,
  primary key (user_id, item_id)
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique,
  owner uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.class_members (
  class_id uuid not null references public.classes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

create table if not exists public.friendships (
  requester uuid not null references auth.users on delete cascade,
  addressee uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);

-- ───────────────────────── helpers ─────────────────────────

create or replace function public.random_code(n int) returns text
language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, n)
$$;

-- create a profile automatically when someone signs in for the first time
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, friend_code)
  values (new.id, coalesce(nullif(split_part(new.email, '@', 1), ''), 'Learner'), public.random_code(6))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_class_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from class_members where class_id = c and user_id = auth.uid())
$$;

create or replace function public.can_see_profile(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p = auth.uid()
    or exists (select 1 from friendships f where (f.requester = auth.uid() and f.addressee = p)
                                              or (f.addressee = auth.uid() and f.requester = p))
    or exists (select 1 from class_members a join class_members b on a.class_id = b.class_id
               where a.user_id = auth.uid() and b.user_id = p)
$$;

-- ───────────────────────── row level security ─────────────────────────

alter table public.profiles enable row level security;
alter table public.attempts enable row level security;
alter table public.item_progress enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.friendships enable row level security;

drop policy if exists "see self, friends, classmates" on public.profiles;
create policy "see self, friends, classmates" on public.profiles for select to authenticated using (public.can_see_profile(id));
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "own attempts" on public.attempts;
create policy "own attempts" on public.attempts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own progress" on public.item_progress;
create policy "own progress" on public.item_progress for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "members see class" on public.classes;
create policy "members see class" on public.classes for select to authenticated using (public.is_class_member(id));
drop policy if exists "owner deletes class" on public.classes;
create policy "owner deletes class" on public.classes for delete to authenticated using (owner = auth.uid());

drop policy if exists "members see members" on public.class_members;
create policy "members see members" on public.class_members for select to authenticated using (public.is_class_member(class_id));
drop policy if exists "leave class" on public.class_members;
create policy "leave class" on public.class_members for delete to authenticated using (user_id = auth.uid());

drop policy if exists "see own friendships" on public.friendships;
create policy "see own friendships" on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
drop policy if exists "accept request" on public.friendships;
create policy "accept request" on public.friendships for update to authenticated using (addressee = auth.uid()) with check (addressee = auth.uid() and status = 'accepted');
drop policy if exists "remove friendship" on public.friendships;
create policy "remove friendship" on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));

-- ───────────────────────── functions the app calls ─────────────────────────

-- XP total, active days and this week's XP, counted in the learner's time zone
create or replace function public.my_summary(tz text default 'Asia/Kuala_Lumpur')
returns json language sql stable security invoker set search_path = public as $$
  select json_build_object(
    'xp', coalesce((select sum(xp) from attempts where user_id = auth.uid()), 0),
    'days', coalesce((select json_agg(d order by d) from (
        select distinct (answered_at at time zone tz)::date as d from attempts
        where user_id = auth.uid() and answered_at > now() - interval '400 days') s), '[]'::json),
    'week_xp', coalesce((select sum(xp) from attempts where user_id = auth.uid()
        and answered_at >= (date_trunc('week', now() at time zone tz) at time zone tz)), 0),
    'today', (select count(*) from attempts where user_id = auth.uid()
        and answered_at >= (date_trunc('day', now() at time zone tz) at time zone tz))
  )
$$;

-- weekly XP leaderboard (week starts Monday); a class, or yourself plus accepted friends
create or replace function public.weekly_leaderboard(p_class uuid default null, tz text default 'Asia/Kuala_Lumpur')
returns table (user_id uuid, display_name text, xp bigint, streak int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with people as (
    select m.user_id as uid from class_members m
      where p_class is not null and m.class_id = p_class and public.is_class_member(p_class)
    union
    select auth.uid() where p_class is null
    union
    select case when f.requester = auth.uid() then f.addressee else f.requester end
      from friendships f
      where p_class is null and f.status = 'accepted' and auth.uid() in (f.requester, f.addressee)
  )
  select p.id, p.display_name,
         coalesce((select sum(a.xp) from attempts a where a.user_id = p.id
                   and a.answered_at >= (date_trunc('week', now() at time zone tz) at time zone tz)), 0)::bigint,
         p.current_streak, p.id = auth.uid()
  from people x join profiles p on p.id = x.uid
  order by 3 desc, 2
  limit 100
$$;

create or replace function public.create_class(p_name text) returns public.classes
language plpgsql security definer set search_path = public as $$
declare c public.classes;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into classes (name, code, owner) values (trim(p_name), public.random_code(6), auth.uid()) returning * into c;
  insert into class_members (class_id, user_id) values (c.id, auth.uid());
  return c;
end $$;

create or replace function public.join_class(p_code text) returns public.classes
language plpgsql security definer set search_path = public as $$
declare c public.classes;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into c from classes where code = upper(trim(p_code));
  if c.id is null then raise exception 'No class with that code'; end if;
  insert into class_members (class_id, user_id) values (c.id, auth.uid()) on conflict do nothing;
  return c;
end $$;

create or replace function public.send_friend_request(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare target uuid; existing friendships;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into target from profiles where friend_code = upper(trim(p_code));
  if target is null then raise exception 'No one has that friend code'; end if;
  if target = auth.uid() then raise exception 'That is your own code'; end if;
  select * into existing from friendships where requester = target and addressee = auth.uid();
  if existing.requester is not null then
    update friendships set status = 'accepted' where requester = target and addressee = auth.uid();
    return 'accepted';
  end if;
  insert into friendships (requester, addressee) values (auth.uid(), target) on conflict do nothing;
  return 'sent';
end $$;

grant execute on function public.my_summary(text), public.weekly_leaderboard(uuid, text), public.create_class(text),
  public.join_class(text), public.send_friend_request(text) to authenticated;
