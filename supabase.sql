-- Таблицы для статистики игр («Паук», FreeCell, «Сапёр», «Сокобан»).
-- Скрипт можно выполнять повторно: данные он не трогает, только дополняет таблицы.
-- Вставить целиком в Supabase: SQL Editor → New query → Run.
-- Игра может только добавлять игроков и партии и читать статистику;
-- изменить или удалить чужие записи через публичный ключ нельзя.

create table if not exists public.players (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists public.games (
  id uuid primary key,
  player_id uuid not null references public.players(id),
  suits smallint not null check (suits in (1, 2, 4)),
  won boolean not null,
  score integer not null check (score between -100000 and 100000),
  moves integer not null check (moves between 0 and 100000),
  seconds integer not null check (seconds between 0 and 10000000),
  finished_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Какая игра: spider, freecell, mines или sokoban (у старых записей — spider).
-- У «Сапёра» в suits хранится уровень: 1 — новичок, 2 — любитель, 4 — профи.
-- У «Сокобана» в suits — набор уровней (1, 2, 4), в score — номер пройденного уровня.
alter table public.games add column if not exists game text not null default 'spider';
alter table public.games drop constraint if exists games_game_check;
alter table public.games add constraint games_game_check check (game in ('spider', 'freecell', 'mines', 'sokoban'));

create index if not exists games_player_idx on public.games (player_id);

alter table public.players enable row level security;
alter table public.games enable row level security;

drop policy if exists "read players" on public.players;
drop policy if exists "add players" on public.players;
drop policy if exists "read games" on public.games;
drop policy if exists "add games" on public.games;

create policy "read players" on public.players for select to anon using (true);
create policy "add players" on public.players for insert to anon with check (true);
create policy "read games" on public.games for select to anon using (true);
create policy "add games" on public.games for insert to anon with check (true);

-- Сводка для таблицы рекордов: по игроку, игре и уровню (числу мастей).
-- Один игрок = одно имя: записи с одинаковым именем (регистр и лишние пробелы не важны),
-- созданные на разных устройствах, считаются одним игроком — тем, что появился раньше.
drop view if exists public.stats;
create view public.stats with (security_invoker = on) as
with canon as (
  select p.id,
         first_value(p.id) over w as player_id,
         first_value(p.name) over w as name
  from public.players p
  -- translate — чтобы русские буквы приводились к строчным при любой локали базы
  window w as (partition by lower(translate(regexp_replace(btrim(p.name), '\s+', ' ', 'g'),
    'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя')) order by p.created_at, p.id)
)
select
  c.player_id,
  c.name,
  g.game,
  g.suits,
  count(*) as games,
  count(*) filter (where g.won) as wins,
  max(g.score) filter (where g.won) as best_score,
  min(g.moves) filter (where g.won) as best_moves,
  min(g.seconds) filter (where g.won) as best_time
from public.games g
join canon c on c.id = g.player_id
group by c.player_id, c.name, g.game, g.suits;

grant select, insert on public.players, public.games to anon;
grant select on public.stats to anon;
