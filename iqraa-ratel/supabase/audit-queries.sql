-- =====================================================================
-- استعلامات تدقيق للقراءة فقط — تُشغَّل من Supabase → SQL Editor
-- لا تعدّل أي بيانات. الغرض: التحقق من الحالة الفعلية لقاعدة الإنتاج.
-- كل استعلام مستقل؛ شغّل ما تحتاجه فقط.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) دوال SECURITY DEFINER في public و private مع search_path والصلاحيات
-- ---------------------------------------------------------------------
select
  n.nspname                          as schema_name,
  p.oid::regprocedure                as function_signature,
  case when p.prorettype = 'trigger'::regtype then 'trigger' else 'callable' end as kind,
  pg_get_userbyid(p.proowner)        as owner,
  coalesce(array_to_string(p.proconfig, ', '), '(none)') as settings,
  coalesce(array_to_string(p.proacl, ', '), '(default: PUBLIC)') as grants
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'private')
  and p.prosecdef
order by schema_name, kind, function_signature;

-- 1ب) نفس الدوال بلا search_path مثبّت (خطر اختطاف مسار البحث)
select n.nspname as schema_name, p.oid::regprocedure as function_without_search_path
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'private')
  and p.prosecdef
  and p.proconfig is null
order by 1, 2;

-- ---------------------------------------------------------------------
-- 2) صلاحيات التنفيذ الفعلية على كل دوال public و private حسب الدور
--    (PUBLIC يظهر باسم - أي أن أي دور يستطيع الاستدعاء عبر /rest/v1/rpc)
-- ---------------------------------------------------------------------
select
  n.nspname                        as schema_name,
  p.oid::regprocedure              as function_signature,
  case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
  a.privilege_type
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
where n.nspname in ('public', 'private')
  and a.privilege_type = 'EXECUTE'
  and (a.grantee = 0
       or pg_get_userbyid(a.grantee) in ('anon', 'authenticated', 'service_role'))
order by schema_name, function_signature, grantee;

-- ---------------------------------------------------------------------
-- 3) تعريف الدوال الثلاث الحسّاسة (مراجعة أمنية بند 2)
--    لا يمكن مراجعة جسم الدالة من الريبو، لأنها أُنشئت من SQL Editor مباشرة.
-- ---------------------------------------------------------------------
select p.oid::regprocedure as function_signature, pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and (
    (p.proname = 'published_courses' and p.pronargs = 0)
    or (p.proname = 'course_lessons' and p.pronargs = 1)
    or (p.proname = 'complete_course_lesson' and p.pronargs = 2)
  );

-- ---------------------------------------------------------------------
-- 4) الجداول بلا RLS: العادية والمقسّمة والأجنبية والمادية
-- ---------------------------------------------------------------------
select n.nspname as schema_name, c.relname as relation, c.relkind as kind,
       case c.relkind when 'r' then 'table'
                      when 'p' then 'partitioned table'
                      when 'f' then 'foreign table'
                      when 'm' then 'materialized view' end as kind_label
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'private')
  and c.relkind in ('r', 'p', 'f', 'm')
  and not c.relrowsecurity
order by 1, 4, 2;

-- 4ب) الأبناء (partitions) وحالة RLS لكل منها
select parent.relname as parent_table, child.relname as partition,
       child.relkind as kind, child.relrowsecurity as rls_enabled
from pg_inherits i
join pg_class parent on parent.oid = i.inhparent
join pg_class child  on child.oid  = i.inhrelid
join pg_namespace n  on n.oid = parent.relnamespace
where n.nspname in ('public', 'private')
order by parent.relname, child.relname;

-- 4ج) العروض التي لا تمرّر صلاحيات المستخدم (security_invoker غير مفعّل)
select n.nspname as schema_name, c.relname as view_name,
       coalesce(array_to_string(c.reloptions, ', '), '(default: definer)') as options
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'private')
  and c.relkind in ('v', 'm')
order by 1, 2;

-- ---------------------------------------------------------------------
-- 5) كل السياسات في public و private و storage
-- ---------------------------------------------------------------------
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname in ('public', 'private', 'storage')
order by schemaname, tablename, policyname;

-- ---------------------------------------------------------------------
-- 6) صلاحيات المخططات (USAGE / CREATE) لكل دور
-- ---------------------------------------------------------------------
select n.nspname as schema_name,
       case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
       a.privilege_type
from pg_namespace n
cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) a
where n.nspname in ('public', 'private', 'storage', 'auth')
  and (a.grantee = 0
       or pg_get_userbyid(a.grantee) in ('anon', 'authenticated', 'service_role'))
order by 1, 2, 3;

