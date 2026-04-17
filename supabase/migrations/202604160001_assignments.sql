-- ============================================================================
-- Assignments
-- ============================================================================
-- Core rule:
-- An assignment is not considered complete just because status says so.
-- Completion is derived from proof upload presence and submitted_at.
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

  -- User-facing workflow state
  status public.assignment_status not null default 'pending',

  -- Mission Zero core rule: proof is required to truly finish the assignment
  proof_required boolean not null default true,

  -- Populated when a valid upload is attached / accepted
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

-- ----------------------------------------------------------------------------
-- Helper function to compute derived assignment state
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Safety trigger:
-- Prevent manual "submitted" unless submitted_at is present.
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Enable RLS
-- ----------------------------------------------------------------------------
alter table public.assignments enable row level security;

-- Read own assignments
drop policy if exists "Users can view own assignments" on public.assignments;
create policy "Users can view own assignments"
on public.assignments
for select
using (auth.uid() = user_id);

-- Insert own assignments
drop policy if exists "Users can create own assignments" on public.assignments;
create policy "Users can create own assignments"
on public.assignments
for insert
with check (auth.uid() = user_id);

-- Update own assignments
drop policy if exists "Users can update own assignments" on public.assignments;
create policy "Users can update own assignments"
on public.assignments
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Delete own assignments
drop policy if exists "Users can delete own assignments" on public.assignments;
create policy "Users can delete own assignments"
on public.assignments
for delete
using (auth.uid() = user_id);