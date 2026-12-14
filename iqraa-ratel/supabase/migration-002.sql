-- شغّله مرة واحدة في SQL Editor (بعد schema.sql): يضيف البريد الإلكتروني للملف الشخصي ليظهر للمعلمة
alter table public.profiles add column if not exists email text not null default '';
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email = '';

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (new.id,
          coalesce(left(new.raw_user_meta_data->>'full_name', 100), ''),
          coalesce(left(new.raw_user_meta_data->>'phone', 30), ''),
          coalesce(new.email, ''));
  return new;
end $$;