-- 6ب) هل يستطيع anon/authenticated إنشاء كائنات داخل public أو private؟
select n.nspname as schema_name,
       case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
       a.privilege_type
from pg_namespace n
cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) a
where n.nspname in ('public', 'private')
  and a.privilege_type = 'CREATE'
order by 1, 2;

-- ---------------------------------------------------------------------
-- 7) صلاحيات التسلسلات (sequences) — تسمح بمعرفة آخر قيمة وتجاوز الترقيم
-- ---------------------------------------------------------------------
select sequence_schema, sequence_name, grantee, privilege_type
from information_schema.role_usage_grants
where object_type = 'SEQUENCE'
  and grantee in ('anon', 'authenticated', 'PUBLIC')
order by 1, 2, 3;

-- 7ب) صلاحيات التسلسلات من كتالوج pg_class (يشمل USAGE وSELECT وUPDATE)
select n.nspname as schema_name, c.relname as sequence_name,
       case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
       a.privilege_type
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral aclexplode(coalesce(c.relacl, acldefault('s', c.relowner))) a
where c.relkind = 'S'
  and n.nspname in ('public', 'private')
  and (a.grantee = 0
       or pg_get_userbyid(a.grantee) in ('anon', 'authenticated'))
order by 1, 2, 3;

-- ---------------------------------------------------------------------
-- 8) صلاحيات الجداول والأعمدة لـ anon و authenticated
--    (يجب ألا يوجد INSERT/UPDATE/DELETE لـ anon على أي جدول حسّاس)
-- ---------------------------------------------------------------------
select table_schema, table_name, grantee,
       string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema in ('public', 'private')
  and grantee in ('anon', 'authenticated')
group by table_schema, table_name, grantee
order by table_schema, table_name, grantee;

-- 8ب) الصلاحيات على مستوى الأعمدة (قد تسمح بقراءة عمود حساس دون الجدول كله)
select table_schema, table_name, column_name, grantee, privilege_type
from information_schema.column_privileges
where table_schema in ('public', 'private')
  and grantee in ('anon', 'authenticated')
order by 1, 2, 3, 4;

-- ---------------------------------------------------------------------
-- 9) الصلاحيات الافتراضية (تُطبَّق تلقائياً على أي كائن جديد)
-- ---------------------------------------------------------------------
select pg_get_userbyid(d.defaclrole) as owner,
       coalesce(n.nspname, '(all schemas)') as schema_name,
       d.defaclobjtype as object_type,
       d.defaclacl as acl
from pg_default_acl d
left join pg_namespace n on n.oid = d.defaclnamespace
order by 1, 2, 3;

-- ---------------------------------------------------------------------
-- 10) الإضافات المثبتة داخل public (خطر اختطاف الدوال عند search_path مفتوح)
-- ---------------------------------------------------------------------
select e.extname, n.nspname as schema_name
from pg_extension e
join pg_namespace n on n.oid = e.extnamespace
order by 1;

-- ---------------------------------------------------------------------
-- 11) سياسات التخزين وحاوية إثباتات الدفع
-- ---------------------------------------------------------------------
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
order by policyname;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
order by id;

-- ---------------------------------------------------------------------
-- 12) الفهارس: تغطية سياسات RLS + الفهارس غير المستخدمة (بند 16)
--     لا تحذف أي فهرس بناءً على هذا الاستعلام وحده؛ راجع idx_scan بعد
--     فترة ترافيك حقيقي، وتأكد أن الفهرس لا يخدم قيداً أو مفتاحاً أجنبياً.
-- ---------------------------------------------------------------------
select schemaname, relname as table_name, indexrelname as index_name,
       idx_scan, idx_tup_read, idx_tup_fetch,
       pg_size_pretty(pg_relation_size(indexrelid)) as index_size
from pg_stat_user_indexes
where schemaname = 'public'
order by idx_scan asc, pg_relation_size(indexrelid) desc;

-- 12ب) الفهارس التي تخدم قيداً (unique/primary) — لا تُحذف بحجة عدم الاستخدام
select c.relname as index_name, i.indisunique, i.indisprimary,
       t.relname as table_name
from pg_index i
join pg_class c on c.oid = i.indexrelid
join pg_class t on t.oid = i.indrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public'
  and (i.indisunique or i.indisprimary)
order by t.relname, c.relname;

-- 12ج) تغطية مفاتيح RLS: فهارس على أعمدة student_id / session_id / package_id
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles','payments','subscriptions','videos','video_packages',
                    'live_sessions','live_session_students','live_session_packages',
                    'course_lesson_progress','lesson_progress','contact_messages')
order by tablename, indexname;
