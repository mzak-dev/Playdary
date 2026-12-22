drop function public.friend_activity(int);
drop function public.friend_events(uuid[], int);

create function public.friend_events(p_users uuid[], p_limit int, p_kinds text[] default null)
returns table (friend_id uuid, username text, kind text, game_id bigint, game_name text, cover text, score smallint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.friend_id, e.username, e.kind, e.game_id, e.game_name, e.cover, e.score, e.created_at
  from (
    select r.user_id as friend_id, p.username, 'rated' as kind, g.id as game_id, g.name as game_name, g.data ->> 'cover' as cover, r.score, r.created_at
    from public.ratings r
    join public.profiles p on p.id = r.user_id
    join public.games g on g.id = r.game_id
    where r.user_id = any (p_users)
    union all
    select fo.user_id, p.username, 'follow', g.id, g.name, g.data ->> 'cover', null::smallint, fo.created_at
    from public.follows fo
    join public.profiles p on p.id = fo.user_id
    join public.games g on g.id = fo.game_id
    where fo.user_id = any (p_users)
    union all
    select l.user_id, p.username, case l.name when 'done' then 'done' else 'wish' end, g.id, g.name, g.data ->> 'cover', null::smallint, li.created_at
    from public.list_items li
    join public.lists l on l.id = li.list_id
    join public.profiles p on p.id = l.user_id
    join public.games g on g.id = li.game_id
    where l.user_id = any (p_users) and l.name in ('done', 'wishlist')
  ) e
  where public.can_view(e.friend_id) and (p_kinds is null or e.kind = any (p_kinds))
  order by e.created_at desc
  limit p_limit;
$$;

create function public.friend_activity(p_limit int default 40, p_kinds text[] default null)
returns table (friend_id uuid, username text, kind text, game_id bigint, game_name text, cover text, score smallint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from public.friend_events(
    array(
      select i from public.my_friend_ids() as i
      where not exists (select 1 from public.friend_mutes m where m.user_id = (select auth.uid()) and m.friend_id = i)
    ),
    least(p_limit, 100),
    p_kinds
  );
$$;

revoke execute on function public.friend_events(uuid[], int, text[]) from public, anon, authenticated;
revoke execute on function public.friend_activity(int, text[]) from public, anon;
grant execute on function public.friend_activity(int, text[]) to authenticated;
