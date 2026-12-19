-- Synthetic only. This transaction never reads an existing family's events.
begin;
set local statement_timeout='15s';
set local lock_timeout='5s';
create temp table qa_trace_codes(label text primary key,code text) on commit drop;
do $$
declare
  f uuid; c text; label text; role_name text;
begin
  if not (select relrowsecurity from pg_class
    where oid='magic_private.magic_family_trace'::regclass)
    then raise exception 'RLS missing'; end if;
  foreach role_name in array array['anon','authenticated'] loop
    if has_table_privilege(role_name,'magic_private.magic_family_trace','SELECT, INSERT, UPDATE, DELETE, TRUNCATE') then
      raise exception 'direct access granted to %',role_name;
    end if;
    if not has_function_privilege(role_name,'public.magic_family_trace_append(text,jsonb)','EXECUTE')
      or not has_function_privilege(role_name,'public.magic_family_trace_pull(text,bigint,integer)','EXECUTE')
    then raise exception 'missing RPC privilege for %',role_name; end if;
  end loop;
  foreach label in array array['A','B'] loop
    c:='MVQA_'||replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
    insert into public.magic_families(name) values('Synthetic trace rollback '||label) returning id into f;
    insert into magic_private.magic_family_pairing_keys(family_id,code_hash)
      values(f,extensions.digest(c,'sha256'));
    insert into qa_trace_codes values(label,c);
  end loop;
end;
$$;
grant select on qa_trace_codes to anon, authenticated;

set local role anon;
do $$
declare
  a text; b text; got jsonb; bad jsonb; probe jsonb;
  one jsonb:='{"v":1,"id":"trace-1","source":"early","who":"tae","subject":"math","itemId":"ma-count-1:1","event":"answer","at":1700000000001,"correct":true,"assisted":false,"practice":false,"independent":true,"c":0.25}';
  two jsonb:='{"v":1,"id":"trace-2","source":"early","who":"se","subject":"life","itemId":"lf-care-0:2","event":"hint","at":1700000000002,"correct":null,"assisted":true,"practice":false,"independent":false,"c":0}';
  three jsonb:='{"id":"trace-3","source":"school","who":"se","subject":"korean","itemId":"game:question","event":"retry","at":1700000000000,"correct":true,"assisted":true,"independent":false}';
begin
  select code into strict a from qa_trace_codes where label='A';
  select code into strict b from qa_trace_codes where label='B';
  got:=public.magic_family_trace_pull(a,0,100);
  if got is distinct from '{"rows":[],"cursor":0,"more":false}'::jsonb then raise exception 'bad initial page'; end if;

  for i in 1..2 loop
    got:=public.magic_family_trace_append(a,jsonb_build_array(one,two,three));
    if got->'eventIds' is distinct from '["trace-1","trace-2","trace-3"]'::jsonb then
      raise exception 'wrong acknowledgements'; end if;
  end loop;
  got:=public.magic_family_trace_pull(a,0,2);
  if got is distinct from jsonb_build_object('rows',jsonb_build_array(one,two),'cursor',2,'more',true)
    then raise exception 'first page invalid'; end if;
  got:=public.magic_family_trace_pull(a,2,2);
  if got is distinct from jsonb_build_object('rows',jsonb_build_array(three),'cursor',3,'more',false)
    then raise exception 'second page invalid'; end if;
  got:=public.magic_family_trace_pull(b,0,100);
  if got is distinct from '{"rows":[],"cursor":0,"more":false}'::jsonb then raise exception 'cross-family visibility'; end if;
  perform public.magic_family_trace_append(b,jsonb_build_array(one||'{"correct":false}'::jsonb));

  begin
    perform public.magic_family_trace_pull('invalid',0,1);
    raise exception 'invalid code accepted';
  exception when raise_exception then
    if sqlerrm <> 'invalid family pairing code' then raise; end if;
  end;
  begin
    perform public.magic_family_trace_append('invalid',jsonb_build_array(one));
    raise exception 'invalid writer accepted';
  exception when raise_exception then
    if sqlerrm <> 'invalid family pairing code' then raise; end if;
  end;
  begin
    perform public.magic_family_trace_pull(a,0,101);
    raise exception 'invalid page size accepted';
  exception when raise_exception then
    if sqlerrm <> 'invalid trace page' then raise; end if;
  end;
  begin
    perform public.magic_family_trace_append(a,jsonb_build_array(one||'{"id":"will-rollback"}'::jsonb,one||'{"correct":false}'::jsonb));
    raise exception 'mutable id accepted';
  exception when raise_exception then
    if sqlerrm <> 'trace id conflict' then raise; end if;
  end;
  for bad in select value from jsonb_array_elements(
    '[{"who":"unknown"},{"subject":"other"},{"source":"outside"},{"event":"open"},{"rawResponse":[1]},{"summaryOnly":true},{"correct":null},{"v":2}]'::jsonb
  ) loop
    probe:=one||'{"id":"invalid-1"}'::jsonb||bad;
    begin
      perform public.magic_family_trace_append(a,jsonb_build_array(probe));
      raise exception 'invalid trace accepted';
    exception when raise_exception then
      if sqlerrm not in ('invalid trace row','invalid trace outcome','incomplete trace row') then raise; end if;
    end;
  end loop;
  got:=public.magic_family_trace_pull(a,3,100);
  if got is distinct from '{"rows":[],"cursor":3,"more":false}'::jsonb then raise exception 'partial batch or duplicate'; end if;
end;
$$;
set local role authenticated;
do $$
declare
  a text; got jsonb;
begin
  select code into strict a from qa_trace_codes where label='A';
  got:=public.magic_family_trace_pull(a,0,100);
  if jsonb_array_length(got->'rows') is distinct from 3 or got#>>'{rows,0,correct}' is distinct from 'true'
    then raise exception 'paired pull failed'; end if;
end;
$$;
reset role;
select 'PASS family trace RLS, role access, pairing, idempotency, cursor, conflict, validation' as result;
rollback;
