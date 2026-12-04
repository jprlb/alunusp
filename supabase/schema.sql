-- Tabelas do alunusp. Rode este arquivo inteiro no Supabase:
-- SQL Editor > New query > cole tudo > Run. Pode rodar de novo sem problema.

create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  numero_usp text unique,
  nome text,
  curso text,
  unidade text,
  grade_atualizada_em timestamptz
);

create table if not exists public.disciplinas (
  codigo text primary key,
  nome text,
  creditos_aula int,
  creditos_trabalho int
);

create table if not exists public.matriculas (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null references public.disciplinas (codigo),
  semestre text not null,
  horarios jsonb not null default '[]'::jsonb,
  unique (aluno_id, codigo, semestre)
);

create table if not exists public.faltas (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null,
  semestre text not null,
  dia date not null default current_date,
  aulas int not null default 1,
  criado_em timestamptz not null default now()
);

alter table public.perfis enable row level security;
alter table public.disciplinas enable row level security;
alter table public.matriculas enable row level security;
alter table public.faltas enable row level security;

-- Cada aluno só vê os próprios dados. Quem grava perfil, disciplinas e
-- matrículas é o servidor do alunusp (chave secreta), depois de ler o Jupiter.
drop policy if exists "ver o próprio perfil" on public.perfis;
create policy "ver o próprio perfil" on public.perfis
  for select using (auth.uid() = id);

drop policy if exists "todos veem disciplinas" on public.disciplinas;
create policy "todos veem disciplinas" on public.disciplinas
  for select using (true);

drop policy if exists "ver as próprias matrículas" on public.matriculas;
create policy "ver as próprias matrículas" on public.matriculas
  for select using (auth.uid() = aluno_id);

drop policy if exists "cuidar das próprias faltas" on public.faltas;
create policy "cuidar das próprias faltas" on public.faltas
  for all using (auth.uid() = aluno_id) with check (auth.uid() = aluno_id);

-- Permissões das tabelas (necessárias quando o projeto não expõe tabelas novas
-- automaticamente para a API).
grant usage on schema public to anon, authenticated, service_role;
grant all on public.perfis, public.disciplinas, public.matriculas, public.faltas to service_role;
grant select on public.perfis, public.disciplinas, public.matriculas to authenticated;
grant select on public.disciplinas to anon;
grant select, insert, update, delete on public.faltas to authenticated;

-- Username público do aluno (usado em reviews e fóruns).
alter table public.perfis add column if not exists username text;
alter table public.perfis drop constraint if exists username_formato;
alter table public.perfis add constraint username_formato
  check (username is null or username ~ '^[a-z0-9_.]{3,20}$');
create unique index if not exists perfis_username_unico on public.perfis (username);

-- Calendário: prazos do e-Disciplinas e provas cadastradas pelo aluno.
alter table public.perfis add column if not exists edisciplinas_link text;
alter table public.perfis add column if not exists edisciplinas_atualizado_em timestamptz;

create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references auth.users (id) on delete cascade,
  origem text not null check (origem in ('edisciplinas', 'aluno')),
  uid text,
  tipo text not null default 'prova' check (tipo in ('prova', 'entrega', 'outro')),
  titulo text not null,
  codigo text,
  disciplina text,
  inicio timestamptz not null,
  dia_inteiro boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (aluno_id, origem, uid)
);
create index if not exists eventos_aluno_inicio on public.eventos (aluno_id, inicio);

alter table public.eventos enable row level security;
drop policy if exists "ver os próprios eventos" on public.eventos;
create policy "ver os próprios eventos" on public.eventos
  for select using (auth.uid() = aluno_id);
drop policy if exists "criar eventos próprios" on public.eventos;
create policy "criar eventos próprios" on public.eventos
  for insert with check (auth.uid() = aluno_id and origem = 'aluno');
drop policy if exists "apagar eventos próprios" on public.eventos;
create policy "apagar eventos próprios" on public.eventos
  for delete using (auth.uid() = aluno_id and origem = 'aluno');

grant all on public.eventos to service_role;
grant select, insert, delete on public.eventos to authenticated;
