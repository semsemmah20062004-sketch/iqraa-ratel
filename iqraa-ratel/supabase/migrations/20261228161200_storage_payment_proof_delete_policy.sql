-- تسمح للطالبة بحذف صورة إثبات رفعتها بالخطأ، بشرطين:
-- أن تكون داخل مجلدها، وألا تكون الصورة مرتبطة بأي طلب دفع (حتى لا يُمحى دليل دفع).
-- المعلمة غير مقيّدة.
create policy "proofs: delete own unused"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      private.is_admin()
      or (
        (storage.foldername(name))[1] = auth.uid()::text
        and not exists (
          select 1 from public.payments p where p.proof_path = name
        )
      )
    )
  );
