-- 샤룽클 어워즈 투표 DB
-- Supabase 대시보드 > SQL Editor에 통째로 붙여넣고 Run 한 번이면 끝.
-- 여러 번 실행해도 기존 데이터는 지워지지 않는다.
--
-- 익명 원칙
--   * votes 표에는 작성자도, 제출 시각도, 어느 표끼리 같은 사람 것인지도 저장하지 않는다.
--   * 새 표가 들어올 때마다 전체 순서를 다시 섞어서, 저장 순서로도 추측할 수 없게 한다.
--   * 누가 "제출했는지"만 member_state.submitted 에 예/아니오로 남는다.

create table if not exists public.member_state (
  id              text primary key,
  birth_hash      text,
  session_version integer     not null default 1,
  failed_attempts integer     not null default 0,
  locked_until    timestamptz,
  submitted       boolean     not null default false
);

create table if not exists public.votes (
  id       uuid   primary key default gen_random_uuid(),
  award_id text   not null,
  picks    text[] not null check (cardinality(picks) between 1 and 2),
  reason   text   not null check (char_length(reason) between 1 and 1000)
);

create table if not exists public.vote_settings (
  id             boolean primary key default true check (id),
  status         text    not null default 'ready' check (status in ('ready', 'open', 'closed')),
  allow_self     boolean not null default true
);
insert into public.vote_settings (id) values (true) on conflict do nothing;

-- 브라우저에서는 표에 직접 접근할 수 없다. 서버(secret key)만 접근한다.
alter table public.member_state  enable row level security;
alter table public.votes         enable row level security;
alter table public.vote_settings enable row level security;
revoke all on public.member_state, public.votes, public.vote_settings from public, anon, authenticated;
grant  all on public.member_state, public.votes, public.vote_settings to service_role;

-- 로그인 시도 1회를 먼저 기록하고 저장된 해시를 돌려준다.
-- 시도를 먼저 세기 때문에 동시에 여러 번 찍어봐도 횟수 제한을 피할 수 없다.
create or replace function public.vote_login_begin(p_id text, p_max integer, p_lock_minutes integer)
returns jsonb language plpgsql set search_path = '' as $$
declare s public.member_state;
begin
  insert into public.member_state (id) values (p_id) on conflict do nothing;
  select * into s from public.member_state where id = p_id for update;

  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('locked', true,
      'seconds', ceil(extract(epoch from s.locked_until - now()))::int);
  end if;
  if s.locked_until is not null then
    s.failed_attempts := 0;
  end if;

  s.failed_attempts := s.failed_attempts + 1;
  update public.member_state
     set failed_attempts = s.failed_attempts,
         locked_until = case when s.failed_attempts >= p_max
                             then now() + make_interval(mins => p_lock_minutes) end
   where id = p_id;

  return jsonb_build_object('locked', false, 'hash', s.birth_hash,
    'version', s.session_version, 'left', greatest(p_max - s.failed_attempts, 0));
end $$;

create or replace function public.vote_login_ok(p_id text)
returns void language sql set search_path = '' as $$
  update public.member_state set failed_attempts = 0, locked_until = null where id = p_id;
$$;

-- 첫 입장: 아직 등록 전일 때만 생년월일을 저장한다. 이미 등록돼 있으면 false.
create or replace function public.vote_register(p_id text, p_hash text)
returns boolean language plpgsql set search_path = '' as $$
begin
  update public.member_state
     set birth_hash = p_hash, failed_attempts = 0, locked_until = null
   where id = p_id and birth_hash is null;
  return found;
end $$;

create or replace function public.vote_overview()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'status', s.status, 'allowSelf', s.allow_self,
    'members', coalesce((
      select jsonb_object_agg(m.id, jsonb_build_object(
        'registered', m.birth_hash is not null,
        'submitted', m.submitted, 'version', m.session_version))
      from public.member_state m), '{}'::jsonb))
  from public.vote_settings s;
$$;

-- 투표지 제출. 제출 표시와 표 저장이 한 번에 처리돼서 중간에 끊겨도 반쪽만 저장되지 않는다.
create or replace function public.vote_submit(p_id text, p_version integer, p_votes jsonb, p_allow_self boolean)
returns text language plpgsql set search_path = '' as $$
declare cfg public.vote_settings;
begin
  select * into cfg from public.vote_settings for update;
  if cfg.status <> 'open' then return 'not_open'; end if;
  if cfg.allow_self <> p_allow_self then return 'rule_changed'; end if;

  update public.member_state set submitted = true
   where id = p_id and session_version = p_version and birth_hash is not null and not submitted;
  if not found then return 'already'; end if;

  with old as (
    delete from public.votes where true returning id, award_id, picks, reason
  ), fresh as (
    select gen_random_uuid() as id, v->>'award' as award_id,
           array(select jsonb_array_elements_text(v->'picks') order by 1) as picks,
           v->>'reason' as reason
    from jsonb_array_elements(p_votes) v
  )
  insert into public.votes (id, award_id, picks, reason)
  select id, award_id, picks, reason
  from (select * from old union all select * from fresh) x
  order by random();
  return 'ok';
end $$;

-- 여기부터는 방장 기능. 방장은 언제든 열고 닫고, 결과를 보고, 표를 지울 수 있다.
create or replace function public.vote_set_status(p_status text)
returns text language plpgsql set search_path = '' as $$
begin
  update public.vote_settings set status = p_status where id;
  return 'ok';
end $$;

create or replace function public.vote_set_allow_self(p_allow boolean)
returns text language plpgsql set search_path = '' as $$
begin
  update public.vote_settings set allow_self = p_allow where id;
  return 'ok';
end $$;

create or replace function public.vote_reset_birth(p_id text)
returns void language sql set search_path = '' as $$
  update public.member_state
     set birth_hash = null, session_version = session_version + 1,
         failed_attempts = 0, locked_until = null
   where id = p_id;
$$;

-- 제출한 사람이 한 번 더 투표할 수 있게 한다. 전에 낸 표는 누구 것인지 몰라서 그대로 남는다.
create or replace function public.vote_allow_again(p_id text)
returns void language sql set search_path = '' as $$
  update public.member_state set submitted = false where id = p_id;
$$;

create or replace function public.vote_delete(p_vote uuid)
returns void language sql set search_path = '' as $$
  delete from public.votes where id = p_vote;
$$;

drop function if exists public.vote_results(integer);
create or replace function public.vote_results()
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', v.id, 'award', v.award_id, 'picks', v.picks, 'reason', v.reason) order by v.id), '[]'::jsonb)
  from public.votes v;
$$;

create or replace function public.vote_reset_all()
returns void language plpgsql set search_path = '' as $$
begin
  perform 1 from public.vote_settings for update;
  delete from public.votes where true;
  update public.member_state
     set birth_hash = null, submitted = false, session_version = session_version + 1,
         failed_attempts = 0, locked_until = null
   where true;
  update public.vote_settings set status = 'ready' where true;
end $$;

-- 예전 버전에서 쓰던 칸 정리
alter table public.vote_settings drop column if exists results_opened;

-- 함수도 서버만 실행할 수 있게 잠근다.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.proname like 'vote\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
