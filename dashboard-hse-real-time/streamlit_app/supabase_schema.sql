-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.hse_reports (
    id text primary key,
    uploaded_at text not null,
    nama_user text not null,
    tanggal text not null,
    deskripsi text not null,
    kategori text not null,
    lokasi text not null,
    lokasi_deskripsi text default '',
    foto_before_b64 text,
    foto_after_b64 text,
    status text not null default 'Open',
    pic text not null,
    tanggal_rencana text default '',
    due_date text default '',
    keterangan text default ''
);

create table if not exists public.hse_accounts (
    username text primary key,
    password_hash text not null,
    full_name text not null,
    role text not null
);

create table if not exists public.hse_personnel (
    name text primary key
);

-- Aktifkan Row Level Security (RLS)
alter table public.hse_reports enable row level security;
alter table public.hse_accounts enable row level security;
alter table public.hse_personnel enable row level security;

-- Hak akses schema & tabel untuk role anon (Publishable Key)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.hse_reports to anon, authenticated;
grant select, insert, update, delete on table public.hse_accounts to anon, authenticated;
grant select, insert, update, delete on table public.hse_personnel to anon, authenticated;

-- Policy akses untuk Publishable Key (role: anon)
-- Catatan keamanan: jika nanti beralih ke Secret Key (sb_secret_...) di Streamlit Secrets,
-- hapus ketiga policy di bawah agar akses langsung dari luar server tertutup.
drop policy if exists "allow_anon_reports" on public.hse_reports;
create policy "allow_anon_reports"
    on public.hse_reports
    for all
    to anon
    using (true)
    with check (true);

drop policy if exists "allow_anon_accounts" on public.hse_accounts;
create policy "allow_anon_accounts"
    on public.hse_accounts
    for all
    to anon
    using (true)
    with check (true);

drop policy if exists "allow_anon_personnel" on public.hse_personnel;
create policy "allow_anon_personnel"
    on public.hse_personnel
    for all
    to anon
    using (true)
    with check (true);
