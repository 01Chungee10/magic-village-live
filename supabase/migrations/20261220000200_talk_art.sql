-- Retain only random draw IDs and a rolling UTC count. Each signed scene
-- may be painted once. A replay on another device cannot spend the budget twice.
create table if not exists magic_private.magic_chat_art (
  draw_id uuid primary key,
  family_id uuid not null references public.magic_families(id) on delete cascade,
  drawn timestamptz not null default clock_timestamp()
);
alter table magic_private.magic_chat_art enable row level security;
revoke all on table magic_private.magic_chat_art from public, anon, authenticated, service_role;

create or replace function magic_private.magic_claim_talk_art(p_code text,p_draw uuid)
returns boolean language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  family uuid;
  today timestamptz;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9_-]{20,128}$' or p_draw is null then return false; end if;
  family := magic_private.family_for_pairing_code(p_code);
  if family is null then return false; end if;
  perform pg_advisory_xact_lock(762021864);
  today := date_trunc('day',clock_timestamp(),'UTC');
  -- Keep yesterday's IDs as well, since a 30-minute ticket can span midnight.
  delete from magic_private.magic_chat_art where drawn < today - interval '1 day';
  if (select count(*) from magic_private.magic_chat_art where drawn >= today) >= 24
     or (select count(*) from magic_private.magic_chat_art where drawn >= today and family_id=family) >= 12
    then return false; end if;
  insert into magic_private.magic_chat_art(draw_id,family_id) values (p_draw,family)
    on conflict do nothing;
  return found;
end;
$$;
revoke all on function magic_private.magic_claim_talk_art(text,uuid) from public, anon, authenticated;
grant execute on function magic_private.magic_claim_talk_art(text,uuid) to service_role;

create or replace function public.magic_claim_talk_art(p_code text,p_draw uuid)
returns boolean language sql security invoker
set search_path = pg_catalog, pg_temp
begin atomic
  select magic_private.magic_claim_talk_art(p_code,p_draw);
end;
revoke all on function public.magic_claim_talk_art(text,uuid) from public, anon, authenticated;
grant execute on function public.magic_claim_talk_art(text,uuid) to service_role;
