create or replace function public.complete_course_lesson(p_course uuid, p_video uuid)
returns boolean
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_student uuid := auth.uid();
  v_position integer;
  v_can_watch boolean;
begin
  if v_student is null then
    raise exception 'يجب تسجيل الدخول أولاً';
  end if;

  select cl.can_watch, cl.position
    into v_can_watch, v_position
  from public.course_lessons(p_course) cl
  where cl.id = p_video;

  if not found or not coalesce(v_can_watch, false) then
    raise exception 'هذا الدرس غير متاح لهذا الحساب';
  end if;

  if exists (
    select 1
    from public.videos prior
    where prior.course_id = p_course
      and prior.published
      and prior.position < v_position
      and not exists (
        select 1 from public.course_lesson_progress progress
        where progress.student_id = v_student
          and progress.course_id = p_course
          and progress.video_id = prior.id
      )
  ) then
    raise exception 'يجب إكمال الدرس السابق أولاً';
  end if;

  insert into public.course_lesson_progress (student_id, course_id, video_id)
  values (v_student, p_course, p_video)
  on conflict (student_id, video_id) do nothing;

  -- Keep the legacy progress table synchronized because private.lesson_unlocked
  -- uses it to decide whether the next lesson is available.
  insert into public.lesson_progress (student_id, video_id)
  values (v_student, p_video)
  on conflict (student_id, video_id) do nothing;

  return true;
end;
$function$;

revoke all on function public.complete_course_lesson(uuid, uuid) from public, anon;
grant execute on function public.complete_course_lesson(uuid, uuid) to authenticated;
