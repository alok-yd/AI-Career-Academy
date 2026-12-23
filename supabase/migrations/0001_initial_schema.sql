-- AI Career Academy initial relational foundation.
-- Apply with Supabase CLI or a PostgreSQL migration runner.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('en','hi')),
  education_level text,
  graduation_year integer,
  employment_status text,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.careers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  summary text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  description text
);

create table if not exists public.career_skills (
  career_id uuid not null references public.careers(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  importance smallint not null default 3 check (importance between 1 and 5),
  target_level smallint not null default 3 check (target_level between 1 and 5),
  primary key (career_id, skill_id)
);

create table if not exists public.learner_careers (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  career_id uuid not null references public.careers(id),
  is_primary boolean not null default false,
  status text not null default 'active' check (status in ('active','paused','completed')),
  created_at timestamptz not null default now()
);
create unique index if not exists one_active_primary_career_per_learner
  on public.learner_careers(learner_id) where is_primary and status = 'active';

create table if not exists public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  career_id uuid not null references public.careers(id),
  title text not null,
  version integer not null default 1,
  status text not null default 'draft' check (status in ('draft','active','archived','completed')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (learner_id, career_id, version)
);

create table if not exists public.roadmap_items (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  skill_id uuid references public.skills(id),
  title text not null,
  description text,
  item_type text not null default 'lesson',
  position integer not null,
  estimated_minutes integer,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed','skipped')),
  completed_at timestamptz,
  unique (roadmap_id, position)
);

create table if not exists public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  roadmap_item_id uuid references public.roadmap_items(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  minutes_spent integer check (minutes_spent is null or minutes_spent >= 0),
  reflection text
);

create table if not exists public.skill_evidence (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  skill_id uuid not null references public.skills(id),
  source_type text not null,
  source_id uuid,
  rubric_version text not null,
  score numeric(5,2) check (score is null or score between 0 and 100),
  confidence numeric(4,3) check (confidence is null or confidence between 0 and 1),
  assessed_at timestamptz not null default now(),
  evidence jsonb not null default '{}'::jsonb
);

create table if not exists public.ai_interactions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  agent_name text not null,
  provider text not null,
  model text not null,
  prompt_version text not null,
  input_tokens integer,
  output_tokens integer,
  latency_ms integer,
  status text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.learner_careers enable row level security;
alter table public.roadmaps enable row level security;
alter table public.roadmap_items enable row level security;
alter table public.learning_sessions enable row level security;
alter table public.skill_evidence enable row level security;
alter table public.ai_interactions enable row level security;

create policy "Learners can read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Learners can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Learners can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Learners manage own career goals" on public.learner_careers
  for all using (auth.uid() = learner_id) with check (auth.uid() = learner_id);
create policy "Learners manage own roadmaps" on public.roadmaps
  for all using (auth.uid() = learner_id) with check (auth.uid() = learner_id);
create policy "Learners access items in own roadmaps" on public.roadmap_items
  for all using (exists (select 1 from public.roadmaps r where r.id = roadmap_id and r.learner_id = auth.uid()))
  with check (exists (select 1 from public.roadmaps r where r.id = roadmap_id and r.learner_id = auth.uid()));
create policy "Learners manage own learning sessions" on public.learning_sessions
  for all using (auth.uid() = learner_id) with check (auth.uid() = learner_id);
create policy "Learners access own skill evidence" on public.skill_evidence
  for all using (auth.uid() = learner_id) with check (auth.uid() = learner_id);
create policy "Learners read own AI interaction metadata" on public.ai_interactions
  for select using (auth.uid() = learner_id);

-- Public catalogue tables contain curated, non-private content.
alter table public.careers enable row level security;
alter table public.skills enable row level security;
alter table public.career_skills enable row level security;
create policy "Published careers are readable" on public.careers
  for select using (is_published);
create policy "Skills catalogue is readable" on public.skills
  for select using (true);
create policy "Career skill map is readable" on public.career_skills
  for select using (true);
