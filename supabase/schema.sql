-- BLIP Platform — Complete Supabase Postgres, Auth Trigger, RLS, and Storage Schema
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/dipymogpmeycqqojlqmi/sql/new

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  bio text default '',
  avatar_url text,
  banner_url text,
  links jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text default 'dark',
  feed_style text default 'pulse',
  reduced_motion boolean default false,
  compact_feed boolean default false,
  account_private boolean default false,
  allow_messages_from text default 'everyone',
  show_activity_status boolean default true,
  two_factor_enabled boolean default false,
  notify_likes boolean default true,
  notify_comments boolean default true,
  notify_followers boolean default true,
  notify_mentions boolean default true,
  notify_messages boolean default true,
  notify_worlds boolean default true
);

create table if not exists public.follows (
  follower_id uuid references public.profiles(id) on delete cascade,
  following_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_id, following_id)
);

create table if not exists public.worlds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  category text not null,
  description text not null,
  cover_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.world_members (
  world_id uuid references public.worlds(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  joined_at timestamptz default now(),
  primary key (world_id, user_id)
);

create table if not exists public.ir_rooms (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('movies', 'gaming', 'music', 'hangout', 'discuss', 'learn')),
  room_type text not null check (room_type in ('public', 'private', 'creator', 'community')),
  description text not null,
  host_id uuid not null references public.profiles(id) on delete cascade,
  participant_count int default 1,
  is_live boolean default true,
  cover_url text,
  created_at timestamptz default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  world_id uuid references public.worlds(id) on delete set null,
  ir_room_id uuid references public.ir_rooms(id) on delete set null,
  media_type text not null check (media_type in ('text', 'photo', 'video')),
  media_url text,
  caption text default '',
  hashtags text[] default '{}',
  audience text not null default 'public' check (audience in ('public', 'followers', 'private')),
  shares_count int default 0,
  created_at timestamptz default now()
);

create table if not exists public.post_likes (
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_bookmarks (
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  media_url text,
  text_overlay text default '',
  accent_tone text default 'violet',
  created_at timestamptz default now(),
  expires_at timestamptz default (now() + interval '24 hours')
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  updated_at timestamptz default now()
);

create table if not exists public.conversation_participants (
  conversation_id uuid references public.conversations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  primary key (conversation_id, user_id)
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  text text default '',
  attachment_url text,
  attachment_type text check (attachment_type in ('image', 'video')),
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('like', 'comment', 'follow', 'mention', 'message', 'world')),
  title text not null,
  body text not null,
  read boolean default false,
  target_section text,
  created_at timestamptz default now()
);

-- ============================================================================
-- 2. AUTH TRIGGER (Auto-create profile & settings on signup)
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  raw_username text;
  final_username text;
  final_display text;
begin
  raw_username := regexp_replace(
    lower(coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), split_part(coalesce(new.email, ''), '@', 1), '')),
    '[^a-z0-9_]',
    '',
    'g'
  );

  if raw_username = '' then
    raw_username := 'user_' || left(new.id::text, 8);
  end if;

  if exists (select 1 from public.profiles where username = raw_username and id <> new.id) then
    final_username := raw_username || '_' || left(new.id::text, 4);
  else
    final_username := raw_username;
  end if;

  final_display := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'BLIP Member'
  );

  insert into public.profiles (id, username, display_name)
  values (new.id, final_username, final_display)
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.follows enable row level security;
alter table public.worlds enable row level security;
alter table public.world_members enable row level security;
alter table public.ir_rooms enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_bookmarks enable row level security;
alter table public.post_comments enable row level security;
alter table public.stories enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.direct_messages enable row level security;
alter table public.notifications enable row level security;

-- Profiles
drop policy if exists "Profiles readable by anyone" on public.profiles;
create policy "Profiles readable by anyone" on public.profiles for select using (true);
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

-- Settings
drop policy if exists "Users read own settings" on public.user_settings;
create policy "Users read own settings" on public.user_settings for select using (auth.uid() = user_id);
drop policy if exists "Users insert own settings" on public.user_settings;
create policy "Users insert own settings" on public.user_settings for insert with check (auth.uid() = user_id);
drop policy if exists "Users update own settings" on public.user_settings;
create policy "Users update own settings" on public.user_settings for update using (auth.uid() = user_id);

-- Follows
drop policy if exists "Follows readable" on public.follows;
create policy "Follows readable" on public.follows for select using (true);
drop policy if exists "Users follow others" on public.follows;
create policy "Users follow others" on public.follows for insert with check (auth.uid() = follower_id);
drop policy if exists "Users unfollow others" on public.follows;
create policy "Users unfollow others" on public.follows for delete using (auth.uid() = follower_id);

-- Worlds & Members
drop policy if exists "Worlds readable by anyone" on public.worlds;
create policy "Worlds readable by anyone" on public.worlds for select using (true);
drop policy if exists "Authenticated create worlds" on public.worlds;
create policy "Authenticated create worlds" on public.worlds for insert with check (auth.uid() = created_by);
drop policy if exists "Creators update worlds" on public.worlds;
create policy "Creators update worlds" on public.worlds for update using (auth.uid() = created_by);

drop policy if exists "World members readable" on public.world_members;
create policy "World members readable" on public.world_members for select using (true);
drop policy if exists "Users join worlds" on public.world_members;
create policy "Users join worlds" on public.world_members for insert with check (auth.uid() = user_id);
drop policy if exists "Users leave worlds" on public.world_members;
create policy "Users leave worlds" on public.world_members for delete using (auth.uid() = user_id);

