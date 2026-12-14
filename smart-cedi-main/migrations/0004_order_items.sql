-- Line items for verified Payhip sales. No sample rows.

alter table orders add column if not exists purchased_at timestamptz;

create table if not exists order_items (
  id text primary key,
  payhip_id text not null references orders (payhip_id) on delete cascade,
  product_name text,
  product_key text not null,
  product_permalink text,
  quantity integer not null default 1,
  unique (payhip_id, product_key)
);
