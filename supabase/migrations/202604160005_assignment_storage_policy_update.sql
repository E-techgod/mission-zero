-- ============================================================================
-- Assignment proof storage policy update
-- ============================================================================
-- Align storage access with the new upload flow:
--   assignment-proofs/<user_id>/<assignment_id>/<random-file>
-- This lets the browser upload directly while ensuring the path belongs to the
-- authenticated user and one of their assignments.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('assignment-proofs', 'assignment-proofs', false)
on conflict (id) do nothing;

drop policy if exists "Users can read own assignment proofs" on storage.objects;
create policy "Users can read own assignment proofs"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'assignment-proofs'
  and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists "Users can upload own assignment proofs" on storage.objects;
create policy "Users can upload own assignment proofs"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'assignment-proofs'
  and split_part(name, '/', 1) = auth.uid()::text
  and exists (
    select 1
    from public.assignments a
    where a.id::text = split_part(name, '/', 2)
      and a.user_id = auth.uid()
  )
);

drop policy if exists "Users can update own assignment proofs" on storage.objects;
create policy "Users can update own assignment proofs"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'assignment-proofs'
  and split_part(name, '/', 1) = auth.uid()::text
)
with check (
  bucket_id = 'assignment-proofs'
  and split_part(name, '/', 1) = auth.uid()::text
  and exists (
    select 1
    from public.assignments a
    where a.id::text = split_part(name, '/', 2)
      and a.user_id = auth.uid()
  )
);

drop policy if exists "Users can delete own assignment proofs" on storage.objects;
create policy "Users can delete own assignment proofs"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'assignment-proofs'
  and split_part(name, '/', 1) = auth.uid()::text
);
