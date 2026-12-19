-- ============================================
-- 코테 아카이브 — AI 사용량 제한
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣고 Run!
-- 여러 번 실행해도 안전해요. 한도를 바꿀 때도 숫자만 고쳐 다시 실행하면 돼요.
-- ============================================

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  used_at timestamptz not null default now()
);
create index if not exists ai_usage_time_idx on public.ai_usage (used_at);

-- 정책을 만들지 않아서 아래 함수로만 접근할 수 있어요 (기록 조작 방지)
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create or replace function public.consume_ai_quota()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- ▼ 한도 설정
  max_user_minute   constant int := 5;
  max_user_day      constant int := 30;
  max_global_minute constant int := 10;
  max_global_day    constant int := 200;
  uid uuid := auth.uid();
  um int; ud int; gm int; gd int;
begin
  if uid is null then
    raise exception 'login required' using errcode = '42501';
  end if;

  -- 동시에 여러 요청이 와도 한도를 넘지 않도록 한 번에 하나씩 처리
  perform pg_advisory_xact_lock(hashtext('consume_ai_quota'));

  delete from public.ai_usage where used_at < now() - interval '1 day';

  select
    count(*) filter (where user_id = uid and used_at > now() - interval '1 minute'),
    count(*) filter (where user_id = uid),
    count(*) filter (where used_at > now() - interval '1 minute'),
    count(*)
  into um, ud, gm, gd
  from public.ai_usage;

  if ud >= max_user_day then return 'user_day'; end if;
  if um >= max_user_minute then return 'user_minute'; end if;
  if gd >= max_global_day then return 'global_day'; end if;
  if gm >= max_global_minute then return 'global_minute'; end if;

  insert into public.ai_usage (user_id) values (uid);
  return 'ok';
end;
$$;

revoke all on function public.consume_ai_quota() from public, anon;
grant execute on function public.consume_ai_quota() to authenticated;

-- API가 새 함수를 바로 인식하도록
notify pgrst, 'reload schema';
