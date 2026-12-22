create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.linked_accounts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('steam')),
  external_id text not null,
  display_name text,
  profile_visible boolean,
  games_visible boolean,
  show_playing boolean not null default true,
  auto_list boolean not null default true,
  reviewed boolean not null default false,
  linked_at timestamptz not null default now(),
  checked_at timestamptz,
  games_synced_at timestamptz,
  primary key (user_id, provider),
  unique (provider, external_id)
);

create table public.link_states (
  state uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '15 minutes'
);

create table public.now_playing (
  user_id uuid not null,
  provider text not null,
  external_id text,
  game_id bigint references public.games (id) on delete set null,
  title text not null,
  started_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  primary key (user_id, provider),
  foreign key (user_id, provider) references public.linked_accounts (user_id, provider) on delete cascade
);

create table public.played_games (
  user_id uuid not null,
  provider text not null,
  external_id text not null,
  game_id bigint references public.games (id) on delete set null,
  title text not null,
  minutes_total integer not null default 0,
  minutes_2w integer not null default 0,
  baseline_minutes integer not null default 0,
  last_played_at timestamptz not null default now(),
  dismissed boolean not null default false,
  primary key (user_id, provider, external_id),
  foreign key (user_id, provider) references public.linked_accounts (user_id, provider) on delete cascade
);

create index link_states_user_id_idx on public.link_states (user_id);
create index now_playing_game_id_idx on public.now_playing (game_id);
create index played_games_user_game_idx on public.played_games (user_id, game_id);
create index played_games_game_id_idx on public.played_games (game_id);
create index games_steam_id_idx on public.games ((details ->> 'steamId')) where details ->> 'steamId' is not null;

alter table public.linked_accounts enable row level security;
alter table public.link_states enable row level security;
alter table public.now_playing enable row level security;
alter table public.played_games enable row level security;

revoke all on public.linked_accounts, public.link_states, public.now_playing, public.played_games from anon, authenticated;
grant select on public.linked_accounts, public.now_playing, public.played_games to authenticated;
grant update (show_playing, auto_list) on public.linked_accounts to authenticated;
grant all on public.linked_accounts, public.link_states, public.now_playing, public.played_games to service_role;

create policy linked_accounts_select on public.linked_accounts for select to authenticated using (user_id = (select auth.uid()));
create policy linked_accounts_update on public.linked_accounts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy now_playing_select on public.now_playing for select to authenticated using (user_id = (select auth.uid()));
create policy played_games_select on public.played_games for select to authenticated using (user_id = (select auth.uid()));

create function public.steam_game(p_app text) returns bigint
language sql stable security definer set search_path = '' as $$
  select g.id from public.games g where g.details ->> 'steamId' = p_app order by g.rating_count desc nulls last, g.id limit 1;
$$;

create function public.track_played_list_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  changed public.list_items := coalesce(new, old);
  list public.lists;
begin
  select * into list from public.lists l where l.id = changed.list_id;
  if tg_op = 'INSERT' then
    update public.played_games p set baseline_minutes = p.minutes_total
    where p.user_id = list.user_id and p.game_id = changed.game_id;
  elsif list.name = 'playing' and list.user_id = (select auth.uid()) then
    update public.played_games p set dismissed = true
    where p.user_id = list.user_id and p.game_id = changed.game_id;
  end if;
  return null;
end;
$$;

create trigger list_items_track_played after insert or delete on public.list_items
  for each row execute function public.track_played_list_change();

