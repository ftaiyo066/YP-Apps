create or replace view public.report_model_sales as
select
  m.id as model_id,
  m.name as model_name,
  count(distinct s.id) as sale_count,
  coalesce(sum(s.total_amount), 0) as total_amount
from public.models m
left join public.sales s on s.favorite_model_id = m.id
group by m.id, m.name;

create or replace view public.report_customer_purchases as
select
  c.id as customer_id,
  c.name as customer_name,
  count(distinct s.id) as sale_count,
  coalesce(sum(s.total_amount), 0) as total_amount,
  max(s.sold_at) as last_purchase_at
from public.customers c
left join public.sales s on s.customer_id = c.id
group by c.id, c.name;

create or replace view public.report_product_sales as
select
  p.id as product_id,
  p.name as product_name,
  p.category,
  coalesce(sum(si.quantity), 0) as quantity_sold,
  coalesce(sum(si.subtotal), 0) as total_amount
from public.products p
left join public.sale_items si on si.product_id = p.id
group by p.id, p.name, p.category;

create or replace view public.report_event_sales as
select
  e.id as event_id,
  e.name as event_name,
  e.event_date,
  count(distinct s.id) as sale_count,
  coalesce(sum(s.total_amount), 0) as total_amount
from public.events e
left join public.sales s on s.event_id = e.id
group by e.id, e.name, e.event_date;

create or replace view public.report_monthly_sales as
select
  date_trunc('month', s.sold_at)::date as sales_month,
  count(distinct s.id) as sale_count,
  coalesce(sum(s.total_amount), 0) as total_amount
from public.sales s
group by date_trunc('month', s.sold_at)::date;

create or replace view public.report_favorite_model_sales as
select
  s.favorite_model_id as model_id,
  m.name as model_name,
  count(distinct s.id) as sale_count,
  coalesce(sum(s.total_amount), 0) as total_amount
from public.sales s
join public.models m on m.id = s.favorite_model_id
group by s.favorite_model_id, m.name;

create or replace view public.report_inventory_remaining as
select
  ei.id as inventory_id,
  ei.event_id,
  e.name as event_name,
  e.event_date,
  ei.product_id,
  p.name as product_name,
  ei.model_id,
  m.name as model_name,
  ei.initial_quantity,
  ei.additional_quantity,
  ei.sold_quantity,
  ei.adjustment_quantity,
  ei.remaining_quantity
from public.event_inventories ei
join public.events e on e.id = ei.event_id
join public.products p on p.id = ei.product_id
left join public.models m on m.id = ei.model_id;

create or replace view public.report_pending_benefits as
select
  cbh.id as benefit_history_id,
  cbh.customer_id,
  c.name as customer_name,
  cbh.event_id,
  e.name as event_name,
  cbh.model_id,
  m.name as model_name,
  cbh.benefit_id,
  b.name as benefit_name,
  cbh.sale_id,
  cbh.granted_at,
  cbh.memo
from public.customer_benefit_histories cbh
join public.customers c on c.id = cbh.customer_id
join public.benefits b on b.id = cbh.benefit_id
left join public.events e on e.id = cbh.event_id
left join public.models m on m.id = cbh.model_id
where cbh.status = 'pending';

create or replace view public.report_dashboard_month as
select
  coalesce(sum(total_amount), 0) as total_amount,
  count(*) as sale_count
from public.sales
where sold_at >= date_trunc('month', now())
  and sold_at < date_trunc('month', now()) + interval '1 month';

create or replace view public.report_stock_recommendations as
with event_sales as (
  select
    e.id as event_id,
    e.event_date,
    si.product_id,
    s.favorite_model_id as model_id,
    sum(si.quantity) as sold_quantity
  from public.sales s
  join public.events e on e.id = s.event_id
  join public.sale_items si on si.sale_id = s.id
  group by e.id, e.event_date, si.product_id, s.favorite_model_id
),
ranked_sales as (
  select
    *,
    row_number() over (
      partition by product_id, model_id
      order by event_date desc
    ) as sales_rank
  from event_sales
),
last_three as (
  select
    product_id,
    model_id,
    max(case when sales_rank = 1 then sold_quantity end) as previous_sold_quantity,
    avg(sold_quantity) filter (where sales_rank <= 3) as average_last_three_quantity,
    max(sold_quantity) filter (where sales_rank <= 3) as max_last_three_quantity
  from ranked_sales
  where sales_rank <= 3
  group by product_id, model_id
),
current_inventory as (
  select
    product_id,
    model_id,
    sum(remaining_quantity) as current_quantity
  from public.event_inventories
  group by product_id, model_id
)
select
  p.id as product_id,
  p.name as product_name,
  m.id as model_id,
  m.name as model_name,
  coalesce(lt.previous_sold_quantity, 0)::integer as previous_sold_quantity,
  coalesce(round(lt.average_last_three_quantity, 2), 0) as average_last_three_quantity,
  coalesce(lt.max_last_three_quantity, 0)::integer as max_last_three_quantity,
  coalesce(ci.current_quantity, 0)::integer as current_quantity,
  ceil(coalesce(lt.average_last_three_quantity, 0) * 1.2)::integer as recommended_quantity,
  greatest(
    ceil(coalesce(lt.average_last_three_quantity, 0) * 1.2)::integer - coalesce(ci.current_quantity, 0)::integer,
    0
  ) as shortage_quantity
from public.products p
cross join public.models m
left join last_three lt on lt.product_id = p.id and lt.model_id = m.id
left join current_inventory ci on ci.product_id = p.id and ci.model_id is not distinct from m.id
where p.stock_managed = true
  and p.status = 'active'
  and m.status = 'active';
