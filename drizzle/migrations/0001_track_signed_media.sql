create table public.portfolio_media (public_id text primary key, user_id uuid not null, created_at timestamptz not null default now());
grant select, insert, delete on public.portfolio_media to authenticated;
grant all on public.portfolio_media to service_role;
alter table public.portfolio_media enable row level security;
create policy "Admin read media" on public.portfolio_media for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin track own upload" on public.portfolio_media for insert to authenticated with check (user_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin cleanup media" on public.portfolio_media for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create index portfolio_media_user_idx on public.portfolio_media(user_id);