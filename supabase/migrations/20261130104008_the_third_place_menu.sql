begin;

create table public.menu_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.menu_owners enable row level security;
revoke all on public.menu_owners from anon, authenticated;

create schema menu_private;
revoke all on schema menu_private from public, anon, authenticated;
grant usage on schema menu_private to authenticated;

create function menu_private.is_menu_owner() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.menu_owners where user_id = auth.uid())
$$;
revoke all on function menu_private.is_menu_owner() from public, anon, authenticated;
grant execute on function menu_private.is_menu_owner() to authenticated;

create function public.is_menu_owner() returns boolean
language sql stable security invoker set search_path = ''
as $$ select menu_private.is_menu_owner() $$;
revoke all on function public.is_menu_owner() from public, anon, authenticated;
grant execute on function public.is_menu_owner() to authenticated;

create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 100),
  sort_order integer not null default 0,
  published boolean not null default false
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 160),
  description text not null default '',
  image_path text check (image_path ~ '^[a-zA-Z0-9_-]+\.(webp|avif|jpg|jpeg|png)$'),
  image_alt text check (image_path is null or length(trim(coalesce(image_alt, ''))) > 0),
  price_paise integer check (price_paise >= 0),
  sort_order integer not null default 0,
  available boolean not null default true,
  published boolean not null default false,
  featured boolean not null default false
);

create unique index menu_single_feature on public.menu_items (featured) where featured;
create index menu_items_category on public.menu_items(category_id, sort_order);
create index menu_items_image on public.menu_items(image_path) where image_path is not null;

create table public.menu_variants (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.menu_items(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 100),
  price_paise integer not null check (price_paise >= 0),
  sort_order integer not null default 0,
  available boolean not null default true,
  published boolean not null default false,
  unique (item_id, label)
);

alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_variants enable row level security;

revoke all on public.menu_categories, public.menu_items, public.menu_variants from anon, authenticated;
grant select on public.menu_categories, public.menu_items, public.menu_variants to anon, authenticated;
grant insert, update, delete on public.menu_categories, public.menu_items, public.menu_variants to authenticated;

create policy categories_public on public.menu_categories for select to anon, authenticated
  using (published);
create policy items_public on public.menu_items for select to anon, authenticated
  using (published and exists (
    select 1 from public.menu_categories where id = category_id and published
  ));
create policy variants_public on public.menu_variants for select to anon, authenticated
  using (published and exists (
    select 1 from public.menu_items as item
    join public.menu_categories as category on category.id = item.category_id
    where item.id = item_id and item.published and category.published
  ));

create policy categories_owner on public.menu_categories for all to authenticated
  using ((select menu_private.is_menu_owner())) with check ((select menu_private.is_menu_owner()));
create policy items_owner on public.menu_items for all to authenticated
  using ((select menu_private.is_menu_owner())) with check ((select menu_private.is_menu_owner()));
create policy variants_owner on public.menu_variants for all to authenticated
  using ((select menu_private.is_menu_owner())) with check ((select menu_private.is_menu_owner()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-photos', 'menu-photos', false, 5242880, array['image/webp','image/avif','image/jpeg','image/png']);

create policy menu_photo_published on storage.objects for select to anon, authenticated
  using (bucket_id = 'menu-photos' and exists (
    select 1 from public.menu_items as item
    join public.menu_categories as category on category.id = item.category_id
    where item.image_path = objects.name and item.published and category.published
  ));
create policy menu_photo_owner on storage.objects for all to authenticated
  using (bucket_id = 'menu-photos' and (select menu_private.is_menu_owner()))
  with check (bucket_id = 'menu-photos' and (select menu_private.is_menu_owner()));

commit;
