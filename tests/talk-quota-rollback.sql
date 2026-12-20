-- Use a temporary synthetic family. No existing pairing data is selected.
begin;
set local lock_timeout='4s';
set local statement_timeout='12s';
create temp table talk_probe(code text) on commit drop;
do $$
declare f uuid; token text := 'QA_'||replace(gen_random_uuid()::text,'-',''); role_name text;
begin
 if not (select relrowsecurity from pg_class where oid='magic_private.magic_talk_usage'::regclass)
 then raise exception 'Missing RLS'; end if;
 foreach role_name in array array['anon','authenticated'] loop
  if has_table_privilege(role_name,'magic_private.magic_talk_usage','SELECT,UPDATE,INSERT,DELETE,TRUNCATE')
    or has_function_privilege(role_name,'public.magic_claim_talk_turn(text)','EXECUTE')
    or has_function_privilege(role_name,'magic_private.magic_claim_talk_turn(text)','EXECUTE')
  then raise exception 'Overbroad privileges'; end if;
 end loop;
 insert into public.magic_families(name) values('Rollback English lesson QA') returning id into f;
 insert into magic_private.magic_family_pairing_keys(family_id,code_hash)
  values(f,extensions.digest(token,'sha256'));
 insert into talk_probe values(token);
end;
$$;
grant select on talk_probe to service_role;
set local role service_role;
do $$
declare c text;
begin
 select code into strict c from talk_probe;
 if public.magic_claim_talk_turn(c||'x') is distinct from false then raise exception 'Bad credential accepted'; end if;
 if public.magic_claim_talk_turn(c) is distinct from true then raise exception 'Valid credential rejected'; end if;
end;
$$;
reset role;
do $$
declare c text; f text;
begin
 select code into strict c from talk_probe;
 f:=magic_private.family_for_pairing_code(c)::text;
 update magic_private.magic_talk_usage set minute_count=12,used_minute=date_trunc('minute',timezone('UTC',clock_timestamp())) where bucket=f;
 if public.magic_claim_talk_turn(c) then raise exception 'Minute cap missing'; end if;
 update magic_private.magic_talk_usage set minute_count=0,day_count=120 where bucket=f;
 if public.magic_claim_talk_turn(c) then raise exception 'Day cap missing'; end if;
 update magic_private.magic_talk_usage set day_count=0 where bucket=f;
 update magic_private.magic_talk_usage set day_count=240 where bucket='all';
 if public.magic_claim_talk_turn(c) then raise exception 'Project cap missing'; end if;
end;
$$;
rollback;
