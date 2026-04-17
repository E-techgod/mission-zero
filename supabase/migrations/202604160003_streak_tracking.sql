-- ============================================================================
-- Streak Tracking
-- ============================================================================
-- Tracks daily completion behavior for Mission Zero.
-- A day counts as "zero mode achieved" when the user finishes the day with
-- no overdue work and at least one uploaded/submitted assignment activity,
-- or whatever rule you want to evolve this into later.
-- ============================================================================

create table if not exists public.streak_tracking (
  user_id uuid primary key references auth.users(id) on delete cascade,

  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),

  last_zero_day date,
  last_activity_at timestamptz,

  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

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

create trigger daily_zero_mode_set_updated_at
before update on public.daily_zero_mode
for each row
execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Rebuild a user's daily stats for a given date
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Recompute current and longest streak from daily_zero_mode
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Trigger wrapper for uploads -> refresh daily metrics + streaks
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Enable RLS
-- ----------------------------------------------------------------------------
alter table public.streak_tracking enable row level security;
alter table public.daily_zero_mode enable row level security;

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