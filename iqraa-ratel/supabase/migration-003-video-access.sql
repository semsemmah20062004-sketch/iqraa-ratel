-- لا تعرض بيانات الفيديو إلا للإدارة أو للطالب صاحب اشتراك فعّال في باقة الفيديو.
drop policy if exists "videos: read published if authenticated" on public.videos;
drop policy if exists "videos: read published if entitled" on public.videos;
create policy "videos: read published if entitled" on public.videos
  for select
  using (public.is_admin() or (published and public.can_watch_video(id)));
