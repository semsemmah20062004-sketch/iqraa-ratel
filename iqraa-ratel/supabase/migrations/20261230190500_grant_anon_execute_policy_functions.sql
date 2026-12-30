-- سياسات RLS في هذا المشروع تستدعي دوال private.* داخل تعبير السياسة نفسه،
-- وPostgres يقيّم التعبير بصلاحية الدور الذي ينفّذ الاستعلام.
-- الترحيل 20261227221500 سحب تنفيذ هذه الدوال عن anon، فصار أي استعلام عام
-- على packages يفشل بـ "permission denied for function is_admin"، لأن سياسة
-- القراءة العامة هي (active OR private.is_admin()). النتيجة: الزائر غير المسجّل
-- لا يرى أسعار الباقات (ترجع الصفحة إلى الأسعار المبدئية المكتوبة في الكود)
-- وصفحة /tajweed تظهر بدون أي قائمة تشغيل.
-- إعادة المنح لـ anon تعيد السلوك المقصود: الدالة ترجع false للزائر غير المسجّل.
grant execute on function private.is_admin() to anon;
grant execute on function private.can_join_live(uuid) to anon;
