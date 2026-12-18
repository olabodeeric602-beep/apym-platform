-- APYM complete Supabase foundation
-- Run the whole file once in Supabase Dashboard > SQL Editor.
-- Safe defaults: new accounts are pending; users cannot grant themselves admin privileges.

create extension if not exists pgcrypto;

-- ---------- Identity, membership and organisation ----------
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  region text,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.chapters(name, region) values
 ('Abia','Nigeria'),('Imo','Nigeria'),('Anambra','Nigeria'),
 ('Rivers','Nigeria'),('Lagos','Nigeria'),('Abuja','Nigeria'),
 ('Ghana','International'),('Dubai','International')
on conflict (name) do nothing;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'APYM Member',
  email text,
  chapter_id uuid references public.chapters(id) on delete set null,
  chapter_label text,
  role text not null default 'member'
    check (role in ('member','moderator','chapter_admin','state_admin','super_admin')),
  membership_status text not null default 'pending'
    check (membership_status in ('pending','approved','rejected','suspended')),
  avatar_url text,
  birthday date,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null,
  lga_of_origin text,
  lga_of_residence text,
  occupation text,
  marital_status text,
  photo_path text,
  chapter_id uuid references public.chapters(id) on delete set null,
  statement text,
  status text not null default 'pending'
    check (status in ('pending','under_review','approved','rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.positions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  scope text not null check (scope in ('national','state','zone','lga','ward','chapter')),
  description text,
  created_at timestamptz not null default now(),
  unique(title, scope)
);

insert into public.positions(title, scope, description)
values
  ('National President', 'national', 'National executive president'),
  ('Assistant National President', 'national', 'Assistant national executive president'),
  ('Secretary', 'national', 'National secretary'),
  ('Assistant Secretary', 'national', 'Assistant national secretary'),
  ('Publicity', 'national', 'National publicity officer'),
  ('Assistant Publicity', 'national', 'Assistant national publicity officer'),
  ('Organising', 'national', 'National organising officer'),
  ('Assistant Organising', 'national', 'Assistant national organising officer'),
  ('Welfare', 'national', 'National welfare officer'),
  ('Assistant Welfare', 'national', 'Assistant national welfare officer'),
  ('Contact and Mobilization', 'national', 'National contact and mobilisation officer'),
  ('Assistant Contact and Mobilization', 'national', 'Assistant national contact and mobilisation officer'),
  ('Legal', 'national', 'National legal officer'),
  ('Assistant Legal', 'national', 'Assistant national legal officer'),
  ('Fin. Sec', 'national', 'National financial secretary'),
  ('Assistant Fin. Sec', 'national', 'Assistant national financial secretary'),
  ('Treasurer', 'national', 'National treasurer'),

  ('President', 'state', 'State executive president'),
  ('Assistant President', 'state', 'Assistant state executive president'),
  ('Secretary', 'state', 'State secretary'),
  ('Assistant Secretary', 'state', 'Assistant state secretary'),
  ('Publicity', 'state', 'State publicity officer'),
  ('Assistant Publicity', 'state', 'Assistant state publicity officer'),
  ('Organising', 'state', 'State organising officer'),
  ('Assistant Organising', 'state', 'Assistant state organising officer'),
  ('Welfare', 'state', 'State welfare officer'),
  ('Assistant Welfare', 'state', 'Assistant state welfare officer'),
  ('Contact and Mobilization', 'state', 'State contact and mobilisation officer'),
  ('Assistant Contact and Mobilization', 'state', 'Assistant state contact and mobilisation officer'),
  ('Legal', 'state', 'State legal officer'),
  ('Assistant Legal', 'state', 'Assistant state legal officer'),
  ('Fin. Sec', 'state', 'State financial secretary'),
  ('Assistant Fin. Sec', 'state', 'Assistant state financial secretary'),
  ('Treasurer', 'state', 'State treasurer'),

  ('President', 'lga', 'LGA executive president'),
  ('Assistant President', 'lga', 'Assistant LGA executive president'),
  ('Secretary', 'lga', 'LGA secretary'),
  ('Assistant Secretary', 'lga', 'Assistant LGA secretary'),
  ('Publicity', 'lga', 'LGA publicity officer'),
  ('Assistant Publicity', 'lga', 'Assistant LGA publicity officer'),
  ('Organising', 'lga', 'LGA organising officer'),
  ('Assistant Organising', 'lga', 'Assistant LGA organising officer'),
  ('Welfare', 'lga', 'LGA welfare officer'),
  ('Assistant Welfare', 'lga', 'Assistant LGA welfare officer'),
  ('Contact and Mobilization', 'lga', 'LGA contact and mobilisation officer'),
  ('Assistant Contact and Mobilization', 'lga', 'Assistant LGA contact and mobilisation officer'),
  ('Legal', 'lga', 'LGA legal officer'),
  ('Assistant Legal', 'lga', 'Assistant LGA legal officer'),
  ('Fin. Sec', 'lga', 'LGA financial secretary'),
  ('Assistant Fin. Sec', 'lga', 'Assistant LGA financial secretary'),
  ('Treasurer', 'lga', 'LGA treasurer'),

  ('President', 'ward', 'Ward executive president'),
  ('Assistant President', 'ward', 'Assistant ward executive president'),
  ('Secretary', 'ward', 'Ward secretary'),
  ('Assistant Secretary', 'ward', 'Assistant ward secretary'),
  ('Publicity', 'ward', 'Ward publicity officer'),
  ('Assistant Publicity', 'ward', 'Assistant ward publicity officer'),
  ('Organising', 'ward', 'Ward organising officer'),
  ('Assistant Organising', 'ward', 'Assistant ward organising officer'),
  ('Welfare', 'ward', 'Ward welfare officer'),
  ('Assistant Welfare', 'ward', 'Assistant ward welfare officer'),
  ('Contact and Mobilization', 'ward', 'Ward contact and mobilisation officer'),
  ('Assistant Contact and Mobilization', 'ward', 'Assistant ward contact and mobilisation officer'),
  ('Legal', 'ward', 'Ward legal officer'),
  ('Assistant Legal', 'ward', 'Assistant ward legal officer'),
  ('Fin. Sec', 'ward', 'Ward financial secretary'),
  ('Assistant Fin. Sec', 'ward', 'Assistant ward financial secretary'),
  ('Treasurer', 'ward', 'Ward treasurer')
on conflict (title, scope) do update
set description = excluded.description;

create table if not exists public.member_positions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  starts_on date,
  ends_on date,
  appointed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Community ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null default '' check (length(content) <= 10000),
  image_path text,
  media_path text,
  media_type text,
  visibility text not null default 'members' check (visibility in ('public','members','chapter')),
  chapter_id uuid references public.chapters(id) on delete set null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(post_id, member_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  content text not null check (length(trim(content)) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(comment_id, member_id)
);

alter table public.comments
  add column if not exists parent_comment_id uuid references public.comments(id) on delete cascade;
alter table public.posts
  add column if not exists media_path text,
  add column if not exists media_type text;
alter table public.posts drop constraint if exists posts_content_check;
alter table public.posts add constraint posts_content_check
  check (length(trim(content)) between 0 and 10000);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  chapter_id uuid references public.chapters(id) on delete set null,
  is_private boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  group_role text not null default 'member' check (group_role in ('member','moderator','admin')),
  joined_at timestamptz not null default now(),
  primary key(group_id, member_id)
);

-- ---------- Governance ----------
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) between 5 and 180),
  description text not null check (length(trim(description)) between 20 and 12000),
  chapter_id uuid references public.chapters(id) on delete set null,
  status text not null default 'submitted'
    check (status in ('submitted','under_review','debate','voting','accepted','rejected','implemented','archived')),
  voting_opens_at timestamptz,
  voting_closes_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proposal_votes (
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  vote text not null check (vote in ('support','oppose','abstain')),
  created_at timestamptz not null default now(),
  primary key(proposal_id, voter_id)
);

