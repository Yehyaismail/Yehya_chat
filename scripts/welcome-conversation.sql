-- Run once in Supabase SQL Editor. Creates only the caller's direct chat with the earliest admin.
create or replace function public.ensure_welcome_conversation()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  owner_id uuid;
  conv_id uuid;
begin
  if me is null then raise exception 'unauthorized'; end if;
  select id into owner_id from public.profiles where role='admin' order by created_at asc limit 1;
  if owner_id is null or owner_id = me then return null; end if;
  select c.id into conv_id
  from public.conversations c
  join public.conversation_members a on a.conversation_id=c.id and a.user_id=me
  join public.conversation_members b on b.conversation_id=c.id and b.user_id=owner_id
  where c.type='direct' limit 1;
  if conv_id is not null then return conv_id; end if;
  insert into public.conversations(type,created_by) values('direct',owner_id) returning id into conv_id;
  insert into public.conversation_members(conversation_id,user_id,role) values
    (conv_id,owner_id,'owner'),(conv_id,me,'member');
  return conv_id;
end;
$$;
revoke all on function public.ensure_welcome_conversation() from public, anon;
grant execute on function public.ensure_welcome_conversation() to authenticated;
