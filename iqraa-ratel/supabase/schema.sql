-- =====================================================================
-- اقرأ ورتّل — مخطط قاعدة البيانات (Supabase / PostgreSQL)
-- شغّله مرة واحدة من: Supabase → SQL Editor → New query → Run
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- الملفات الشخصية والأدوار ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- إنشاء الملف الشخصي تلقائياً (الدور دائماً student؛ الترقية لمعلمة تتم يدوياً من SQL)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id,
          coalesce(left(new.raw_user_meta_data->>'full_name', 100), ''),
          coalesce(left(new.raw_user_meta_data->>'phone', 30), ''));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- منع الطالب من تغيير دوره بنفسه
create or replace function public.protect_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_admin() and auth.uid() is not null then
    raise exception 'غير مسموح بتغيير الدور';
  end if;
  return new;
end $$;
drop trigger if exists protect_role_trg on public.profiles;
create trigger protect_role_trg before update on public.profiles
  for each row execute function public.protect_role();

-- ---------- الباقات ----------
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('recitation_individual','recitation_group','tajweed_recorded','tajweed_live')),
  name text not null,
  description text not null default '',
  price_egp numeric(10,2) not null check (price_egp >= 0),
  sessions int check (sessions is null or sessions > 0),   -- عدد الحصص (null = غير محدد)
  session_minutes int,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- المدفوعات ----------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid not null references public.packages(id),
  amount_egp numeric(10,2) not null,            -- يُنسخ وقت الطلب حتى لا يتأثر بتغيّر السعر لاحقاً
  proof_path text,                              -- مسار صورة الإثبات في التخزين الخاص
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id)
);
create index if not exists payments_student_idx on public.payments(student_id);
create index if not exists payments_status_idx on public.payments(status);

-- ---------- الاشتراكات ----------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid not null references public.packages(id),
  payment_id uuid references public.payments(id) on delete set null,
  active boolean not null default true,
  sessions_total int,
  sessions_used int not null default 0 check (sessions_used >= 0),
  created_at timestamptz not null default now()
);
create index if not exists subs_student_idx on public.subscriptions(student_id);

-- عند موافقة المعلمة على الدفع يُنشأ الاشتراك تلقائياً
create or replace function public.on_payment_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare pkg public.packages;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select * into pkg from public.packages where id = new.package_id;
    insert into public.subscriptions (student_id, package_id, payment_id, sessions_total)
    values (new.student_id, new.package_id, new.id, pkg.sessions);
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
  elsif new.status = 'rejected' and old.status is distinct from 'rejected' then
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists payment_status_trg on public.payments;
create trigger payment_status_trg before update on public.payments
  for each row execute function public.on_payment_status();

