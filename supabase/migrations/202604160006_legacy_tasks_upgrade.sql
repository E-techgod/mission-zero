-- ============================================================================
-- Legacy tasks -> assignments repair migration
-- ============================================================================
-- Purpose:
-- - Repair databases that only ran 20260416_init.sql
-- - Create the current Mission Zero schema used by the app
-- - Backfill legacy task records into assignments/uploads when possible
-- ============================================================================

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'assignment_priority'
  ) then
    create type public.assignment_priority as enum ('low', 'medium', 'high');
  end if;

  if not exists (
    select 1
    from pg_type
    where typname = 'assignment_status'
  ) then
    create type public.assignment_status as enum ('pending', 'needs_proof', 'submitted', 'overdue');
  end if;

  if not exists (
    select 1
    from pg_type
    where typname = 'upload_status'
  ) then
    create type public.upload_status as enum ('uploading', 'uploaded', 'failed');
  end if;
end
$$;

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  course text not null check (char_length(trim(course)) > 0),
  description text,
  due_at timestamptz not null,
  priority public.assignment_priority not null default 'medium',
  status public.assignment_status not null default 'pending',
  proof_required boolean not null default true,
  submitted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint assignments_submitted_requires_proof
    check (
      submitted_at is null
      or proof_required = true
    )
);

create index if not exists assignments_user_id_idx
  on public.assignments (user_id);

create index if not exists assignments_due_at_idx
  on public.assignments (due_at);

create index if not exists assignments_user_due_idx
  on public.assignments (user_id, due_at);

create index if not exists assignments_user_status_idx
  on public.assignments (user_id, status);

drop trigger if exists assignments_set_updated_at on public.assignments;
create trigger assignments_set_updated_at
before update on public.assignments
for each row
execute function public.set_updated_at();

create or replace function public.compute_assignment_status(
  p_due_at timestamptz,
  p_submitted_at timestamptz,
  p_has_upload boolean
)
returns public.assignment_status
language plpgsql
stable
as $$
begin
  if p_submitted_at is not null and p_has_upload then
    return 'submitted';
  elsif p_due_at < timezone('utc', now()) then
    return 'overdue';
  elsif p_has_upload then
    return 'needs_proof';
  else
    return 'pending';
  end if;
end;
$$;

create or replace function public.guard_assignment_submission()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'submitted' and new.submitted_at is null then
    raise exception 'Assignments cannot be marked submitted without submitted_at';
  end if;

  return new;
end;
$$;

drop trigger if exists assignments_guard_submission on public.assignments;
create trigger assignments_guard_submission
before insert or update on public.assignments
for each row
execute function public.guard_assignment_submission();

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

drop trigger if exists uploads_set_updated_at on public.uploads;
create trigger uploads_set_updated_at
before update on public.uploads
for each row
execute function public.set_updated_at();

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

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'tasks'
  ) then
    insert into public.assignments (
      id,
      user_id,
      title,
      course,
      description,
      due_at,
      priority,
      status,
      proof_required,
      submitted_at,
      created_at,
      updated_at
    )
    select
      t.id,
      t.user_id,
      t.title,
      'General',
      t.description,
      coalesce(
        t.due_date::timestamptz,
        t.completed_at,
        t.created_at,
        timezone('utc', now())
      ) as due_at,
      case
        when t.priority in ('low', 'medium', 'high')
          then t.priority::public.assignment_priority
        else 'medium'::public.assignment_priority
      end as priority,
      case
        when t.completed_at is not null or t.proof_file_path is not null
          then 'submitted'::public.assignment_status
        when t.due_date is not null and t.due_date::timestamptz < timezone('utc', now())
          then 'overdue'::public.assignment_status
        else 'pending'::public.assignment_status
      end as status,
      true as proof_required,
      t.completed_at as submitted_at,
      coalesce(t.created_at, timezone('utc', now())) as created_at,
      coalesce(t.updated_at, timezone('utc', now())) as updated_at
    from public.tasks t
    on conflict (id) do nothing;
  end if;
