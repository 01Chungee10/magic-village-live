-- Immutable learning outcomes, scoped by the existing private pairing verifier.
-- Keep raw trace history out of the bounded family state document.
create table if not exists magic_private.magic_family_trace (
  family_id uuid not null references public.magic_families(id) on delete cascade,
  seq bigint not null check (seq between 1 and 9007199254740991),
  event_id text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  received_at timestamptz not null default now(),
  primary key (family_id, seq),
  unique (family_id, event_id)
);

alter table magic_private.magic_family_trace enable row level security;
revoke all on table magic_private.magic_family_trace from public, anon, authenticated;

create or replace function magic_private.magic_family_trace_append(p_code text, p_rows jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  f uuid;
  r jsonb;
  prior jsonb;
  n bigint;
  ids jsonb := '[]'::jsonb;
begin
  f := magic_private.family_for_pairing_code(p_code);
  if f is null then raise exception 'invalid family pairing code'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'trace array required';
  end if;
  if jsonb_array_length(p_rows) > 100 or octet_length(p_rows::text) > 524288 then
    raise exception 'trace batch too large';
  end if;

  -- Allocate numbers only after locking the family. A second transaction
  -- cannot publish a higher cursor while a lower insertion is uncommitted.
  perform 1 from public.magic_families where id=f for update;
  if not found then raise exception 'invalid family pairing code'; end if;
  select coalesce(max(seq),0) into n from magic_private.magic_family_trace where family_id=f;

  for r in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(r) is distinct from 'object' or octet_length(r::text)>32768
      or jsonb_typeof(r->'id') is distinct from 'string'
      or r->>'id' !~ '^[A-Za-z0-9:_-]{1,240}$'
      or r->>'id' in ('prototype','constructor','__proto__')
      or jsonb_typeof(r->'itemId') is distinct from 'string'
      or r->>'itemId' !~ '^[A-Za-z0-9:_-]{1,240}$'
      or r->>'itemId' in ('prototype','constructor','__proto__')
      or coalesce(r->>'who','') not in ('tae','se')
      or coalesce(r->>'source','') not in ('early','garden','festival','post','practice','season','school')
      or coalesce(r->>'subject','') not in ('math','korean','english','hanja','life','science')
      or coalesce(r->>'event','') not in ('answer','retry','hint')
      or jsonb_typeof(r->'at') is distinct from 'number'
      or r->>'at' !~ '^[0-9]{1,14}$'
      or not (r ? 'correct') or r ? 'rawResponse'
      or (r ? 'summaryOnly' and r->'summaryOnly' is distinct from 'false'::jsonb)
    then raise exception 'invalid trace row'; end if;

    if (r->>'event' = 'hint' and r->'correct' is distinct from 'null'::jsonb)
      or (r->>'event' <> 'hint' and jsonb_typeof(r->'correct') is distinct from 'boolean'
        and not (r->'correct'='null'::jsonb and r->>'source' in ('post','festival','season')
          and coalesce(r->'practice','false'::jsonb)='true'::jsonb))
    then raise exception 'invalid trace outcome'; end if;

    -- School event projections are read-only copies and can omit v and practice.
    if r->>'source'<>'school' and (
      r->'v' is distinct from '1'::jsonb
      or jsonb_typeof(r->'assisted') is distinct from 'boolean'
      or jsonb_typeof(r->'independent') is distinct from 'boolean'
      or jsonb_typeof(r->'practice') is distinct from 'boolean'
      or jsonb_typeof(r->'c') is distinct from 'number'
    ) then raise exception 'incomplete trace row'; end if;

    select payload into prior from magic_private.magic_family_trace
      where family_id=f and event_id=r->>'id';
    if found then
      if prior is distinct from r then raise exception 'trace id conflict'; end if;
    else
      n := n + 1;
      insert into magic_private.magic_family_trace(family_id,seq,event_id,payload)
        values(f,n,r->>'id',r);
    end if;
    ids := ids || jsonb_build_array(r->>'id');
  end loop;
  return jsonb_build_object('eventIds',ids);
end;
$$;

create or replace function magic_private.magic_family_trace_pull(
  p_code text, p_after bigint, p_limit integer
)
returns jsonb language plpgsql stable security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  f uuid;
  result jsonb;
begin
  f := magic_private.family_for_pairing_code(p_code);
  if f is null then raise exception 'invalid family pairing code'; end if;
  if p_after is null or p_after not between 0 and 9007199254740991
    or p_limit is null or p_limit not between 1 and 100
  then raise exception 'invalid trace page'; end if;
  with page as (
    select seq,payload,row_number() over(order by seq) as rn
    from magic_private.magic_family_trace
    where family_id=f and seq>p_after
    order by seq limit p_limit+1
  )
  select jsonb_build_object(
    'rows',coalesce(jsonb_agg(payload order by seq) filter(where rn<=p_limit),'[]'::jsonb),
    'cursor',coalesce(max(seq) filter(where rn<=p_limit),p_after),
    'more',count(*)>p_limit
  ) into result from page;
  return result;
end;
$$;

revoke all on function magic_private.magic_family_trace_append(text,jsonb) from public;
revoke all on function magic_private.magic_family_trace_pull(text,bigint,integer) from public;
grant usage on schema magic_private to anon,authenticated;
grant execute on function magic_private.magic_family_trace_append(text,jsonb) to anon,authenticated;
grant execute on function magic_private.magic_family_trace_pull(text,bigint,integer) to anon,authenticated;

create or replace function public.magic_family_trace_append(p_code text,p_rows jsonb)
returns jsonb language sql security invoker
set search_path = pg_catalog, pg_temp
as $$ select magic_private.magic_family_trace_append(p_code,p_rows) $$;

create or replace function public.magic_family_trace_pull(p_code text,p_after bigint,p_limit integer)
returns jsonb language sql stable security invoker
set search_path = pg_catalog, pg_temp
as $$ select magic_private.magic_family_trace_pull(p_code,p_after,p_limit) $$;

revoke all on function public.magic_family_trace_append(text,jsonb) from public;
revoke all on function public.magic_family_trace_pull(text,bigint,integer) from public;
grant execute on function public.magic_family_trace_append(text,jsonb) to anon,authenticated;
grant execute on function public.magic_family_trace_pull(text,bigint,integer) to anon,authenticated;

notify pgrst, 'reload schema';
