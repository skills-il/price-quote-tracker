-- Price quotes in Postgres. The setup script (scripts/setup-db.mjs) runs this file once, on
-- deploy. To change the tables later, add a new file next to it; never edit one that already ran.

-- Who may use this copy. Signing up is not enough: Supabase lets anyone with the public key create
-- an account, so every policy below also asks for a row here. Only the server can add one.
create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  is_owner boolean not null default false,
  added_at timestamptz not null default now()
);
create unique index members_one_owner on public.members (is_owner) where is_owner;

create table public.clients (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) <= 200),
  phone text not null default '' check (char_length(phone) <= 200),
  address text not null default '' check (char_length(address) <= 200),
  primary key (user_id, id)
);

-- The price list. Amounts everywhere are whole agorot, before VAT.
create table public.items (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) <= 200),
  agorot bigint not null check (agorot between 0 and 1000000000),
  primary key (user_id, id)
);

create table public.quotes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  -- Not unique: two devices may give the same number while one of them is offline.
  number integer not null check (number between 1 and 99999999),
  status text not null check (status in ('draft', 'sent', 'won', 'lost')),
  title text not null default '' check (char_length(title) <= 200),
  client text not null default '' check (char_length(client) <= 200),
  phone text not null default '' check (char_length(phone) <= 200),
  address text not null default '' check (char_length(address) <= 200),
  -- [{"name": "...", "qty": 2500, "agorot": 12000}], the quantity in thousandths. Always read and
  -- written together with the quote, so it is not a table of its own.
  lines jsonb not null default '[]' check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) <= 100),
  discount bigint not null default 0 check (discount between 0 and 1000000000),
  vat boolean not null,
  note text not null default '' check (char_length(note) <= 2000),
  created date not null,
  valid_days integer not null check (valid_days between 1 and 365),
  sent_on date,
  valid_until date,
  remind_on date,
  decided_on date,
  primary key (user_id, id),
  check (status <> 'sent' or (sent_on is not null and valid_until is not null))
);

-- One row for each person. A save sends only the settings that changed, and they are merged in.
create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000)
);

alter table public.members enable row level security;
alter table public.clients enable row level security;
alter table public.items enable row level security;
alter table public.quotes enable row level security;
alter table public.settings enable row level security;

-- Start from nothing, then grant only what is needed. Older projects grant everything by default.
revoke all on public.members, public.clients, public.items, public.quotes, public.settings from anon, authenticated;
grant select on public.members to authenticated;
grant select, insert, update, delete on public.clients, public.items, public.quotes, public.settings to authenticated;
grant select, insert, delete on public.members to service_role;

create policy "members see themselves" on public.members
  for select to authenticated using (user_id = (select auth.uid()));

create policy "members keep their own clients" on public.clients
  for all to authenticated
  using (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

create policy "members keep their own items" on public.items
  for all to authenticated
  using (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

create policy "members keep their own quotes" on public.quotes
  for all to authenticated
  using (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

create policy "members keep their own settings" on public.settings
  for all to authenticated
  using (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

-- Everything in one piece, in the shape of a backup file. Reading the tables through the API
-- would stop at 1,000 rows without saying so. Null for an account that is not a member.
create function public.read_book() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when exists (select 1 from public.members m where m.user_id = (select auth.uid())) then
    jsonb_build_object(
      'version', 1,
      -- Whose book this is: the account may have changed while the request was on its way.
      'owner', (select auth.uid()),
      'settings', coalesce((select s.data from public.settings s where s.user_id = (select auth.uid())), '{}'::jsonb),
      'clients', coalesce((
        select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'phone', c.phone, 'address', c.address) order by c.name, c.id)
        from public.clients c where c.user_id = (select auth.uid())), '[]'::jsonb),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'agorot', i.agorot) order by i.name, i.id)
        from public.items i where i.user_id = (select auth.uid())), '[]'::jsonb),
      'quotes', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', q.id, 'number', q.number, 'status', q.status, 'title', q.title,
          'client', q.client, 'phone', q.phone, 'address', q.address, 'lines', q.lines,
          'discount', q.discount, 'vat', q.vat, 'note', q.note, 'created', q.created, 'validDays', q.valid_days,
          'sentOn', q.sent_on, 'validUntil', q.valid_until, 'remindOn', q.remind_on, 'decidedOn', q.decided_on) order by q.number, q.id)
        from public.quotes q where q.user_id = (select auth.uid())), '[]'::jsonb))
  end