end $$;

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'tasks'
  ) then
    insert into public.uploads (
      assignment_id,
      user_id,
      file_name,
      file_path,
      file_size,
      mime_type,
      bucket_name,
      status,
      created_at,
      updated_at,
      uploaded_at,
      metadata
    )
    select
      t.id as assignment_id,
      t.user_id,
      reverse(split_part(reverse(t.proof_file_path), '/', 1)) as file_name,
      t.proof_file_path as file_path,
      0 as file_size,
      'application/octet-stream' as mime_type,
      'task-proofs' as bucket_name,
      'uploaded'::public.upload_status as status,
      coalesce(t.created_at, timezone('utc', now())) as created_at,
      coalesce(t.updated_at, timezone('utc', now())) as updated_at,
      coalesce(t.completed_at, t.updated_at, t.created_at, timezone('utc', now())) as uploaded_at,
      jsonb_build_object('migrated_from', 'tasks.proof_file_path') as metadata
    from public.tasks t
    where t.proof_file_path is not null
      and t.proof_file_path <> ''
    on conflict (file_path) do nothing;
  end if;
end $$;

update public.assignments a
set
  submitted_at = coalesce(a.submitted_at, timezone('utc', now())),
  status = 'submitted'
where exists (
  select 1
  from public.uploads u
  where u.assignment_id = a.id
    and u.status = 'uploaded'
)
  and a.submitted_at is null;