create table if not exists public.proposal_comments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);

-- ---------- Events, meetings, notifications ----------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  meeting_url text,
  chapter_id uuid references public.chapters(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  response text not null default 'going' check (response in ('going','maybe','not_going')),
  created_at timestamptz not null default now(),
  primary key(event_id, member_id)
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  meeting_url text not null,
  chapter_id uuid references public.chapters(id) on delete set null,
  access_level text not null default 'leadership' check (access_level in ('leadership','chapter','all_members')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- LiveKit meeting fields. Existing projects may already have the older
-- meeting_url table shape, so add the new columns without replacing data.
alter table public.meetings
  add column if not exists room_name text,
  add column if not exists status text not null default 'scheduled',
  add column if not exists started_at timestamptz,
  add column if not exists ended_at timestamptz;

update public.meetings
set status = 'scheduled'
where status is null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'meetings_status_check'
      and conrelid = 'public.meetings'::regclass
  ) then
    alter table public.meetings
      add constraint meetings_status_check
      check (status in ('scheduled','live','ended','cancelled'));
  end if;
end $$;

create unique index if not exists meetings_room_name_unique
  on public.meetings(room_name)
  where room_name is not null;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.birthday_notification_log (
  member_id uuid not null references public.profiles(id) on delete cascade,
  birthday_year integer not null,
  created_at timestamptz not null default now(),
  primary key(member_id, birthday_year)
);

create table if not exists public.newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','member','group','proposal')),
  target_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Helpers / account bootstrap ----------
create or replace function public.is_apym_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.membership_status = 'approved'
      and p.role in ('chapter_admin','state_admin','super_admin')
  )
  or exists (
    select 1
    from public.member_positions mp
    join public.positions pos on pos.id = mp.position_id
    where mp.member_id = auth.uid()
      and (mp.ends_on is null or mp.ends_on >= current_date)
      and pos.title in (
        'National President',
        'Assistant National President',
        'Secretary',
        'Assistant Secretary',
        'Publicity',
        'Assistant Publicity',
        'Organising',
        'Assistant Organising',
        'Welfare',
        'Assistant Welfare',
        'Contact and Mobilization',
        'Assistant Contact and Mobilization',
        'Legal',
        'Assistant Legal',
        'Fin. Sec',
        'Assistant Fin. Sec',
        'Treasurer',
        'President',
        'Assistant President'
      )
  );