-- هل للمستخدم اشتراك فعّال في إحدى هذه الباقات؟
create or replace function public.has_active_package(pkg_ids uuid[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.student_id = auth.uid() and s.active and s.package_id = any(pkg_ids)
      and (s.sessions_total is null or s.sessions_used < s.sessions_total)
  );
$$;

-- ---------- الفيديوهات ----------
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'tajweed',
  provider_video_id text,            -- معرّف الفيديو لدى خدمة الاستضافة (Bunny)
  thumbnail_url text,
  duration_seconds int,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.video_packages (
  video_id uuid references public.videos(id) on delete cascade,
  package_id uuid references public.packages(id) on delete cascade,
  primary key (video_id, package_id)
);

-- ---------- الحصص المباشرة ----------
create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  duration_minutes int not null default 30,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.live_session_packages (
  session_id uuid references public.live_sessions(id) on delete cascade,
  package_id uuid references public.packages(id) on delete cascade,
  primary key (session_id, package_id)
);
create table if not exists public.live_session_students (
  session_id uuid references public.live_sessions(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  primary key (session_id, student_id)
);
-- رابط الاجتماع في جدول منفصل ليُعرض للمصرّح لهم فقط
create table if not exists public.live_session_links (
  session_id uuid primary key references public.live_sessions(id) on delete cascade,
  url text not null
);

create or replace function public.can_join_live(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or exists (select 1 from public.live_session_students where session_id = sid and student_id = auth.uid())
    or public.has_active_package(array(select package_id from public.live_session_packages where session_id = sid));
$$;

create or replace function public.can_watch_video(vid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or public.has_active_package(array(select package_id from public.video_packages where video_id = vid));
$$;

-- ---------- إعدادات المنصة / آراء / رسائل ----------
create table if not exists public.settings (
  key text primary key,
  value text not null default ''
);
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  body text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  contact text not null check (char_length(contact) between 3 and 150),
  message text not null check (char_length(message) between 5 and 2000),
  created_at timestamptz not null default now()
);

-- =====================================================================
-- الصلاحيات (RLS): لا يصل أحد لشيء إلا بسياسة صريحة
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.packages enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.videos enable row level security;
alter table public.video_packages enable row level security;
alter table public.live_sessions enable row level security;
alter table public.live_session_packages enable row level security;
alter table public.live_session_students enable row level security;
alter table public.live_session_links enable row level security;
alter table public.settings enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_messages enable row level security;

-- profiles
create policy "profile: read own or admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profile: update own or admin" on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- packages: الباقات الفعّالة للجميع، والتعديل للمعلمة فقط
create policy "packages: public read active" on public.packages for select using (active or public.is_admin());
create policy "packages: admin write" on public.packages for all using (public.is_admin()) with check (public.is_admin());

-- payments: الطالب يرى وينشئ طلباته (pending فقط)، والمعلمة تدير الكل
create policy "payments: read own or admin" on public.payments for select using (student_id = auth.uid() or public.is_admin());
create policy "payments: student insert pending" on public.payments for insert
  with check (student_id = auth.uid() and status = 'pending');
create policy "payments: admin update" on public.payments for update using (public.is_admin()) with check (public.is_admin());

-- subscriptions: القراءة للطالب صاحبها أو المعلمة، والكتابة للمعلمة فقط
create policy "subs: read own or admin" on public.subscriptions for select using (student_id = auth.uid() or public.is_admin());
create policy "subs: admin write" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());

-- videos: المنشورة تظهر بياناتها الأساسية للمسجلين؛ التشغيل الفعلي يُتحقق منه على الخادم بدالة can_watch_video
create policy "videos: read published if authenticated" on public.videos for select
  using (public.is_admin() or (published and auth.uid() is not null));
create policy "videos: admin write" on public.videos for all using (public.is_admin()) with check (public.is_admin());
create policy "video_packages: read authenticated" on public.video_packages for select using (auth.uid() is not null);
create policy "video_packages: admin write" on public.video_packages for all using (public.is_admin()) with check (public.is_admin());

-- live
create policy "live: read published if authenticated" on public.live_sessions for select
  using (public.is_admin() or (published and auth.uid() is not null and public.can_join_live(id)));
create policy "live: admin write" on public.live_sessions for all using (public.is_admin()) with check (public.is_admin());
create policy "live_packages: admin all" on public.live_session_packages for all using (public.is_admin()) with check (public.is_admin());
create policy "live_students: read own or admin" on public.live_session_students for select using (student_id = auth.uid() or public.is_admin());
create policy "live_students: admin write" on public.live_session_students for all using (public.is_admin()) with check (public.is_admin());
create policy "live_links: authorized read" on public.live_session_links for select using (public.can_join_live(session_id));
create policy "live_links: admin write" on public.live_session_links for all using (public.is_admin()) with check (public.is_admin());

-- settings: واتساب للجميع، وباقي الإعدادات (مثل رقم إنستاباي) للمسجلين فقط
create policy "settings: read" on public.settings for select using (key = 'whatsapp' or auth.uid() is not null);
create policy "settings: admin write" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- testimonials / contact
create policy "testimonials: public read published" on public.testimonials for select using (published or public.is_admin());
create policy "testimonials: admin write" on public.testimonials for all using (public.is_admin()) with check (public.is_admin());
create policy "contact: anyone insert" on public.contact_messages for insert with check (true);
create policy "contact: admin read" on public.contact_messages for select using (public.is_admin());
create policy "contact: admin delete" on public.contact_messages for delete using (public.is_admin());

-- =====================================================================
-- تخزين إثباتات الدفع (خاص، صور فقط، حتى 5MB)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create policy "proofs: student upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "proofs: read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- =====================================================================
-- بيانات أولية: الباقات بالأسعار المبدئية + إعدادات فارغة تملؤها المعلمة
-- =====================================================================
insert into public.packages (category, name, price_egp, sessions, session_minutes, sort_order) values
  ('recitation_individual', 'حصة واحدة',          80, 1, 30, 10),
  ('recitation_individual', '4 حصص',             280, 4, 30, 20),
  ('recitation_individual', '8 حصص',             480, 8, 30, 30),
  ('recitation_group',      'حصة جماعية',          50, 1, null, 40),
  ('tajweed_recorded',      'التجويد المسجّل',     50, null, null, 50),
  ('tajweed_live',          'التجويد المباشر',     80, 1, null, 60);

insert into public.settings (key, value) values
  ('instapay', ''), ('instapay_name', ''), ('whatsapp', '')
on conflict (key) do nothing;

-- =====================================================================
-- بعد إنشاء حساب المعلمة من الموقع، حوّله إلى Admin بتشغيل هذا السطر
-- (بدّل البريد ببريدها):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'REPLACE_WITH_TEACHER_EMAIL');
-- =====================================================================

-- =====================================================================
-- حماية إضافية: المبلغ يُؤخذ من سعر الباقة (وليس من الطالب) ومسار الإثبات داخل مجلد الطالب
-- =====================================================================
create or replace function public.payments_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare p numeric;
begin
  select price_egp into p from public.packages where id = new.package_id and active;
  if p is null then raise exception 'الباقة غير متاحة'; end if;
  new.amount_egp := p;
  if new.proof_path is not null and split_part(new.proof_path, '/', 1) <> new.student_id::text then
    raise exception 'مسار الإثبات غير صالح';
  end if;
  return new;
end $$;
drop trigger if exists payments_before_insert_trg on public.payments;
create trigger payments_before_insert_trg before insert on public.payments
  for each row execute function public.payments_before_insert();
