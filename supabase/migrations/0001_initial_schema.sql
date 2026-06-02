create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.normalize_login_id()
returns trigger
language plpgsql
as $$
begin
  new.login_id = lower(trim(new.login_id));
  return new;
end;
$$;

create table public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null check (role in ('admin', 'manager', 'staff', 'model')),
  login_id text not null unique,
  status text not null default 'active' check (status in ('active', 'inactive')),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_login_id_format check (login_id ~ '^[a-z0-9_-]{3,50}$')
);

create trigger users_normalize_login_id
before insert or update of login_id on public.users
for each row execute function public.normalize_login_id();

create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index sessions_user_id_idx on public.sessions(user_id);
create index sessions_expires_at_idx on public.sessions(expires_at);

create table public.models (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  group_name text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  memo text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger models_set_updated_at
before update on public.models
for each row execute function public.set_updated_at();

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  group_name text,
  memo text,
  caution_note text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customers_name_idx on public.customers using gin (to_tsvector('simple', name));

create trigger customers_set_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

create table public.customer_favorite_models (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  model_id uuid not null references public.models(id) on delete restrict,
  priority integer not null default 1 check (priority >= 1),
  memo text,
  created_at timestamptz not null default now(),
  unique (customer_id, model_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  default_price integer not null default 0 check (default_price >= 0),
  cost integer not null default 0 check (cost >= 0),
  stock_managed boolean not null default true,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create table public.benefits (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger benefits_set_updated_at
before update on public.benefits
for each row execute function public.set_updated_at();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  event_date date not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'closed', 'cancelled')),
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_event_date_idx on public.events(event_date);

create trigger events_set_updated_at
before update on public.events
for each row execute function public.set_updated_at();

create table public.event_models (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  model_id uuid not null references public.models(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (event_id, model_id)
);

create table public.event_products (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  event_price integer not null check (event_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, product_id)
);

create trigger event_products_set_updated_at
before update on public.event_products
for each row execute function public.set_updated_at();

create table public.event_inventories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  model_id uuid references public.models(id) on delete restrict,
  initial_quantity integer not null default 0 check (initial_quantity >= 0),
  additional_quantity integer not null default 0 check (additional_quantity >= 0),
  sold_quantity integer not null default 0 check (sold_quantity >= 0),
  adjustment_quantity integer not null default 0,
  remaining_quantity integer not null default 0,
  inventory_model_scope_id uuid generated always as (
    coalesce(model_id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, product_id, inventory_model_scope_id)
);

create trigger event_inventories_set_updated_at
before update on public.event_inventories
for each row execute function public.set_updated_at();

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  model_id uuid references public.models(id) on delete restrict,
  movement_type text not null check (movement_type in ('initial', 'additional', 'sale', 'adjustment', 'return', 'discard')),
  quantity integer not null check (quantity > 0),
  memo text,
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index inventory_movements_scope_idx on public.inventory_movements(event_id, product_id, model_id);
create index inventory_movements_created_by_idx on public.inventory_movements(created_by);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  customer_id uuid not null references public.customers(id) on delete restrict,
  favorite_model_id uuid not null references public.models(id) on delete restrict,
  seller_user_id uuid not null references public.users(id) on delete restrict,
  total_amount integer not null default 0 check (total_amount >= 0),
  sold_at timestamptz not null default now(),
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index sales_event_id_idx on public.sales(event_id);
create index sales_customer_id_idx on public.sales(customer_id);
create index sales_favorite_model_id_idx on public.sales(favorite_model_id);
create index sales_sold_at_idx on public.sales(sold_at);

create trigger sales_set_updated_at
before update on public.sales
for each row execute function public.set_updated_at();

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  subtotal integer not null check (subtotal >= 0),
  created_at timestamptz not null default now()
);

create index sale_items_sale_id_idx on public.sale_items(sale_id);
create index sale_items_product_id_idx on public.sale_items(product_id);

create table public.customer_benefit_histories (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  model_id uuid references public.models(id) on delete set null,
  benefit_id uuid not null references public.benefits(id) on delete restrict,
  sale_id uuid references public.sales(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'delivered', 'cancelled')),
  granted_by uuid references public.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customer_benefit_histories_customer_id_idx on public.customer_benefit_histories(customer_id);
create index customer_benefit_histories_status_idx on public.customer_benefit_histories(status);

create trigger customer_benefit_histories_set_updated_at
before update on public.customer_benefit_histories
for each row execute function public.set_updated_at();

create or replace function public.register_inventory_movement(
  p_event_id uuid,
  p_product_id uuid,
  p_model_id uuid,
  p_movement_type text,
  p_quantity integer,
  p_memo text,
  p_created_by uuid
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_inventory_id uuid;
  v_movement_id uuid;
begin
  if p_quantity <= 0 then
    raise exception 'quantity must be positive';
  end if;

  insert into public.event_inventories (
    event_id,
    product_id,
    model_id,
    initial_quantity,
    additional_quantity,
    adjustment_quantity,
    remaining_quantity
  )
  values (
    p_event_id,
    p_product_id,
    p_model_id,
    case when p_movement_type = 'initial' then p_quantity else 0 end,
    case when p_movement_type = 'additional' then p_quantity else 0 end,
    case when p_movement_type = 'adjustment' then p_quantity else 0 end,
    case
      when p_movement_type in ('initial', 'additional', 'adjustment', 'return') then p_quantity
      when p_movement_type in ('discard', 'sale') then -p_quantity
      else 0
    end
  )
  on conflict (event_id, product_id, inventory_model_scope_id)
  do update set
    initial_quantity = public.event_inventories.initial_quantity + case when p_movement_type = 'initial' then p_quantity else 0 end,
    additional_quantity = public.event_inventories.additional_quantity + case when p_movement_type = 'additional' then p_quantity else 0 end,
    adjustment_quantity = public.event_inventories.adjustment_quantity + case
      when p_movement_type in ('adjustment', 'return') then p_quantity
      when p_movement_type = 'discard' then -p_quantity
      else 0
    end,
    remaining_quantity = public.event_inventories.remaining_quantity + case
      when p_movement_type in ('initial', 'additional', 'adjustment', 'return') then p_quantity
      when p_movement_type in ('discard', 'sale') then -p_quantity
      else 0
    end,
    updated_at = now()
  returning id into v_inventory_id;

  insert into public.inventory_movements (
    event_id,
    product_id,
    model_id,
    movement_type,
    quantity,
    memo,
    created_by
  )
  values (
    p_event_id,
    p_product_id,
    p_model_id,
    p_movement_type,
    p_quantity,
    p_memo,
    p_created_by
  )
  returning id into v_movement_id;

  return v_movement_id;
end;
$$;

create or replace function public.create_sale_with_items(
  p_event_id uuid,
  p_customer_id uuid,
  p_favorite_model_id uuid,
  p_seller_user_id uuid,
  p_items jsonb,
  p_benefit_ids uuid[] default '{}',
  p_memo text default null,
  p_allow_inventory_override boolean default false
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_sale_id uuid;
  v_total integer := 0;
  v_actor_role text;
  v_item jsonb;
  v_product_id uuid;
  v_inventory_model_id uuid;
  v_quantity integer;
  v_unit_price integer;
  v_subtotal integer;
  v_stock_managed boolean;
  v_remaining integer;
  v_benefit_id uuid;
begin
  select role into v_actor_role
  from public.users
  where id = p_seller_user_id and status = 'active';

  if v_actor_role is null then
    raise exception 'seller is not active';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'sale items are required';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_inventory_model_id := nullif(v_item->>'model_id', '')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_unit_price := (v_item->>'unit_price')::integer;
    v_subtotal := v_quantity * v_unit_price;

    if v_quantity <= 0 or v_unit_price < 0 then
      raise exception 'invalid sale item';
    end if;

    select stock_managed into v_stock_managed
    from public.products
    where id = v_product_id and status = 'active';

    if v_stock_managed is null then
      raise exception 'product is not active';
    end if;

    if v_stock_managed then
      select remaining_quantity into v_remaining
      from public.event_inventories
      where event_id = p_event_id
        and product_id = v_product_id
        and model_id is not distinct from v_inventory_model_id
      for update;

      if v_remaining is null then
        raise exception 'inventory is not registered';
      end if;

      if v_remaining < v_quantity
        and not (p_allow_inventory_override and v_actor_role in ('admin', 'manager')) then
        raise exception 'inventory shortage';
      end if;
    end if;

    v_total := v_total + v_subtotal;
  end loop;

  insert into public.sales (
    event_id,
    customer_id,
    favorite_model_id,
    seller_user_id,
    total_amount,
    memo
  )
  values (
    p_event_id,
    p_customer_id,
    p_favorite_model_id,
    p_seller_user_id,
    v_total,
    p_memo
  )
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_inventory_model_id := nullif(v_item->>'model_id', '')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_unit_price := (v_item->>'unit_price')::integer;
    v_subtotal := v_quantity * v_unit_price;

    insert into public.sale_items (sale_id, product_id, quantity, unit_price, subtotal)
    values (v_sale_id, v_product_id, v_quantity, v_unit_price, v_subtotal);

    select stock_managed into v_stock_managed
    from public.products
    where id = v_product_id;

    if v_stock_managed then
      update public.event_inventories
      set
        sold_quantity = sold_quantity + v_quantity,
        remaining_quantity = remaining_quantity - v_quantity,
        updated_at = now()
      where event_id = p_event_id
        and product_id = v_product_id
        and model_id is not distinct from v_inventory_model_id;

      insert into public.inventory_movements (
        event_id,
        product_id,
        model_id,
        movement_type,
        quantity,
        memo,
        created_by
      )
      values (
        p_event_id,
        v_product_id,
        v_inventory_model_id,
        'sale',
        v_quantity,
        '売上登録による自動減算',
        p_seller_user_id
      );
    end if;
  end loop;

  foreach v_benefit_id in array coalesce(p_benefit_ids, '{}')
  loop
    insert into public.customer_benefit_histories (
      customer_id,
      event_id,
      model_id,
      benefit_id,
      sale_id,
      status,
      granted_by
    )
    values (
      p_customer_id,
      p_event_id,
      p_favorite_model_id,
      v_benefit_id,
      v_sale_id,
      'pending',
      p_seller_user_id
    );
  end loop;

  return v_sale_id;
end;
$$;
