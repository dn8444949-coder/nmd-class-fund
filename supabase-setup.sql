-- Dán toàn bộ đoạn SQL này vào Supabase -> SQL Editor -> Run (chỉ cần chạy 1 lần duy nhất)

create table if not exists public.app_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

grant usage on schema public to service_role;
grant all privileges on table public.app_kv to service_role;

-- Tạo bucket lưu ảnh bill, QR và logo (công khai để xem ảnh)
insert into storage.buckets (id, name, public)
values ('class-fund-files', 'class-fund-files', true)
on conflict (id) do nothing;
