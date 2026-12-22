create function public.login_showcase()
returns table (id bigint, name text, hypes integer, score real, release_date bigint, cover text, genres jsonb, themes jsonb, platforms jsonb)
language sql stable security definer set search_path = '' as $$
  with safe as (
    select g.*
    from public.games g
    where g.data ->> 'cover' is not null
      and not coalesce(g.data -> 'themes', '[]'::jsonb) ? 'Erotic'
  ),
  upcoming as (
    select s.id from safe s
    where s.release_date > extract(epoch from now()) * 1000
    order by s.hypes desc, s.id
    limit 12
  ),
  acclaimed as (
    select s.id from safe s
    where s.release_date <= extract(epoch from now()) * 1000 and s.score >= 80
    order by s.rating_count desc, s.id
    limit 28
  )
  select s.id, s.name, s.hypes, s.score, s.release_date,
    s.data ->> 'cover', s.data -> 'genres', s.data -> 'themes', s.data -> 'platforms'
  from safe s
  where s.id in (select u.id from upcoming u union all select a.id from acclaimed a);
$$;

revoke execute on function public.login_showcase() from public;
grant execute on function public.login_showcase() to anon, authenticated;
