-- Guest test checkout. Keep customer details behind the existing order RLS policies.
alter table public.blendday_orders alter column buyer drop not null;

create schema if not exists blendday_guest_private;
revoke all on schema blendday_guest_private from public;
grant usage on schema blendday_guest_private to anon, authenticated;

create index if not exists blendday_guest_orders_recent_idx
on public.blendday_orders (created_at desc) where buyer is null;

create or replace function blendday_guest_private.checkout(
  request_id uuid, bag jsonb, address jsonb, code text, expected bigint
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  p public.blendday_products%rowtype;
  prior public.blendday_orders%rowtype;
  l record;
  q int;
  amount bigint := 0;
  ship int;
  d int;
  snapshot jsonb := '[]';
  guest_delivery jsonb;
begin
  if request_id is null or jsonb_typeof(address) is distinct from 'object'
    or length(address::text)>1500 or coalesce(address->>'phone','') !~ '^[6-9][0-9]{9}$'
    or coalesce(address->>'pin','') !~ '^[1-9][0-9]{5}$'
    or length(btrim(coalesce(address->>'name',''))) not between 2 and 100
    or length(btrim(coalesce(address->>'street',''))) not between 5 and 300
    or length(btrim(coalesce(address->>'city',''))) not between 2 and 120
  then raise exception 'Check your delivery details'; end if;
  if jsonb_typeof(bag) is distinct from 'object' or bag = '{}'::jsonb
    or length(bag::text)>1000 or code is null or code not in ('','WELCOME10')
  then raise exception 'Invalid bag or discount code'; end if;
  guest_delivery := jsonb_build_object('name',btrim(address->>'name'),'phone',address->>'phone',
    'street',btrim(address->>'street'),'city',btrim(address->>'city'),'pin',address->>'pin');
  -- Serialize guest test orders so retry and rate limits hold under concurrency.
  if not pg_try_advisory_xact_lock(41700923,1) then
    raise exception 'Checkout is busy. Please retry in a moment.';
  end if;
  select * into prior from public.blendday_orders where id=request_id;
  if found then
    if prior.buyer is null and prior.delivery=guest_delivery and prior.total=expected
      and (select jsonb_object_agg(e->>'id',e->'qty') from jsonb_array_elements(prior.products) as e)=bag
      then return request_id;
    end if;
    raise exception 'Could not reuse this order reference.';
  end if;
  if (select count(*) from public.blendday_orders o where o.buyer is null
    and o.created_at>now()-interval '1 hour'
    and o.delivery->>'phone'=guest_delivery->>'phone')>=3
    or (select count(*) from public.blendday_orders o where o.buyer is null
    and o.created_at>now()-interval '1 hour')>=30
  then raise exception 'Guest test order limit reached. Please try again later.'; end if;
  for l in select * from jsonb_each(bag) order by key loop
    if l.key !~ '^[1-9][0-9]{0,8}$' or jsonb_typeof(l.value)<>'number'
      or l.value::text !~ '^([1-9]|1[0-9]|20)$'
    then raise exception 'Invalid item or quantity'; end if;
    q := l.value::text::int;
    select * into p from public.blendday_products where id=l.key::int and active;
    if not found or p.stock<q then raise exception 'Item unavailable. Refresh your bag.'; end if;
    amount:=amount+p.price::bigint*q;
    snapshot:=snapshot||jsonb_build_object('id',p.id,'name',p.name,'price',p.price,'qty',q);
  end loop;
  if amount<=0 then raise exception 'Invalid bag'; end if;
  ship:=case when amount>2000 then 0 else 99 end;
  d:=case when code='WELCOME10' then amount/10 else 0 end;
  if expected is distinct from amount+ship-d then raise exception 'Prices changed. Refresh your bag.'; end if;
  -- Public test checkout does not reserve stock, collect payment or dispatch anything.
  insert into public.blendday_orders(id,buyer,delivery,products,total,discount,shipping)
  values(request_id,null,guest_delivery,snapshot,expected,d,ship);
  return request_id;
end
$$;

create or replace function public.blendday_guest_checkout(
  request_id uuid, bag jsonb, address jsonb, code text, expected bigint
) returns uuid
language sql security invoker set search_path = ''
as $$select blendday_guest_private.checkout(request_id,bag,address,code,expected)$$;

revoke all on function blendday_guest_private.checkout(uuid,jsonb,jsonb,text,bigint) from public;
revoke all on function public.blendday_guest_checkout(uuid,jsonb,jsonb,text,bigint) from public;
grant execute on function blendday_guest_private.checkout(uuid,jsonb,jsonb,text,bigint) to anon, authenticated;
grant execute on function public.blendday_guest_checkout(uuid,jsonb,jsonb,text,bigint) to anon, authenticated;
