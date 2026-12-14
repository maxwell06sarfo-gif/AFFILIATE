-- Verified Payhip orders and admin question audit. No sample rows.

create table if not exists orders (
  id text primary key,
  payhip_id text not null unique,
  email text,
  currency text,
  amount_cents integer,
  product_name text,
  product_permalink text,
  created_at timestamptz not null default now()
);

create table if not exists ai_question_log (
  id text primary key,
  admin_user_id text not null,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now()
);