-- IR Rooms
drop policy if exists "Public and community rooms readable" on public.ir_rooms;
create policy "Public and community rooms readable" on public.ir_rooms
  for select using (room_type <> 'private' or auth.uid() = host_id);
drop policy if exists "Users create IR rooms" on public.ir_rooms;
create policy "Users create IR rooms" on public.ir_rooms
  for insert with check (auth.uid() = host_id);
drop policy if exists "Hosts update IR rooms" on public.ir_rooms;
create policy "Hosts update IR rooms" on public.ir_rooms
  for update using (auth.uid() = host_id);

-- Posts, Likes, Bookmarks, Comments
drop policy if exists "Public posts or own posts readable" on public.posts;
create policy "Public posts or own posts readable" on public.posts
  for select using (audience = 'public' or auth.uid() = author_id);
drop policy if exists "Authenticated create posts" on public.posts;
create policy "Authenticated create posts" on public.posts
  for insert with check (auth.uid() = author_id);
drop policy if exists "Authors delete own posts" on public.posts;
create policy "Authors delete own posts" on public.posts
  for delete using (auth.uid() = author_id);
drop policy if exists "Authors update own posts" on public.posts;
create policy "Authors update own posts" on public.posts
  for update using (auth.uid() = author_id);

drop policy if exists "Likes readable" on public.post_likes;
create policy "Likes readable" on public.post_likes for select using (true);
drop policy if exists "Users toggle likes" on public.post_likes;
create policy "Users toggle likes" on public.post_likes for insert with check (auth.uid() = user_id);
drop policy if exists "Users remove likes" on public.post_likes;
create policy "Users remove likes" on public.post_likes for delete using (auth.uid() = user_id);

drop policy if exists "Users manage own bookmarks" on public.post_bookmarks;
create policy "Users manage own bookmarks" on public.post_bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Comments readable" on public.post_comments;
create policy "Comments readable" on public.post_comments for select using (true);
drop policy if exists "Authenticated add comments" on public.post_comments;
create policy "Authenticated add comments" on public.post_comments
  for insert with check (auth.uid() = author_id);
drop policy if exists "Authors delete comments" on public.post_comments;
create policy "Authors delete comments" on public.post_comments
  for delete using (auth.uid() = author_id);

-- Stories
drop policy if exists "Active stories readable" on public.stories;
create policy "Active stories readable" on public.stories
  for select using (expires_at > now());
drop policy if exists "Users create own stories" on public.stories;
create policy "Users create own stories" on public.stories
  for insert with check (auth.uid() = author_id);

-- Conversations & Messages
create or replace function public.is_conversation_member(conv_id uuid, uid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.conversation_participants
    where conversation_id = conv_id and user_id = uid
  );
$$;

drop policy if exists "Participants read conversations" on public.conversations;
create policy "Participants read conversations" on public.conversations
  for select using (public.is_conversation_member(id, auth.uid()));
drop policy if exists "Authenticated create conversations" on public.conversations;
create policy "Authenticated create conversations" on public.conversations
  for insert with check (auth.uid() is not null);
drop policy if exists "Participants update conversations" on public.conversations;
create policy "Participants update conversations" on public.conversations
  for update using (public.is_conversation_member(id, auth.uid()));

drop policy if exists "Participants read membership" on public.conversation_participants;
create policy "Participants read membership" on public.conversation_participants
  for select using (
    user_id = auth.uid() or public.is_conversation_member(conversation_id, auth.uid())
  );
drop policy if exists "Authenticated join conversation" on public.conversation_participants;
create policy "Authenticated join conversation" on public.conversation_participants
  for insert with check (auth.uid() is not null);

drop policy if exists "Participants read messages" on public.direct_messages;
create policy "Participants read messages" on public.direct_messages
  for select using (public.is_conversation_member(conversation_id, auth.uid()));
drop policy if exists "Participants send messages" on public.direct_messages;
create policy "Participants send messages" on public.direct_messages
  for insert with check (
    auth.uid() = sender_id
    and public.is_conversation_member(conversation_id, auth.uid())
  );

-- Notifications
drop policy if exists "Users manage own notifications" on public.notifications;
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications" on public.notifications
  for select using (auth.uid() = recipient_id);
drop policy if exists "Actors create notifications" on public.notifications;
create policy "Actors create notifications" on public.notifications
  for insert with check (auth.uid() = actor_id or auth.uid() = recipient_id);
drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications" on public.notifications
  for update using (auth.uid() = recipient_id);
drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications" on public.notifications
  for delete using (auth.uid() = recipient_id);

-- Enable Realtime for live DMs and notifications
do $$
begin
  alter publication supabase_realtime add table public.direct_messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- 4. STORAGE BUCKETS & POLICIES
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('profile-media', 'profile-media', true),
  ('post-media', 'post-media', true),
  ('message-media', 'message-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for BLIP media" on storage.objects;
create policy "Public read access for BLIP media"
  on storage.objects for select
  using (bucket_id in ('profile-media', 'post-media', 'message-media'));

drop policy if exists "Authenticated upload to own folder" on storage.objects;
create policy "Authenticated upload to own folder"
  on storage.objects for insert
  with check (
    bucket_id in ('profile-media', 'post-media', 'message-media')
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Authenticated delete own media" on storage.objects;
create policy "Authenticated delete own media"
  on storage.objects for delete
  using (
    bucket_id in ('profile-media', 'post-media', 'message-media')
    and auth.uid()::text = (storage.foldername(name))[1]
  );
