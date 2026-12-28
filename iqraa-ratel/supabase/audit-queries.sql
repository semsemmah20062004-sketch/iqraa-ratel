-- =====================================================================
-- استعلامات تدقيق للقراءة فقط — تُشغَّل من Supabase → SQL Editor
-- لا تعدّل أي بيانات. الغرض: التحقق من الحالة الفعلية لقاعدة الإنتاج.
-- =====================================================================

-- 1) كل دوال SECURITY DEFINER في المخطط public وصلاحياتها و search_path
select
  p.oid::regprocedure                as function_signature,
  case when p.prorettype = 'trigger'::regtype then 'trigger' else 'callable' end as kind,
  coalesce(array_to_string(p.proconfig, ', '), '(none)') as settings,
  coalesce(array_to_string(p.proacl, ', '), '(default: PUBLIC)') as grants
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosecdef
order by kind, function_signature;

-- 2) الجداول التي لم يُفعَّل عليها RLS
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and not c.relrowsecurity
order by 1;

-- 3) كل السياسات الموجودة (للتحقق من عدم وجود سياسة مفتوحة بالخطأ)
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 4) صلاحيات anon و authenticated على جداول public (يجب ألا يوجد INSERT/UPDATE/DELETE
--    لـ anon على أي جدول حساس)
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated')
group by table_name, grantee
order by table_name, grantee;

-- 5) دوال بلا search_path مثبّت (تحذير المتصفح الأمني)
select p.oid::regprocedure as function_signature
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosecdef
  and p.proconfig is null
order by 1;

-- 6) سياسات التخزين (إثباتات الدفع)
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects';

-- 7) تأكيد أن مجلد إثباتات الدفع خاص
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'payment-proofs';

-- 8) فهارس الجداول الحساسة (لأداء سياسات RLS)
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles','payments','subscriptions','videos','video_packages',
                    'live_sessions','live_session_students','live_session_packages',
                    'course_lesson_progress','lesson_progress')
order by tablename, indexname;
