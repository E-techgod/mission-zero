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