$$;

create or replace function public.is_apym_approved()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.membership_status = 'approved'
  );
$$;

create or replace function public.handle_new_apym_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, email, chapter_label)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
    new.email,
    nullif(new.raw_user_meta_data->>'chapter','')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_apym on auth.users;
create trigger on_auth_user_created_apym
  after insert on auth.users
  for each row execute procedure public.handle_new_apym_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql
as $$ begin new.updated_at = now(); return new; end; $$;

create or replace function public.create_birthday_notifications()
returns integer language plpgsql security definer
set search_path = public
as $$
declare
  birthday_member public.profiles%rowtype;
  current_year integer := extract(year from current_date)::integer;
  inserted_count integer := 0;
begin
  select * into birthday_member
  from public.profiles
  where id = auth.uid()
    and membership_status = 'approved'
    and birthday is not null
    and extract(month from birthday) = extract(month from current_date)
    and extract(day from birthday) = extract(day from current_date);

  if not found then
    return 0;
  end if;

  insert into public.birthday_notification_log(member_id, birthday_year)
  values (birthday_member.id, current_year)
  on conflict (member_id, birthday_year) do nothing;

  if not found then
    return 0;
  end if;

  insert into public.notifications(member_id, title, body, link)
  select
    p.id,
    case
      when p.id = birthday_member.id then 'Happy birthday!'
      else 'APYM birthday celebration'
    end,
    case
      when p.id = birthday_member.id then format('Happy birthday, %s! Your APYM community celebrates you today.', birthday_member.full_name)
      else format('Today is %s''s birthday. Send a warm APYM birthday wish!', birthday_member.full_name)
    end,
    '/app/notifications'
  from public.profiles p
  where p.membership_status = 'approved';

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

