-- UNFOOLABLE: run this once in the Supabase SQL editor (Project > SQL Editor > New query).

create table if not exists public.results (
  id                 bigint generated always as identity primary key,
  puzzle_id          int     not null check (puzzle_id between 1 and 1000),
  device_id          uuid    not null,
  nickname           text    not null check (char_length(nickname) between 2 and 20),
  caught             boolean not null,
  used_interrogation boolean not null default false,
  seconds_left       int     not null check (seconds_left between 0 and 30),
  proof_correct      boolean not null default false,
  points             int     not null check (points between 0 and 400),
  played_on          date    not null,
  created_at         timestamptz not null default now(),
  check (caught or points = 0),
  unique (puzzle_id, device_id)          -- one play per device per case
);

alter table public.results enable row level security;

-- The public (anon) key may add a result. It cannot read, edit or delete the raw table.
drop policy if exists "anyone can add a result" on public.results;
create policy "anyone can add a result"
  on public.results for insert to anon
  with check (true);

grant insert on public.results to anon;

-- Read-only views for the game. They hide device_id.
create or replace view public.puzzle_stats as
  select puzzle_id,
         count(*)::int                       as plays,
         (count(*) filter (where caught))::int as caught
  from public.results
  group by puzzle_id;

create or replace view public.leaderboard_case as
  select puzzle_id, nickname, points
  from public.results
  where caught and points > 0;

create or replace view public.leaderboard_alltime as
  select (array_agg(nickname order by created_at desc))[1] as nickname,
         sum(points)::int                                  as points,
         count(*)::int                                     as cases
  from public.results
  group by device_id;

grant select on public.puzzle_stats, public.leaderboard_case, public.leaderboard_alltime to anon;
