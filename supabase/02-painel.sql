-- Parte 2: tudo do painel antigo (agenda, aprovação, ideias, aprendizados, metas). Rodar uma vez no SQL Editor.

-- Agenda e aprovação nos vídeos
alter table videos add column if not exists caso text;                     -- nome curto que aparece na agenda
alter table videos add column if not exists status text default 'planejado'; -- planejado|roteiro|aguardando|ajuste|aprovado|agendado|publicado
alter table videos add column if not exists data date;                     -- dia de postar
alter table videos add column if not exists hora text default '12:00';
alter table videos add column if not exists nota text;                     -- observação / ajuste pedido
alter table videos add column if not exists links jsonb default '{}'::jsonb;
alter table videos add column if not exists aprovado_em timestamptz;
alter table videos add column if not exists ajuste_em timestamptz;

create table if not exists ideias (
  id          text primary key default ('i' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS')),
  caso        text not null,
  porque      text,
  prioridade  int default 0,
  status      text default 'fila',        -- fila | escolhida | usada
  criada      date default current_date
);

create table if not exists aprendizados (
  id     text primary key default ('a' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS')),
  texto  text not null,
  data   date default current_date,
  fonte  text
);

-- Números das contas que as APIs não dão (views em 30/90 dias) e outras configurações
create table if not exists config (
  chave          text primary key,
  valor          jsonb,
  atualizado_em  timestamptz default now()
);

alter table ideias       enable row level security;
alter table aprendizados enable row level security;
alter table config       enable row level security;

grant all on ideias, aprendizados, config to service_role;
grant select, insert, update, delete on ideias, aprendizados, config to authenticated;

do $$
declare t text;
begin
  foreach t in array array['ideias','aprendizados','config'] loop
    execute format('drop policy if exists "dona edita" on %I', t);
    execute format('create policy "dona edita" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
  foreach t in array array['videos','ideias','aprendizados','config'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename=t) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;