revoke all on function public.create_birthday_notifications() from public;
grant execute on function public.create_birthday_notifications() to authenticated;

-- Prevent a member from changing their own role or approval status via the API.
create or replace function public.protect_profile_permissions()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id and not public.is_apym_admin() then
    new.role := old.role;
    new.membership_status := old.membership_status;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_permissions on public.profiles;
create trigger protect_profile_permissions before update on public.profiles
for each row execute procedure public.protect_profile_permissions();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();
drop trigger if exists posts_updated_at on public.posts;
create trigger posts_updated_at before update on public.posts
for each row execute procedure public.set_updated_at();
drop trigger if exists proposals_updated_at on public.proposals;
create trigger proposals_updated_at before update on public.proposals
for each row execute procedure public.set_updated_at();

-- ---------- RLS ----------
alter table public.chapters enable row level security;
alter table public.profiles enable row level security;
alter table public.membership_applications enable row level security;
alter table public.positions enable row level security;
alter table public.member_positions enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.proposals enable row level security;
alter table public.proposal_votes enable row level security;
alter table public.proposal_comments enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.meetings enable row level security;
alter table public.notifications enable row level security;
alter table public.birthday_notification_log enable row level security;
alter table public.newsletter_signups enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

-- Remove policies from an earlier run so this script is repeatable.
do $$ declare r record; begin
  for r in select schemaname, tablename, policyname from pg_policies
    where schemaname='public'
  loop execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename); end loop;
end $$;

create policy "chapters readable" on public.chapters for select using (is_active or public.is_apym_admin());
create policy "profiles visible to signed in members" on public.profiles for select
  using (id = auth.uid() or public.is_apym_approved() or public.is_apym_admin());
create policy "profile owner or admin updates" on public.profiles for update
  using (id = auth.uid() or public.is_apym_admin())
  with check (id = auth.uid() or public.is_apym_admin());
create policy "application owner or admin reads" on public.membership_applications for select
  using (user_id = auth.uid() or public.is_apym_admin());
create policy "applicant creates own application" on public.membership_applications for insert
  with check (user_id = auth.uid());
create policy "applicant updates own pending application" on public.membership_applications for update
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status in ('pending','under_review'));
create policy "admins manage applications" on public.membership_applications for all
  using (public.is_apym_admin()) with check (public.is_apym_admin());

create policy "positions readable" on public.positions for select using (auth.uid() is not null);
create policy "admins manage positions" on public.positions for all using (public.is_apym_admin()) with check (public.is_apym_admin());
create policy "member positions visible" on public.member_positions for select using (public.is_apym_approved() or public.is_apym_admin());
create policy "admins assign positions" on public.member_positions for all using (public.is_apym_admin()) with check (public.is_apym_admin());

create policy "approved members read posts" on public.posts for select
  using (visibility='public' or public.is_apym_approved() or public.is_apym_admin());
create policy "approved members create posts" on public.posts for insert
  with check (author_id=auth.uid() and public.is_apym_approved());
create policy "authors edit own posts" on public.posts for update
  using (author_id=auth.uid() or public.is_apym_admin())
  with check (author_id=auth.uid() or public.is_apym_admin());
create policy "authors or admins delete posts" on public.posts for delete
  using (author_id=auth.uid() or public.is_apym_admin());