create function public.put_on_playing(p_user uuid, p_games bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  if coalesce(cardinality(p_games), 0) = 0 then
    return;
  end if;

  insert into public.lists (user_id, name) values (p_user, 'playing')
  on conflict (user_id, name) do update set name = excluded.name
  returning id into target;

  delete from public.list_items li using public.lists l
  where l.id = li.list_id and l.user_id = p_user and l.name = 'wishlist' and li.game_id = any (p_games);

  insert into public.list_items (list_id, game_id)
  select target, g.id from public.games g
  where g.id = any (p_games)
    and not exists (
      select 1 from public.list_items li join public.lists l on l.id = li.list_id
      where l.user_id = p_user and li.game_id = g.id
    );
end;
$$;

create function public.apply_played_games(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  select public.put_on_playing(p_user, array(
    select p.game_id
    from public.played_games p
    join public.linked_accounts a on a.user_id = p.user_id and a.provider = p.provider
    where p.user_id = p_user and a.auto_list and a.reviewed
      and p.game_id is not null and not p.dismissed and p.minutes_2w >= 60
      and not exists (
        select 1 from public.list_items li join public.lists l on l.id = li.list_id
        where l.user_id = p_user and li.game_id = p.game_id and l.name <> 'wishlist'
      )
  ));
$$;

create function public.record_presence(p_players jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  player record;
begin
  for player in
    select a.user_id, p.name, p.visible, p.app, p.title, n.title as previous
    from jsonb_to_recordset(p_players) as p (id text, name text, visible boolean, app text, title text)
    join public.linked_accounts a on a.provider = 'steam' and a.external_id = p.id
    left join public.now_playing n on n.user_id = a.user_id and n.provider = a.provider
  loop
    update public.linked_accounts a
    set display_name = coalesce(player.name, a.display_name),
        profile_visible = player.visible,
        checked_at = now(),
        games_synced_at = case when player.previous is distinct from player.title and player.previous is not null then null else a.games_synced_at end
    where a.user_id = player.user_id and a.provider = 'steam';

    if player.title is null then
      delete from public.now_playing n where n.user_id = player.user_id and n.provider = 'steam';
    else
      insert into public.now_playing as n (user_id, provider, external_id, game_id, title)
      values (player.user_id, 'steam', player.app, public.steam_game(player.app), player.title)
      on conflict (user_id, provider) do update
      set started_at = case when n.title = excluded.title and n.seen_at > now() - interval '15 minutes' then n.started_at else now() end,
          external_id = excluded.external_id,
          game_id = excluded.game_id,
          title = excluded.title,
          seen_at = now();
    end if;
  end loop;
end;
$$;

create function public.steam_accounts_to_check(p_limit int) returns table (external_id text)
language sql stable security definer set search_path = '' as $$
  select a.external_id from public.linked_accounts a
  where a.provider = 'steam'
  order by a.checked_at nulls first
  limit p_limit;
$$;

create function public.steam_accounts_to_sync(p_limit int) returns table (user_id uuid, external_id text)
language sql stable security definer set search_path = '' as $$
  select a.user_id, a.external_id
  from public.linked_accounts a
  left join public.now_playing n on n.user_id = a.user_id and n.provider = a.provider
  where a.provider = 'steam'
    and (a.games_synced_at is null
      or a.games_synced_at < now() - interval '1 day'
      or (n.user_id is not null and a.games_synced_at < now() - interval '1 hour'))
  order by a.games_synced_at nulls first
  limit p_limit;
$$;

create function public.record_played(p_user uuid, p_visible boolean, p_games jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.linked_accounts a set games_visible = p_visible, games_synced_at = now()
  where a.user_id = p_user and a.provider = 'steam';
  if not found or not p_visible then
    return;
  end if;

  update public.played_games p set minutes_2w = 0 where p.user_id = p_user and p.provider = 'steam' and p.minutes_2w > 0;

  insert into public.played_games as p (user_id, provider, external_id, game_id, title, minutes_total, minutes_2w, baseline_minutes)
  select p_user, 'steam', g.app, public.steam_game(g.app), g.title, g.total, g.recent, g.total
  from jsonb_to_recordset(p_games) as g (app text, title text, total int, recent int)
  on conflict (user_id, provider, external_id) do update
  set game_id = excluded.game_id,
      title = excluded.title,
      minutes_2w = excluded.minutes_2w,
      last_played_at = case when excluded.minutes_total > p.minutes_total then now() else p.last_played_at end,
      minutes_total = excluded.minutes_total;

  perform public.apply_played_games(p_user);
end;
$$;

create function public.confirm_played_games(p_games bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  update public.linked_accounts a set reviewed = true where a.user_id = me and a.provider = 'steam';
  if not found then
    return;
  end if;

  perform public.put_on_playing(me, array(
    select p.game_id from public.played_games p
    where p.user_id = me and p.game_id = any (p_games)
      and not exists (
        select 1 from public.list_items li join public.lists l on l.id = li.list_id
        where l.user_id = me and li.game_id = p.game_id and l.name <> 'wishlist'
      )
  ));

  update public.played_games p set dismissed = true
  where p.user_id = me and p.minutes_2w >= 60 and p.game_id is not null and not (p.game_id = any (p_games));
end;
$$;

create function public.play_prompts() returns table (kind text, game_id bigint, title text, cover text)
language sql stable security definer set search_path = '' as $$
  select case l.name when 'playing' then 'finished' else 'return' end, g.id, g.name, g.data ->> 'cover'
  from public.played_games p
  join public.games g on g.id = p.game_id
  join public.list_items li on li.game_id = g.id
  join public.lists l on l.id = li.list_id and l.user_id = p.user_id
  where p.user_id = (select auth.uid())
    and (
      (l.name = 'playing' and p.last_played_at < now() - interval '30 days' and li.created_at < now() - interval '30 days')
      or (l.name in ('done', 'dropped') and p.minutes_2w > 0 and p.minutes_total - p.baseline_minutes >= 60)
    )
  order by p.last_played_at desc
  limit 5;
$$;

create function public.dismiss_play_prompt(p_game_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.played_games p set baseline_minutes = p.minutes_total, last_played_at = now()
  where p.user_id = (select auth.uid()) and p.game_id = p_game_id;
$$;

create function public.unlink_account(p_provider text) returns void
language sql security definer set search_path = '' as $$
  delete from public.linked_accounts a where a.user_id = (select auth.uid()) and a.provider = p_provider;
$$;

drop function public.friend_cards();

create function public.friend_cards()
returns table (friend_id uuid, username text, since timestamptz, done int, rated int, match real, playing_id bigint, playing_name text, muted boolean, live_since timestamptz)
language sql stable security definer set search_path = '' as $$
  select
    p.id,
    p.username,
    f.created_at,
    case when v.ok then (select count(*)::int from public.list_items li join public.lists l on l.id = li.list_id where l.user_id = p.id and l.name = 'done') end,
    case when v.ok then (select count(*)::int from public.ratings r where r.user_id = p.id) end,
    case when v.ok then public.taste_match(p.id) end,
    case when live.title is null then pg.id else live.id end,
    coalesce(live.title, pg.name),
    exists (select 1 from public.friend_mutes m where m.user_id = (select auth.uid()) and m.friend_id = p.id),
    live.started_at
  from public.friendships f
  join public.profiles p on p.id = case when f.user_id = (select auth.uid()) then f.friend_id else f.user_id end
  cross join lateral (select public.can_view(p.id) as ok) v
  left join lateral (
    select g.id, g.name
    from public.list_items li
    join public.lists l on l.id = li.list_id
    join public.games g on g.id = li.game_id
    where v.ok and l.user_id = p.id and l.name = 'playing'
    order by li.created_at desc
    limit 1
  ) pg on true
  left join lateral (
    select g.id, coalesce(g.name, n.title) as title, n.started_at
    from public.now_playing n
    join public.linked_accounts a on a.user_id = n.user_id and a.provider = n.provider
    left join public.games g on g.id = n.game_id
    where v.ok and n.user_id = p.id and a.show_playing and n.seen_at > now() - interval '15 minutes'
    order by n.seen_at desc
    limit 1
  ) live on true
  where f.status = 'accepted' and (select auth.uid()) in (f.user_id, f.friend_id)
  order by p.username;
$$;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'sync_playing_secret', 'Header value that lets pg_cron call sync-playing');

create function public.is_sync_secret(p_secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets s where s.name = 'sync_playing_secret' and s.decrypted_secret = p_secret);
$$;

create function public.request_play_sync() returns void
language plpgsql security definer set search_path = '' as $$
declare
  base text := (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'project_url');
  secret text := (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'sync_playing_secret');
begin
  if base is null or not exists (select 1 from public.linked_accounts) then
    return;
  end if;
  perform net.http_post(
    url := base || '/functions/v1/sync-playing',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sync-secret', secret),
    timeout_milliseconds := 60000
  );
end;
$$;

select cron.schedule('sync-playing', '*/5 * * * *', 'select public.request_play_sync()');
select cron.schedule('clean-cron-history', '17 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);

revoke execute on function
  public.steam_game(text), public.track_played_list_change(), public.put_on_playing(uuid, bigint[]), public.apply_played_games(uuid),
  public.record_presence(jsonb), public.steam_accounts_to_check(int), public.steam_accounts_to_sync(int),
  public.record_played(uuid, boolean, jsonb), public.is_sync_secret(text), public.request_play_sync()
from public, anon, authenticated;
grant execute on function
  public.record_presence(jsonb), public.steam_accounts_to_check(int), public.steam_accounts_to_sync(int),
  public.record_played(uuid, boolean, jsonb), public.is_sync_secret(text)
to service_role;

revoke execute on function
  public.confirm_played_games(bigint[]), public.play_prompts(), public.dismiss_play_prompt(bigint), public.unlink_account(text), public.friend_cards()
from public, anon;
grant execute on function
  public.confirm_played_games(bigint[]), public.play_prompts(), public.dismiss_play_prompt(bigint), public.unlink_account(text), public.friend_cards()
to authenticated;
