-- ============================================================================
-- Uploads
-- ============================================================================
-- Uploads are linked to assignments and drive completion.
-- A successful upload can set submitted_at and status='submitted'.
-- ============================================================================

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'upload_status'
  ) then
    create type public.upload_status as enum ('uploading', 'uploaded', 'failed');
  end if;
end
$$;

create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,

  file_name text not null check (char_length(trim(file_name)) > 0),
  file_path text not null unique,
  file_size bigint not null check (file_size >= 0),
  mime_type text not null,
  bucket_name text not null default 'assignment-proofs',

  status public.upload_status not null default 'uploading',

  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  uploaded_at timestamptz,

  metadata jsonb not null default '{}'::jsonb
);

create index if not exists uploads_user_id_idx
  on public.uploads (user_id);

create index if not exists uploads_assignment_id_idx
  on public.uploads (assignment_id);

create index if not exists uploads_assignment_status_idx
  on public.uploads (assignment_id, status);

create trigger uploads_set_updated_at
before update on public.uploads
for each row
execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Ensure upload belongs to the same assignment owner
-- ----------------------------------------------------------------------------
create or replace function public.guard_upload_assignment_ownership()
returns trigger
language plpgsql
as $$
declare
  v_assignment_user_id uuid;
begin
  select user_id
  into v_assignment_user_id
  from public.assignments
  where id = new.assignment_id;

  if v_assignment_user_id is null then
    raise exception 'Assignment does not exist';
  end if;

  if v_assignment_user_id <> new.user_id then
    raise exception 'Upload user_id must match assignment owner';
  end if;

  return new;
end;
$$;

drop trigger if exists uploads_guard_assignment_owner on public.uploads;
create trigger uploads_guard_assignment_owner
before insert or update on public.uploads
for each row
execute function public.guard_upload_assignment_ownership();

-- ----------------------------------------------------------------------------
-- Automatically populate uploaded_at when status becomes uploaded
-- ----------------------------------------------------------------------------
create or replace function public.set_upload_timestamp()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'uploaded' and old.status is distinct from 'uploaded' then
    new.uploaded_at = timezone('utc', now());
  elsif new.status <> 'uploaded' then
    new.uploaded_at = null;
  end if;

  return new;
end;
$$;

drop trigger if exists uploads_set_uploaded_at on public.uploads;
create trigger uploads_set_uploaded_at
before update on public.uploads
for each row
execute function public.set_upload_timestamp();

-- ----------------------------------------------------------------------------
-- Derived completion sync:
-- If an assignment has at least one uploaded proof, mark it submitted.
-- If no valid uploaded proofs remain, revert to pending/overdue.
-- ----------------------------------------------------------------------------
create or replace function public.sync_assignment_from_uploads()
returns trigger
language plpgsql
as $$
declare
  v_assignment_id uuid;
  v_has_uploaded_proof boolean;
  v_due_at timestamptz;
  v_new_status public.assignment_status;
begin
  v_assignment_id := coalesce(new.assignment_id, old.assignment_id);

  select exists (
    select 1
    from public.uploads u
    where u.assignment_id = v_assignment_id
      and u.status = 'uploaded'
  )
  into v_has_uploaded_proof;

  select due_at
  into v_due_at
  from public.assignments
  where id = v_assignment_id;

  v_new_status := public.compute_assignment_status(
    v_due_at,
    case when v_has_uploaded_proof then timezone('utc', now()) else null end,
    v_has_uploaded_proof
  );

  update public.assignments
  set
    submitted_at = case
      when v_has_uploaded_proof then coalesce(submitted_at, timezone('utc', now()))
      else null
    end,
    status = v_new_status,
    updated_at = timezone('utc', now())
  where id = v_assignment_id;

  return null;
end;
$$;

drop trigger if exists uploads_sync_assignment_after_insert on public.uploads;
create trigger uploads_sync_assignment_after_insert
after insert on public.uploads
for each row
execute function public.sync_assignment_from_uploads();

drop trigger if exists uploads_sync_assignment_after_update on public.uploads;
create trigger uploads_sync_assignment_after_update
after update on public.uploads
for each row
execute function public.sync_assignment_from_uploads();

drop trigger if exists uploads_sync_assignment_after_delete on public.uploads;
create trigger uploads_sync_assignment_after_delete
after delete on public.uploads
for each row
execute function public.sync_assignment_from_uploads();

-- ----------------------------------------------------------------------------
-- Enable RLS
-- ----------------------------------------------------------------------------
alter table public.uploads enable row level security;

drop policy if exists "Users can view own uploads" on public.uploads;
create policy "Users can view own uploads"
on public.uploads
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own uploads" on public.uploads;
create policy "Users can create own uploads"
on public.uploads
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own uploads" on public.uploads;
create policy "Users can update own uploads"
on public.uploads
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own uploads" on public.uploads;
create policy "Users can delete own uploads"
on public.uploads
for delete
using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Storage bucket for assignment proofs
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('assignment-proofs', 'assignment-proofs', false)
on conflict (id) do nothing;

-- Users can read their own files
drop policy if exists "Users can read own assignment proofs" on storage.objects;
create policy "Users can read own assignment proofs"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'assignment-proofs'
  and owner = auth.uid()
);

-- Users can upload their own files
drop policy if exists "Users can upload own assignment proofs" on storage.objects;
create policy "Users can upload own assignment proofs"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'assignment-proofs'
  and owner = auth.uid()
);

-- Users can update their own files
drop policy if exists "Users can update own assignment proofs" on storage.objects;
create policy "Users can update own assignment proofs"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'assignment-proofs'
  and owner = auth.uid()
)
with check (
  bucket_id = 'assignment-proofs'
  and owner = auth.uid()
);

-- Users can delete their own files
drop policy if exists "Users can delete own assignment proofs" on storage.objects;
create policy "Users can delete own assignment proofs"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'assignment-proofs'
  and owner = auth.uid()
);