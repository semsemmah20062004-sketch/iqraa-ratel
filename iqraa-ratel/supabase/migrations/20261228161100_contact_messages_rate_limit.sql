-- حد بسيط لمنع تكرار رسائل التواصل من نفس بيانات التواصل خلال نافذة قصيرة.
-- طُبّق على مشروع الإنتاج vphqectvfrbanwfconvh في 2026-12-28.
create or replace function public.contact_messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if exists (
    select 1 from public.contact_messages
    where contact = new.contact
      and created_at > now() - interval '60 seconds'
  ) then
    raise exception 'RATE_LIMITED';
  end if;
  return new;
end $$;

drop trigger if exists contact_messages_rate_limit_trg on public.contact_messages;
create trigger contact_messages_rate_limit_trg
  before insert on public.contact_messages
  for each row execute function public.contact_messages_rate_limit();

-- دوال التريجر لا تحتاج صلاحية تنفيذ لأي دور.
revoke all on function public.contact_messages_rate_limit() from public, anon, authenticated;

create index if not exists contact_messages_contact_created_idx
  on public.contact_messages (contact, created_at desc);