create policy "likes readable by members" on public.post_likes for select using (public.is_apym_approved());
create policy "members like posts" on public.post_likes for insert with check (member_id=auth.uid() and public.is_apym_approved());
create policy "members remove own likes" on public.post_likes for delete using (member_id=auth.uid() or public.is_apym_admin());
create policy "comments readable by members" on public.comments for select using (public.is_apym_approved());
create policy "members comment" on public.comments for insert with check (author_id=auth.uid() and public.is_apym_approved());
create policy "comment owner or admin edits" on public.comments for update using (author_id=auth.uid() or public.is_apym_admin()) with check (author_id=auth.uid() or public.is_apym_admin());
create policy "comment owner or admin deletes" on public.comments for delete using (author_id=auth.uid() or public.is_apym_admin());
create policy "comment likes readable by members" on public.comment_likes for select using (public.is_apym_approved());
create policy "members like comments" on public.comment_likes for insert with check (member_id=auth.uid() and public.is_apym_approved());
create policy "members remove own comment likes" on public.comment_likes for delete using (member_id=auth.uid() or public.is_apym_admin());

create policy "groups visible to approved members" on public.groups for select using (not is_private and public.is_apym_approved() or public.is_apym_admin() or exists(select 1 from public.group_members gm where gm.group_id=id and gm.member_id=auth.uid()));
create policy "admins create groups" on public.groups for insert with check (public.is_apym_admin() and created_by=auth.uid());
create policy "admins update groups" on public.groups for update using (public.is_apym_admin()) with check (public.is_apym_admin());
create policy "admins delete groups" on public.groups for delete using (public.is_apym_admin());
create policy "members read own group memberships" on public.group_members for select using (member_id=auth.uid() or public.is_apym_admin());
create policy "members join open groups" on public.group_members for insert with check (member_id=auth.uid() and public.is_apym_approved() and exists(select 1 from public.groups g where g.id=group_id and not g.is_private));
create policy "members leave groups" on public.group_members for delete using (member_id=auth.uid() or public.is_apym_admin());
create policy "admins manage group memberships" on public.group_members for update using (public.is_apym_admin()) with check (public.is_apym_admin());

create policy "approved members read proposals" on public.proposals for select using (public.is_apym_approved() or public.is_apym_admin());
create policy "approved members submit proposals" on public.proposals for insert with check (author_id=auth.uid() and public.is_apym_approved());
create policy "author edits submitted proposal or admin" on public.proposals for update using ((author_id=auth.uid() and status='submitted') or public.is_apym_admin()) with check (author_id=auth.uid() or public.is_apym_admin());
create policy "admins delete proposals" on public.proposals for delete using (public.is_apym_admin());
create policy "votes visible to approved members" on public.proposal_votes for select using (public.is_apym_approved() or public.is_apym_admin());
create policy "one vote per member" on public.proposal_votes for insert with check (voter_id=auth.uid() and public.is_apym_approved() and exists(select 1 from public.proposals p where p.id=proposal_id and p.status='voting' and (p.voting_opens_at is null or now()>=p.voting_opens_at) and (p.voting_closes_at is null or now()<=p.voting_closes_at)));
create policy "members update own vote" on public.proposal_votes for update using (voter_id=auth.uid()) with check (voter_id=auth.uid());
create policy "members remove own vote" on public.proposal_votes for delete using (voter_id=auth.uid() or public.is_apym_admin());
create policy "proposal comments readable" on public.proposal_comments for select using (public.is_apym_approved());
create policy "members discuss proposals" on public.proposal_comments for insert with check (author_id=auth.uid() and public.is_apym_approved());
create policy "comment author or admin removes proposal comment" on public.proposal_comments for delete using (author_id=auth.uid() or public.is_apym_admin());

