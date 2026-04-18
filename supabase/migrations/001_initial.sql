-- wantify DB schema
-- 既存テーブルをリセット
drop table if exists notifications cascade;
drop table if exists price_history cascade;
drop table if exists price_sources cascade;
drop table if exists wish_items cascade;

-- ほしいものリスト
create table wish_items (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  image_url    text,
  target_price integer,
  created_at   timestamptz not null default now()
);

-- 各ECサイトの追跡情報
create table price_sources (
  id            uuid primary key default gen_random_uuid(),
  item_id       uuid not null references wish_items(id) on delete cascade,
  source        text not null check (source in ('rakuten', 'yahoo', 'amazon')),
  product_id    text not null,
  url           text not null,
  current_price integer,
  lowest_price  integer,
  updated_at    timestamptz not null default now()
);

-- 価格変動履歴
create table price_history (
  id         uuid primary key default gen_random_uuid(),
  source_id  uuid not null references price_sources(id) on delete cascade,
  price      integer not null,
  checked_at timestamptz not null default now()
);

-- 通知ログ
create table notifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  item_id        uuid not null references wish_items(id) on delete cascade,
  notified_price integer not null,
  sent_at        timestamptz not null default now()
);

-- RLS（Row Level Security）: 自分のデータだけ見える
alter table wish_items    enable row level security;
alter table price_sources enable row level security;
alter table price_history enable row level security;
alter table notifications enable row level security;

create policy "own items only"    on wish_items    for all using (auth.uid() = user_id);
create policy "own sources only"  on price_sources for all using (
  item_id in (select id from wish_items where user_id = auth.uid())
);
create policy "own history only"  on price_history for all using (
  source_id in (
    select ps.id from price_sources ps
    join wish_items wi on ps.item_id = wi.id
    where wi.user_id = auth.uid()
  )
);
create policy "own notifications" on notifications for all using (auth.uid() = user_id);
