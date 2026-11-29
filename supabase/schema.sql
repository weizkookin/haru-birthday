create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,message_done boolean not null default false,goods_done boolean not null default false,photo_done boolean not null default false);
create table if not exists public.messages(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,nickname text not null default '匿名',body text not null default '',image_path text,created_at timestamptz default now());
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,order_number text not null unique,buyer_identity text not null,status text not null default 'pending' check(status in('pending','approved','rejected')),created_at timestamptz default now(),reviewed_at timestamptz);
create table if not exists public.photo_submissions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,image_path text not null,note text default '',created_at timestamptz default now());
create table if not exists public.lottery_entries(id uuid primary key default gen_random_uuid(),user_id uuid not null unique references auth.users(id) on delete cascade,nickname text not null,contact text not null,created_at timestamptz default now());
create or replace function public.new_profile() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id) values(new.id) on conflict do nothing;return new;end $$;
drop trigger if exists user_profile on auth.users;
create trigger user_profile after insert on auth.users for each row execute procedure public.new_profile();
create or replace function public.stamp_task() returns trigger language plpgsql security definer set search_path=public as $$ begin
 if TG_TABLE_NAME='messages' then insert into profiles(id,message_done) values(new.user_id,true) on conflict(id) do update set message_done=true;
 elsif TG_TABLE_NAME='photo_submissions' then insert into profiles(id,photo_done) values(new.user_id,true) on conflict(id) do update set photo_done=true;
 elsif TG_TABLE_NAME='orders' and new.status='approved' then insert into profiles(id,goods_done) values(new.user_id,true) on conflict(id) do update set goods_done=true;end if;return new;end $$;
create trigger message_stamp after insert on public.messages for each row execute procedure public.stamp_task();
create trigger photo_stamp after insert on public.photo_submissions for each row execute procedure public.stamp_task();
create trigger order_stamp after update of status on public.orders for each row execute procedure public.stamp_task();
alter table profiles enable row level security;alter table messages enable row level security;alter table orders enable row level security;alter table photo_submissions enable row level security;alter table lottery_entries enable row level security;
create policy profile_read_self on profiles for select to authenticated using(auth.uid()=id);
create policy message_insert_self on messages for insert to authenticated with check(auth.uid()=user_id);
create policy message_read_self on messages for select to authenticated using(auth.uid()=user_id);
create policy order_insert_self on orders for insert to authenticated with check(auth.uid()=user_id);
create policy order_read_self on orders for select to authenticated using(auth.uid()=user_id);
create policy photo_insert_self on photo_submissions for insert to authenticated with check(auth.uid()=user_id);
create policy photo_read_self on photo_submissions for select to authenticated using(auth.uid()=user_id);
create policy lottery_insert_eligible on lottery_entries for insert to authenticated with check(auth.uid()=user_id and exists(select 1 from profiles p where p.id=auth.uid() and p.message_done and p.goods_done and p.photo_done));
create policy lottery_read_self on lottery_entries for select to authenticated using(auth.uid()=user_id);
insert into storage.buckets(id,name,public) values('birthday-private','birthday-private',false) on conflict(id) do nothing;
create policy private_upload_self on storage.objects for insert to authenticated with check(bucket_id='birthday-private' and (storage.foldername(name))[1]=auth.uid()::text);
create policy private_read_self on storage.objects for select to authenticated using(bucket_id='birthday-private' and (storage.foldername(name))[1]=auth.uid()::text);
-- SECURITY: Do not allow client-side order updates. Add an authenticated admin-only Edge Function to approve/reject orders.
-- Only that server function may use the Supabase service-role secret; never expose it in browser code.
