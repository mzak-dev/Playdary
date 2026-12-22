create function public.login_showcase()
returns table (id bigint, name text, hypes integer, score real, release_date bigint, cover text, genres jsonb, themes jsonb, platforms jsonb)
language sql stable security definer set search_path = '' as $$
  with picked as (
    (
      select g.id
      from public.games g
      where g.release_date > (extract(epoch from now()) * 1000)::bigint
        and g.data ->> 'cover' is not null
        and not coalesce(g.data -> 'themes', '[]'::jsonb) ? 'Erotic'
      order by g.hypes desc, g.id
      limit 12
    )
    union all
    (
      select g.id
      from public.games g
      where g.score >= 80
        and g.rating_count >= 100
        and g.release_date <= (extract(epoch from now()) * 1000)::bigint
        and g.data ->> 'cover' is not null
        and not coalesce(g.data -> 'themes', '[]'::jsonb) ? 'Erotic'
      order by g.rating_count desc, g.id
      limit 28
    )
  )
  select g.id, g.name, g.hypes, g.score, g.release_date,
    g.data ->> 'cover', g.data -> 'genres', g.data -> 'themes', g.data -> 'platforms'
  from picked p
  join public.games g on g.id = p.id;
$$;

revoke execute on function public.login_showcase() from public;
grant execute on function public.login_showcase() to anon, authenticated;
