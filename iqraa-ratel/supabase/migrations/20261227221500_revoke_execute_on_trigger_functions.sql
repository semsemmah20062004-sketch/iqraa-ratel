-- =====================================================================
-- تقوية أمنية: منع استدعاء دوال التريجر (SECURITY DEFINER) من واجهة REST
-- =====================================================================
-- دوال التريجر لا تُستدعى أبداً عبر /rest/v1/rpc، لكن PostgreSQL يسمح بذلك
-- ما دامت الصلاحية ممنوحة لـ PUBLIC. هذه الصلاحية لا لزوم لها إطلاقاً:
-- تنفيذ التريجر لا يخضع لفحص EXECUTE، لذلك سحبها آمن تماماً ولا يؤثر على
-- إنشاء الحسابات أو تعديل الأدوار أو الموافقة على المدفوعات.
--
-- ملاحظة: هذه المهاجرة لا تلمس دوال الاستعلام العادية مثل is_admin
-- وhas_active_package وcan_join_live وcan_watch_video، لأن سياسات RLS
-- تعتمد عليها وتُنفَّذ بصلاحيات المستخدم نفسه؛ سحب صلاحيتها سيعطّل
-- قراءة الباقات والحصص والفيديوهات.
-- =====================================================================

do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke all on function %s from public', fn.signature);
    execute format('revoke all on function %s from anon, authenticated', fn.signature);
    raise notice 'revoked execute on trigger function %', fn.signature;
  end loop;
end
$$;

-- تأكيد أن دالة إكمال الدرس متاحة للطلاب المسجّلين فقط (تكرار آمن).
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'complete_course_lesson'
      and pg_get_function_identity_arguments(p.oid) = 'uuid, uuid'
  ) then
    execute 'revoke all on function public.complete_course_lesson(uuid, uuid) from public, anon';
    execute 'grant execute on function public.complete_course_lesson(uuid, uuid) to authenticated';
  end if;
end
$$;
