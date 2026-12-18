-- Breu dos Casos — métricas. Rodar UMA vez no Supabase: SQL Editor → colar tudo → Run.
-- Pode rodar de novo sem estragar nada (usa "if not exists").

-- Vídeos do canal (um por número: 001, 002...) com as "variáveis de produção"
create table if not exists videos (
  num            text primary key,
  titulo         text not null,
  formato        text default 'fabula',          -- fabula | caso_real
  tema           text,
  duracao_s      numeric,                         -- versão longa (TikTok/YouTube)
  velocidade_ig  numeric default 1.25,            -- Instagram recebe a versão acelerada
  duracao_ig_s   numeric,                         -- duração real no Instagram (se souber)
  nota_gancho    int,                             -- 0–100 (checar_gancho.py)
  flash_forward  boolean,
  texto_gancho   boolean,
  pergunta_sim_nao boolean,
  gancho         text,                            -- 1ª linha da legenda (para casar posts)
  estrutura      text,                            -- simples | loop (perguntas em cascata)
  cenas          int,                             -- nº de cenas/takes do roteiro
  seg_por_cena   numeric,                         -- ritmo: segundos por cena
  publicado_em   timestamptz,
  falas          jsonb,                           -- [{ini, fim, texto}] do roteiro.json (segundos)
  atualizado_em  timestamptz default now()
);

-- (se a tabela já existia antes desta versão)
alter table videos add column if not exists estrutura text;
alter table videos add column if not exists cenas int;
alter table videos add column if not exists seg_por_cena numeric;

-- Cada vídeo publicado em cada rede (o coletor descobre sozinho)
create table if not exists posts (
  rede          text not null,                    -- youtube | instagram | tiktok
  post_id       text not null,
  video_num     text references videos(num) on update cascade on delete set null,
  titulo        text,
  url           text,
  publicado_em  timestamptz,
  duracao_s     numeric,
  primary key (rede, post_id)
);

-- Histórico: uma linha por (post, momento da leitura). Só grava quando algum número muda.
create table if not exists leituras (
  id                 bigint generated always as identity primary key,
  rede               text not null,
  post_id            text not null,
  lido_em            timestamptz not null default now(),
  views              bigint,
  likes              bigint,
  comentarios        bigint,
  compartilhamentos  bigint,
  salvos             bigint,
  alcance            bigint,
  tempo_medio_s      numeric,
  pct_assistido      numeric,                     -- 0–100
  inscritos_ganhos   int,
  fonte              text default 'api',          -- api | manual
  foreign key (rede, post_id) references posts(rede, post_id) on delete cascade
);
create index if not exists leituras_post_tempo on leituras (rede, post_id, lido_em desc);

-- Curva de retenção do YouTube (fica só a leitura mais recente de cada ponto)
create table if not exists retencao_youtube (
  post_id               text not null,
  posicao_pct           numeric not null,          -- 0–1
  audience_watch_ratio  numeric,
  relativa              numeric,
  lido_em               timestamptz default now(),
  primary key (post_id, posicao_pct)
);

-- Seguidores por rede ao longo do tempo
create table if not exists contas (
  id         bigint generated always as identity primary key,
  rede       text not null,
  seguidores bigint,
  lido_em    timestamptz not null default now(),
  fonte      text default 'api'
);
create index if not exists contas_rede_tempo on contas (rede, lido_em desc);

-- Registro de cada execução do robô (o site mostra a última)
create table if not exists coletas (
  id           bigint generated always as identity primary key,
  iniciada_em  timestamptz not null default now(),
  terminada_em timestamptz,
  status       jsonb                              -- {"youtube":"ok","instagram":"sem token",...}
);

-- Controle interno do robô (quando rodou cada parte)
create table if not exists estado (
  chave text primary key,
  valor jsonb,
  atualizado_em timestamptz default now()
);

-- Tokens e chaves dos apps. SÓ o robô (service_role) lê. Nenhuma política = ninguém mais acessa.
create table if not exists tokens (
  rede           text primary key,
  access_token   text,
  refresh_token  text,
  expira_em      timestamptz,
  extra          jsonb,                           -- client_id/secret, user id etc.
  atualizado_em  timestamptz default now()
);

-- Última leitura de cada post (respeita o RLS de quem consulta)
create or replace view ultima_leitura with (security_invoker = true) as
  select distinct on (rede, post_id) * from leituras order by rede, post_id, lido_em desc;

-- ===== Permissões da API (o projeto foi criado SEM "dar acesso automático a tabelas novas") =====
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role, authenticated;
grant select on videos, posts, leituras, retencao_youtube, contas, coletas, ultima_leitura to authenticated;
grant insert on leituras, contas to authenticated;
grant insert, update, delete on videos, posts to authenticated;
-- tokens e estado: só o robô. anon (sem login): nada.

-- ===== Segurança (RLS) =====
-- O site só funciona com login. Em Authentication → Sign In / Providers, DESLIGAR "Allow new users to sign up"
-- e convidar só o e-mail da dona (Authentication → Users → Invite). Assim "authenticated" = só ela.
alter table videos            enable row level security;
alter table posts             enable row level security;
alter table leituras          enable row level security;
alter table retencao_youtube  enable row level security;
alter table contas            enable row level security;
alter table coletas           enable row level security;
alter table estado            enable row level security;
alter table tokens            enable row level security;

do $$
declare t text;
begin
  foreach t in array array['videos','posts','leituras','retencao_youtube','contas','coletas'] loop
    execute format('drop policy if exists "ler logado" on %I', t);
    execute format('create policy "ler logado" on %I for select to authenticated using (true)', t);
  end loop;
end $$;

-- O que o site pode escrever: números à mão (TikTok enquanto a API não sai), cadastro dos vídeos e ligação post→vídeo
drop policy if exists "manual leituras" on leituras;
create policy "manual leituras" on leituras for insert to authenticated with check (fonte = 'manual');
drop policy if exists "manual contas" on contas;
create policy "manual contas" on contas for insert to authenticated with check (fonte = 'manual');
drop policy if exists "editar videos" on videos;
create policy "editar videos" on videos for all to authenticated using (true) with check (true);
drop policy if exists "editar posts" on posts;
create policy "editar posts" on posts for all to authenticated using (true) with check (true);

-- ===== Tempo real: o site recebe as leituras novas sem recarregar =====
do $$
declare t text;
begin
  foreach t in array array['leituras','coletas','contas','posts'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename=t) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;
