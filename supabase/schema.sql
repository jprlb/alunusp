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

-- Notas: itens de avaliação de cada matéria (P1, P2, trabalhos...) com peso e nota.
create table if not exists public.notas_itens (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null,
  semestre text not null default 'atual',
  ordem int not null default 0,
  nome text not null check (char_length(nome) between 1 and 40),
  peso numeric not null default 1 check (peso > 0 and peso <= 100),
  nota numeric check (nota is null or (nota >= 0 and nota <= 10)),
  criado_em timestamptz not null default now()
);
create index if not exists notas_itens_aluno on public.notas_itens (aluno_id, semestre, codigo);

alter table public.notas_itens enable row level security;
drop policy if exists "cuidar das próprias notas" on public.notas_itens;
create policy "cuidar das próprias notas" on public.notas_itens
  for all using (auth.uid() = aluno_id) with check (auth.uid() = aluno_id);
grant all on public.notas_itens to service_role;
grant select, insert, update, delete on public.notas_itens to authenticated;

-- Avaliações de matérias e professores. São anônimas: o autor só fica guardado
-- para cada um editar a própria avaliação e para a moderação. Outros alunos leem
-- as avaliações pelo servidor do alunusp, que nunca mostra quem escreveu.
alter table public.perfis add column if not exists admin boolean not null default false;

create table if not exists public.professores (
  id bigint generated always as identity primary key,
  nome text not null check (char_length(nome) between 3 and 80),
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now()
);
create unique index if not exists professores_nome_unico on public.professores (lower(nome));

create table if not exists public.avaliacoes (
  id bigint generated always as identity primary key,
  autor_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('materia', 'professor')),
  codigo text references public.disciplinas (codigo),
  professor_id bigint references public.professores (id) on delete cascade,
  notas jsonb not null,
  media numeric not null check (media >= 0 and media <= 10),
  comentario text check (comentario is null or char_length(comentario) <= 2000),
  escondida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((tipo = 'materia' and codigo is not null and professor_id is null)
      or (tipo = 'professor' and professor_id is not null))
);
-- Uma avaliação por aluno para cada matéria e para cada professor.
create unique index if not exists avaliacoes_materia_unica
  on public.avaliacoes (autor_id, codigo) where tipo = 'materia';
create unique index if not exists avaliacoes_professor_unica
  on public.avaliacoes (autor_id, professor_id) where tipo = 'professor';

create table if not exists public.denuncias (
  id bigint generated always as identity primary key,
  avaliacao_id bigint not null references public.avaliacoes (id) on delete cascade,
  autor_id uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  unique (avaliacao_id, autor_id)
);

-- Tudo isso é lido e gravado pelo servidor (chave secreta), que confere quem
-- está logado. Sem políticas, ninguém lê direto pela chave pública.
alter table public.professores enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.denuncias enable row level security;
grant all on public.professores, public.avaliacoes, public.denuncias to service_role;
