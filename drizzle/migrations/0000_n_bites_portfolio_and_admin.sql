create type public.app_role as enum ('admin');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role public.app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.has_role(_user_id uuid, _role public.app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where user_id = _user_id and role = _role); $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
create table public.portfolio_items (id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', category text not null, price text, is_featured boolean not null default false, sort_order integer not null default 0, images jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select on public.portfolio_items to anon;
grant select, insert, update, delete on public.portfolio_items to authenticated;
grant all on public.portfolio_items to service_role;
alter table public.portfolio_items enable row level security;
create policy "Public portfolio" on public.portfolio_items for select to anon, authenticated using (true);
create policy "Admin insert" on public.portfolio_items for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update" on public.portfolio_items for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete" on public.portfolio_items for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create index portfolio_display_idx on public.portfolio_items(sort_order, id);
create index portfolio_category_idx on public.portfolio_items(category, sort_order, id);
create function public.validate_portfolio() returns trigger language plpgsql set search_path = public as $$ begin
 if length(trim(new.title)) < 1 or length(new.title) > 120 or length(new.description) > 3000 then raise exception 'Invalid portfolio text'; end if;
 if new.category not in ('ميني ساندويتش','مناسبات','أعراس','بوكسات ضيافة') then raise exception 'Invalid category'; end if;
 if jsonb_typeof(new.images) <> 'array' or jsonb_array_length(new.images) > 12 then raise exception 'Invalid images'; end if;
 new.updated_at = now(); return new; end; $$;
create trigger validate_portfolio_before_write before insert or update on public.portfolio_items for each row execute function public.validate_portfolio();
create function public.assign_nbites_admin() returns trigger language plpgsql security definer set search_path = public as $$ begin
 if lower(new.email) = 'admin@nbites.com' and new.email_confirmed_at is not null then insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict do nothing; end if;
 return new; end; $$;
revoke execute on function public.assign_nbites_admin() from public, anon, authenticated;
create trigger nbites_admin_on_confirm after insert or update of email_confirmed_at on auth.users for each row execute function public.assign_nbites_admin();
insert into public.portfolio_items (id,title,description,category,is_featured,sort_order,images) values
('00000000-0000-4000-8000-000000000001','ميني برجر.. بحجم اللقمة','ميني برجر في خبز ذهبي، مع الجبن والخضروات. تواصلوا معنا لتنسيق الكمية والتفاصيل المناسبة لمناسبتكم.','ميني ساندويتش',true,1,'[{"url":"/__l5e/assets-v1/93183897-ca99-471a-b8ec-523ae84d89bb/n-bites-8.jpg","public_id":""}]'),
('00000000-0000-4000-8000-000000000002','ضيافة بطعم مختلف','تشكيلة ميني ساندويتش مرتبة بعناية، لتجمعاتكم ولحظاتكم الجميلة. اختاروا تفاصيل طلبكم عبر واتساب.','بوكسات ضيافة',true,2,'[{"url":"/__l5e/assets-v1/6518d033-4b1d-437d-8959-58140dd34c19/n-bites-2.jpg","public_id":""}]'),
('00000000-0000-4000-8000-000000000003','لمّة حلوة.. وضيافة أحلى','صينية ميني ساندويتش بتقديم أنيق، تضيف لمسة لذيذة إلى لمّة الأهل والأصدقاء.','مناسبات',true,3,'[{"url":"/__l5e/assets-v1/251004e6-521b-445b-bff0-60e7d517657e/n-bites-7.jpg","public_id":""}]'),
('00000000-0000-4000-8000-000000000004','ميني كريسبي','ساندويتشات صغيرة بقرمشة لذيذة، مع الخضروات في خبز طري. نسّقوا معنا الكمية والتقديم.','ميني ساندويتش',false,4,'[{"url":"/__l5e/assets-v1/3917a994-2940-4d0d-b0b1-d46681d25460/n-bites-3.jpg","public_id":""}]'),
('00000000-0000-4000-8000-000000000005','لقمات للّحظات الكبيرة','تقديم مميز من الميني ساندويتش لمشاركة الفرح. تواصلوا معنا لتنسيق ضيافة يومكم المميز.','أعراس',false,5,'[{"url":"/__l5e/assets-v1/e5898043-26df-4b72-bf2b-19eefd1fe3de/n-bites-4.jpg","public_id":""}]'),
('00000000-0000-4000-8000-000000000006','صينية الميني ساندويتش','ساندويتشات ميني على صينية ذهبية بتقديم بسيط وأنيق، لمناسباتكم وتجمعاتكم.','مناسبات',false,6,'[{"url":"/__l5e/assets-v1/093e4194-5220-497e-adbc-aad7655c6a08/n-bites-5.jpg","public_id":""}]');