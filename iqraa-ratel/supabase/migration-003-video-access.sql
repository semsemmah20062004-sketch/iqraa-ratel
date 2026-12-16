-- Keep recorded lesson metadata visible only to admins and students
-- who have an active, approved subscription to one of the linked packages.
drop policy if exists "videos: read published if authenticated" on public.videos;
drop policy if exists "videos: read published if entitled" on public.videos;
drop policy if exists "videos: read purchased package only" on public.videos;

create policy "videos: read purchased package only"
  on public.videos
  for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      published
      and exists (
        select 1
        from public.video_packages vp
        where vp.video_id = videos.id
          and (select private.has_active_package(array[vp.package_id]))
      )
    )
  );