create table if not exists public.streak_tracking (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_zero_day date,
  last_activity_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists streak_tracking_set_updated_at on public.streak_tracking;
create trigger streak_tracking_set_updated_at
before update on public.streak_tracking
for each row
execute function public.set_updated_at();

create table if not exists public.daily_zero_mode (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  assignments_completed integer not null default 0 check (assignments_completed >= 0),
  uploads_completed integer not null default 0 check (uploads_completed >= 0),
  overdue_count integer not null default 0 check (overdue_count >= 0),
  achieved_zero boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint daily_zero_mode_unique_user_day unique (user_id, day)
);

create index if not exists daily_zero_mode_user_day_idx
  on public.daily_zero_mode (user_id, day desc);

drop trigger if exists daily_zero_mode_set_updated_at on public.daily_zero_mode;
create trigger daily_zero_mode_set_updated_at
before update on public.daily_zero_mode
for each row
execute function public.set_updated_at();

create or replace function public.refresh_daily_zero_mode(
  p_user_id uuid,
  p_day date
)
returns void
language plpgsql
as $$
declare
  v_assignments_completed integer;
  v_uploads_completed integer;
  v_overdue_count integer;
  v_achieved_zero boolean;
begin
  select count(*)
  into v_assignments_completed
  from public.assignments a
  where a.user_id = p_user_id
    and a.submitted_at is not null
    and (a.submitted_at at time zone 'utc')::date = p_day;

  select count(*)
  into v_uploads_completed
  from public.uploads u
  where u.user_id = p_user_id
    and u.status = 'uploaded'
    and u.uploaded_at is not null
    and (u.uploaded_at at time zone 'utc')::date = p_day;

  select count(*)
  into v_overdue_count
  from public.assignments a
  where a.user_id = p_user_id
    and a.due_at::date <= p_day
    and a.submitted_at is null;

  v_achieved_zero := (v_overdue_count = 0 and v_uploads_completed > 0);

  insert into public.daily_zero_mode (
    user_id,
    day,
    assignments_completed,
    uploads_completed,
    overdue_count,
    achieved_zero
  )
  values (
    p_user_id,
    p_day,
    v_assignments_completed,
    v_uploads_completed,
    v_overdue_count,
    v_achieved_zero
  )
  on conflict (user_id, day)
  do update set
    assignments_completed = excluded.assignments_completed,
    uploads_completed = excluded.uploads_completed,
    overdue_count = excluded.overdue_count,
    achieved_zero = excluded.achieved_zero,
    updated_at = timezone('utc', now());
end;
$$;

create or replace function public.recalculate_user_streak(
  p_user_id uuid
)
returns void
language plpgsql
as $$
declare
  v_current_streak integer := 0;
  v_longest_streak integer := 0;
  v_last_zero_day date;
  v_cursor_day date;
  v_has_zero boolean;
  r record;
begin
  select max(day)
  into v_last_zero_day
  from public.daily_zero_mode
  where user_id = p_user_id
    and achieved_zero = true;

  if v_last_zero_day is not null then
    v_cursor_day := v_last_zero_day;

    loop
      select exists (
        select 1
        from public.daily_zero_mode
        where user_id = p_user_id
          and day = v_cursor_day
          and achieved_zero = true
      ) into v_has_zero;

      exit when not v_has_zero;

      v_current_streak := v_current_streak + 1;
      v_cursor_day := v_cursor_day - interval '1 day';
    end loop;
  end if;

  for r in
    with ordered as (
      select
        day,
        row_number() over (order by day) as rn
      from public.daily_zero_mode
      where user_id = p_user_id
        and achieved_zero = true
    ),
    grouped as (
      select
        day,
        day - (rn || ' days')::interval as grp
      from ordered
    )
    select count(*) as streak_len
    from grouped
    group by grp
  loop
    if r.streak_len > v_longest_streak then
      v_longest_streak := r.streak_len;
    end if;
  end loop;

  insert into public.streak_tracking (
    user_id,
    current_streak,
    longest_streak,
    last_zero_day,
    last_activity_at
  )
  values (
    p_user_id,
    v_current_streak,
    v_longest_streak,
    v_last_zero_day,
    timezone('utc', now())
  )
  on conflict (user_id)
  do update set
    current_streak = excluded.current_streak,
    longest_streak = greatest(public.streak_tracking.longest_streak, excluded.longest_streak),
    last_zero_day = excluded.last_zero_day,
    last_activity_at = excluded.last_activity_at,
    updated_at = timezone('utc', now());
end;
$$;

create or replace function public.handle_upload_streak_updates()
returns trigger
language plpgsql
as $$
declare
  v_user_id uuid;
  v_day date;
begin
  v_user_id := coalesce(new.user_id, old.user_id);
  v_day := timezone('utc', now())::date;

  perform public.refresh_daily_zero_mode(v_user_id, v_day);
  perform public.recalculate_user_streak(v_user_id);

  return null;
end;
$$;

drop trigger if exists uploads_update_streak_after_insert on public.uploads;
create trigger uploads_update_streak_after_insert
after insert on public.uploads
for each row
execute function public.handle_upload_streak_updates();

drop trigger if exists uploads_update_streak_after_update on public.uploads;
create trigger uploads_update_streak_after_update
after update on public.uploads
for each row
execute function public.handle_upload_streak_updates();

drop trigger if exists uploads_update_streak_after_delete on public.uploads;
create trigger uploads_update_streak_after_delete
after delete on public.uploads
for each row
execute function public.handle_upload_streak_updates();

alter table public.assignments enable row level security;
alter table public.uploads enable row level security;
alter table public.streak_tracking enable row level security;
alter table public.daily_zero_mode enable row level security;

drop policy if exists "Users can view own assignments" on public.assignments;
create policy "Users can view own assignments"
on public.assignments
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own assignments" on public.assignments;
create policy "Users can create own assignments"
on public.assignments
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own assignments" on public.assignments;
create policy "Users can update own assignments"
on public.assignments
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own assignments" on public.assignments;
create policy "Users can delete own assignments"
on public.assignments
for delete
using (auth.uid() = user_id);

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

drop policy if exists "Users can view own streak tracking" on public.streak_tracking;
create policy "Users can view own streak tracking"
on public.streak_tracking
for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert own streak tracking" on public.streak_tracking;
create policy "Users can insert own streak tracking"
on public.streak_tracking
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own streak tracking" on public.streak_tracking;
create policy "Users can update own streak tracking"
on public.streak_tracking
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can view own daily zero mode" on public.daily_zero_mode;
create policy "Users can view own daily zero mode"
on public.daily_zero_mode
for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert own daily zero mode" on public.daily_zero_mode;
create policy "Users can insert own daily zero mode"
on public.daily_zero_mode
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own daily zero mode" on public.daily_zero_mode;
create policy "Users can update own daily zero mode"
on public.daily_zero_mode
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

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

create or replace view public.dashboard_metrics as
select
  a.user_id,
  count(*)::int as total_assignments,
  count(*) filter (where a.status = 'pending')::int as pending_assignments,
  count(*) filter (where a.status = 'submitted')::int as submitted_assignments,
  count(*) filter (where a.status = 'overdue')::int as overdue_assignments,
  count(*) filter (
    where a.due_at::date = (timezone('utc', now()))::date
  )::int as due_today,
  count(*) filter (
    where a.due_at >= date_trunc('week', timezone('utc', now()))
      and a.due_at < date_trunc('week', timezone('utc', now())) + interval '7 days'
  )::int as due_this_week
from public.assignments a
group by a.user_id;