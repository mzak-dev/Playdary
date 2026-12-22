create function public.set_list(p_game_id bigint, p_list text default null) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  target uuid;
begin
  if p_list not in ('playing', 'wishlist', 'done', 'dropped') then
    raise exception 'unknown list' using errcode = '22023';
  end if;

  delete from public.list_items li
  using public.lists l
  where l.id = li.list_id and l.user_id = (select auth.uid()) and li.game_id = p_game_id;

  if p_list is null then
    return;
  end if;

  insert into public.lists (user_id, name) values ((select auth.uid()), p_list)
  on conflict (user_id, name) do update set name = excluded.name
  returning id into target;

  insert into public.list_items (list_id, game_id) values (target, p_game_id);
end;
$$;

revoke execute on function public.set_list(bigint, text) from public, anon;
grant execute on function public.set_list(bigint, text) to authenticated;