create policy "approved members read events" on public.events for select using (public.is_apym_approved() or public.is_apym_admin());
create policy "admins manage events" on public.events for all using (public.is_apym_admin()) with check (public.is_apym_admin());
create policy "members read own rsvps" on public.event_rsvps for select using (member_id=auth.uid() or public.is_apym_admin());
create policy "members manage own rsvps" on public.event_rsvps for all using (member_id=auth.uid()) with check (member_id=auth.uid());
create policy "meeting visibility" on public.meetings for select using (
  public.is_apym_admin()
  or (public.is_apym_approved() and access_level='all_members')
  or (public.is_apym_approved() and access_level='chapter' and chapter_id=(select p.chapter_id from public.profiles p where p.id=auth.uid()))
);
create policy "admins manage meetings" on public.meetings for all using (public.is_apym_admin()) with check (public.is_apym_admin());
create policy "members read own notifications" on public.notifications for select using (member_id=auth.uid() or public.is_apym_admin());
create policy "members update own notifications" on public.notifications for update using (member_id=auth.uid()) with check (member_id=auth.uid());
create policy "members delete own notifications" on public.notifications for delete using (member_id=auth.uid() or public.is_apym_admin());
create policy "admins create notifications" on public.notifications for insert with check (public.is_apym_admin());
create policy "members read own birthday notification log" on public.birthday_notification_log for select using (member_id=auth.uid() or public.is_apym_admin());
create policy "public newsletter signup" on public.newsletter_signups for insert to anon, authenticated
  with check (email ~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$');
create policy "members submit reports" on public.reports for insert with check (reporter_id=auth.uid() and public.is_apym_approved());
create policy "reporter or admin reads reports" on public.reports for select using (reporter_id=auth.uid() or public.is_apym_admin());
create policy "admins manage reports" on public.reports for update using (public.is_apym_admin()) with check (public.is_apym_admin());
create policy "admins read audit logs" on public.audit_logs for select using (public.is_apym_admin());
create policy "admins write audit logs" on public.audit_logs for insert with check (public.is_apym_admin());

-- ---------- Private media storage ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('apym-avatars','apym-avatars',false,5242880,array['image/jpeg','image/png','image/webp']),
 ('apym-membership','apym-membership',false,5242880,array['image/jpeg','image/png','image/webp']),
 ('apym-post-media','apym-post-media',false,104857600,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime','video/x-m4v','video/ogg'])
on conflict (id) do update
set public = excluded.public,
   file_size_limit = excluded.file_size_limit,
   allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "users upload own avatar" on storage.objects;
create policy "users upload own avatar" on storage.objects for insert to authenticated
with check (bucket_id='apym-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "users read own avatar" on storage.objects;
create policy "users read own avatar" on storage.objects for select to authenticated
using (bucket_id='apym-avatars' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_apym_approved() or public.is_apym_admin()));
drop policy if exists "users update own avatar" on storage.objects;
create policy "users update own avatar" on storage.objects for update to authenticated
using (bucket_id='apym-avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='apym-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "users delete own avatar" on storage.objects;
create policy "users delete own avatar" on storage.objects for delete to authenticated
using (bucket_id='apym-avatars' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "applicants upload own membership photo" on storage.objects;
create policy "applicants upload own membership photo" on storage.objects for insert to authenticated
with check (bucket_id='apym-membership' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "applicants read own membership photo" on storage.objects;
create policy "applicants read own membership photo" on storage.objects for select to authenticated
using (bucket_id='apym-membership' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_apym_admin()));
drop policy if exists "applicants update own membership photo" on storage.objects;
create policy "applicants update own membership photo" on storage.objects for update to authenticated
using (bucket_id='apym-membership' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='apym-membership' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "approved members upload post media" on storage.objects;
create policy "approved members upload post media" on storage.objects for insert to authenticated
with check (bucket_id='apym-post-media' and public.is_apym_approved() and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "members read post media" on storage.objects;
create policy "members read post media" on storage.objects for select to authenticated
using (bucket_id='apym-post-media' and public.is_apym_approved());
drop policy if exists "owners delete post media" on storage.objects;
create policy "owners delete post media" on storage.objects for delete to authenticated
using (bucket_id='apym-post-media' and (storage.foldername(name))[1]=auth.uid()::text);

grant usage on schema public to anon, authenticated;
grant select on public.chapters to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
