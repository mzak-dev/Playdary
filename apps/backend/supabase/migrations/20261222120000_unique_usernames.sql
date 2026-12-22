update public.profiles p
set username = left(btrim(p.username), 27) || '_' || left(p.id::text, 4)
where char_length(btrim(p.username)) < 3
  or exists (
    select 1 from public.profiles o
    where lower(btrim(o.username)) = lower(btrim(p.username)) and (o.created_at, o.id) < (p.created_at, p.id)
  );

update public.profiles set username = btrim(username) where username <> btrim(username);

alter table public.profiles add constraint profiles_username_trimmed check (username = btrim(username));
create unique index profiles_username_lower_key on public.profiles (lower(username));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'username'), ''),
      left(btrim(split_part(new.email, '@', 1)), 27) || '_' || left(new.id::text, 4)
    )
  );
  return new;
end;
$$;

create function public.username_taken(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where lower(p.username) = lower(btrim(name)));
$$;

revoke execute on function public.username_taken(text) from public;
grant execute on function public.username_taken(text) to anon, authenticated;
