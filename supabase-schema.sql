-- Выполнить в Supabase: SQL Editor → New query → Run.
-- Владелец входит по magic link. Гости читают план и могут менять только
-- отдельные оценки разработчиков и добавлять комментарии.

create table if not exists public.planroom_tasks (
  id text primary key,
  payload jsonb not null,
  position integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.planroom_comments (
  id uuid primary key default gen_random_uuid(),
  task_id text not null references public.planroom_tasks(id) on delete cascade,
  author text not null check (char_length(trim(author)) between 1 and 120),
  body text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.planroom_admins (
  email text primary key check (char_length(trim(email)) between 3 and 320)
);

create table if not exists public.planroom_guest_estimates (
  task_id text primary key references public.planroom_tasks(id) on delete cascade,
  back integer not null default 0 check (back between 0 and 1000),
  front integer not null default 0 check (front between 0 and 1000),
  qa integer not null default 0 check (qa between 0 and 1000),
  updated_at timestamptz not null default now()
);

alter table public.planroom_tasks enable row level security;
alter table public.planroom_comments enable row level security;
alter table public.planroom_admins enable row level security;
alter table public.planroom_guest_estimates enable row level security;

create or replace function public.planroom_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.planroom_admins
    where lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

revoke all on function public.planroom_is_admin() from public;
grant execute on function public.planroom_is_admin() to anon, authenticated;

drop policy if exists "public can read planroom tasks" on public.planroom_tasks;
drop policy if exists "public can write planroom tasks" on public.planroom_tasks;
drop policy if exists "admins can insert planroom tasks" on public.planroom_tasks;
drop policy if exists "admins can update planroom tasks" on public.planroom_tasks;
drop policy if exists "admins can delete planroom tasks" on public.planroom_tasks;
create policy "public can read planroom tasks"
  on public.planroom_tasks for select using (true);
create policy "admins can insert planroom tasks"
  on public.planroom_tasks for insert with check (public.planroom_is_admin());
create policy "admins can update planroom tasks"
  on public.planroom_tasks for update using (public.planroom_is_admin()) with check (public.planroom_is_admin());
create policy "admins can delete planroom tasks"
  on public.planroom_tasks for delete using (public.planroom_is_admin());

drop policy if exists "public can read planroom comments" on public.planroom_comments;
drop policy if exists "public can write planroom comments" on public.planroom_comments;
drop policy if exists "public can add planroom comments" on public.planroom_comments;
drop policy if exists "admins can delete planroom comments" on public.planroom_comments;
create policy "public can read planroom comments"
  on public.planroom_comments for select using (true);
create policy "public can add planroom comments"
  on public.planroom_comments for insert with check (true);
create policy "admins can delete planroom comments"
  on public.planroom_comments for delete using (public.planroom_is_admin());

drop policy if exists "public can read guest estimates" on public.planroom_guest_estimates;
drop policy if exists "public can write guest estimates" on public.planroom_guest_estimates;
drop policy if exists "public can insert guest estimates" on public.planroom_guest_estimates;
drop policy if exists "public can update guest estimates" on public.planroom_guest_estimates;
create policy "public can read guest estimates"
  on public.planroom_guest_estimates for select using (true);
create policy "public can insert guest estimates"
  on public.planroom_guest_estimates for insert with check (true);
create policy "public can update guest estimates"
  on public.planroom_guest_estimates for update using (true) with check (true);

create index if not exists planroom_comments_task_created_idx
  on public.planroom_comments (task_id, created_at desc);

create index if not exists planroom_guest_estimates_updated_idx
  on public.planroom_guest_estimates (updated_at desc);

grant select, insert, update on table public.planroom_guest_estimates to anon, authenticated;
grant select, insert on table public.planroom_comments to anon, authenticated;

create or replace function public.touch_planroom_task()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists planroom_tasks_touch_updated_at on public.planroom_tasks;
create trigger planroom_tasks_touch_updated_at
before update on public.planroom_tasks
for each row execute function public.touch_planroom_task();

drop trigger if exists planroom_guest_estimates_touch_updated_at on public.planroom_guest_estimates;
create trigger planroom_guest_estimates_touch_updated_at
before update on public.planroom_guest_estimates
for each row execute function public.touch_planroom_task();
create table if not exists public.planroom_jira_totals (
  epic_key text primary key check (epic_key ~ '^[A-Z][A-Z0-9_]*-[0-9]+$'),
  front numeric not null check (front >= 0),
  back numeric not null check (back >= 0),
  qa numeric not null check (qa >= 0)
);

alter table public.planroom_jira_totals
  add column if not exists front_count integer check (front_count >= 0),
  add column if not exists back_count integer check (back_count >= 0),
  add column if not exists qa_count integer check (qa_count >= 0),
  add column if not exists jira_fact jsonb check (jsonb_typeof(jira_fact) = 'object'),
  add column if not exists jira_completed jsonb check (jsonb_typeof(jira_completed) = 'object'),
  add column if not exists jira_taken jsonb check (jsonb_typeof(jira_taken) = 'object');

alter table public.planroom_jira_totals enable row level security;
revoke all on public.planroom_jira_totals from anon, authenticated;
grant select on public.planroom_jira_totals to anon, authenticated;
grant insert, update on public.planroom_jira_totals to authenticated;

drop policy if exists "read Jira totals for planner epics" on public.planroom_jira_totals;
create policy "read Jira totals for planner epics"
  on public.planroom_jira_totals for select to anon, authenticated using (
    exists (select 1 from public.planroom_tasks as task
      where coalesce(nullif(task.payload->>'jiraKey', ''), task.payload->'sync'->>'epicKey') = epic_key
        and task.payload->>'archived' is distinct from 'true')
  );

drop policy if exists "owner can insert Jira totals" on public.planroom_jira_totals;
create policy "owner can insert Jira totals"
  on public.planroom_jira_totals for insert to authenticated with check (public.planroom_is_admin());
drop policy if exists "owner can update Jira totals" on public.planroom_jira_totals;
create policy "owner can update Jira totals"
  on public.planroom_jira_totals for update to authenticated
  using (public.planroom_is_admin()) with check (public.planroom_is_admin());
