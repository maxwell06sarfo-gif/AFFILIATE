-- Smart Cedi business records. No sample rows. Counts stay at zero until real events arrive.

create table if not exists analytics_events (
  id bigserial primary key,
  visitor_key text not null,
  event_type text not null,
  path text,
  product_slug text,
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device text,
  country text,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_created_idx on analytics_events (created_at);
create index if not exists analytics_events_type_idx on analytics_events (event_type);
create index if not exists analytics_events_visitor_idx on analytics_events (visitor_key);

create table if not exists email_subscribers (
  id text primary key,
  email text not null unique,
  consent boolean not null,
  source text,
  interests text not null default '',
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  unsubscribe_token text not null unique
);

create table if not exists contact_inquiries (
  id text primary key,
  name text,
  email text not null,
  category text not null,
  message text not null,
  created_at timestamptz not null default now(),
  notify_status text not null
);

create table if not exists notification_log (
  id text primary key,
  kind text not null,
  summary text not null,
  delivery_status text not null,
  created_at timestamptz not null default now()
);
