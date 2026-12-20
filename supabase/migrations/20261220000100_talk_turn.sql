-- One rolling counter row per family plus a shared daily budget. No pairing
-- code, learner, lesson, answer, recording or model output is stored here.
create table if not exists magic_private.magic_talk_usage (
  bucket text primary key,
  used_day date,
  day_count integer not null default 0,
  used_minute timestamp,
  minute_count integer not null default 0
);
alter table magic_private.magic_talk_usage enable row level security;
revoke all on table magic_private.magic_talk_usage from public, anon, authenticated, service_role;

create or replace function magic_private.magic_claim_talk_turn(p_code text)
returns boolean language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  family uuid;
  t timestamp;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9_-]{20,128}$' then return false; end if;
  family := magic_private.family_for_pairing_code(p_code);
  if family is null then return false; end if;

  insert into magic_private.magic_talk_usage(bucket) values ('all'), (family::text)
  on conflict do nothing;
  -- Serialize across all families. The lock lasts only for this RPC, never
  -- across a model request. Count attempts even if the upstream service fails.
  perform 1 from magic_private.magic_talk_usage where bucket='all' for update;
  t := date_trunc('minute', timezone('UTC',clock_timestamp()));
  if exists (
    select 1 from magic_private.magic_talk_usage
    where bucket in ('all',family::text) and (
      (used_day=t::date and day_count >= case when bucket='all' then 240 else 120 end)
      or (bucket=family::text and used_minute=t and minute_count>=12)
    )
  ) then return false; end if;

  update magic_private.magic_talk_usage set
    used_day=t::date, day_count=case when used_day=t::date then day_count+1 else 1 end,
    used_minute=t, minute_count=case when used_minute=t then minute_count+1 else 1 end
  where bucket in ('all',family::text);
  return true;
end;
$$;
revoke all on function magic_private.magic_claim_talk_turn(text) from public, anon, authenticated;
grant execute on function magic_private.magic_claim_talk_turn(text) to service_role;

-- Resolve the private function when defining this wrapper, without granting
-- new schema-wide access to callers.
create or replace function public.magic_claim_talk_turn(p_code text)
returns boolean language sql security invoker
set search_path = pg_catalog, pg_temp
begin atomic
  select magic_private.magic_claim_talk_turn(p_code);
end;
revoke all on function public.magic_claim_talk_turn(text) from public, anon, authenticated;
grant execute on function public.magic_claim_talk_turn(text) to service_role;