$$;

-- Only what changed, all or nothing: two devices do not overwrite each other's quotes, and a
-- restore from a backup can not stop halfway.
create function public.save_book(changes jsonb, owner uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.members m where m.user_id = me) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  -- One person's changes sent with another's session: possible when the account changes mid-request.
  if owner is distinct from me then
    raise exception 'these changes belong to another account' using errcode = '42501';
  end if;
  if (changes ->> 'replace')::boolean then
    delete from public.quotes q where q.user_id = me;
    delete from public.clients c where c.user_id = me;
    delete from public.items i where i.user_id = me;
    delete from public.settings s where s.user_id = me;
  end if;

  delete from public.quotes q where q.user_id = me and q.id in (select jsonb_array_elements_text(changes -> 'quotes' -> 'remove'));
  delete from public.clients c where c.user_id = me and c.id in (select jsonb_array_elements_text(changes -> 'clients' -> 'remove'));
  delete from public.items i where i.user_id = me and i.id in (select jsonb_array_elements_text(changes -> 'items' -> 'remove'));

  insert into public.clients (user_id, id, name, phone, address)
    select me, x.id, x.name, x.phone, x.address
    from jsonb_to_recordset(changes -> 'clients' -> 'upsert') as x(id text, name text, phone text, address text)
  on conflict (user_id, id) do update set name = excluded.name, phone = excluded.phone, address = excluded.address;

  insert into public.items (user_id, id, name, agorot)
    select me, x.id, x.name, x.agorot
    from jsonb_to_recordset(changes -> 'items' -> 'upsert') as x(id text, name text, agorot bigint)
  on conflict (user_id, id) do update set name = excluded.name, agorot = excluded.agorot;

  insert into public.quotes (user_id, id, number, status, title, client, phone, address, lines, discount, vat, note,
      created, valid_days, sent_on, valid_until, remind_on, decided_on)
    select me, x.id, x.number, x.status, x.title, x.client, x.phone, x.address, x.lines, x.discount, x.vat, x.note,
      x.created, x."validDays", x."sentOn", x."validUntil", x."remindOn", x."decidedOn"
    from jsonb_to_recordset(changes -> 'quotes' -> 'upsert') as x(id text, number integer, status text, title text,
      client text, phone text, address text, lines jsonb, discount bigint, vat boolean, note text, created date,
      "validDays" integer, "sentOn" date, "validUntil" date, "remindOn" date, "decidedOn" date)
  on conflict (user_id, id) do update set
    number = excluded.number, status = excluded.status, title = excluded.title, client = excluded.client,
    phone = excluded.phone, address = excluded.address, lines = excluded.lines, discount = excluded.discount,
    vat = excluded.vat, note = excluded.note, created = excluded.created, valid_days = excluded.valid_days,
    sent_on = excluded.sent_on, valid_until = excluded.valid_until, remind_on = excluded.remind_on, decided_on = excluded.decided_on;

  -- A setting that is not mentioned stays as it is.
  insert into public.settings as s (user_id, data) values (me, coalesce(changes -> 'settings', '{}'::jsonb))
  on conflict (user_id) do update set data = s.data || excluded.data;
end
$$;

revoke execute on function public.read_book(), public.save_book(jsonb, uuid) from public, anon;
grant execute on function public.read_book(), public.save_book(jsonb, uuid) to authenticated;
