-- ============================================================
-- Studie-eilanden: klassement (scorebord)
-- Plak dit hele bestand één keer in Supabase: SQL Editor -> New query -> Run.
-- Opnieuw draaien kan geen kwaad (alles wordt alleen gemaakt als het er nog niet is).
--
-- Hoe het werkt:
-- * Iedere bezoeker krijgt van Supabase een onzichtbare "anonieme login" (een sessie).
-- * Een speler = naam + klas + wachtwoord (als hash, dus onleesbaar opgeslagen).
--   Inloggen koppelt de sessie van deze browser aan de speler. Zo werkt het op elke laptop.
-- * Alle tabellen staan op slot (Row Level Security aan, geen regels = niemand mag erbij).
--   De site praat alleen via de functies onderaan ("loketten"); die controleren alles zelf.
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabellen ----------

create table if not exists public.spelers (
  id             uuid primary key default gen_random_uuid(),
  naam           text not null,
  klas           text not null,
  school         text,                    -- veiligheidsklep: later filteren per school
  wachtwoord     text not null,           -- bcrypt-hash, nooit het echte wachtwoord
  mislukt        int  not null default 0, -- foute inlogpogingen op rij
  geblokkeerd_tot timestamptz,            -- na 5 fouten even op slot
  aangemaakt     timestamptz not null default now(),
  constraint naam_vorm check (naam ~ '^[[:alnum:] _-]{3,20}$' and naam = btrim(naam)),
  constraint klas_vorm check (klas ~ '^[A-Z0-9-]{2,12}$')
);
create unique index if not exists spelers_naam_uniek on public.spelers (lower(naam));

-- Welke browser-sessie hoort bij welke speler (meerdere laptops tegelijk mag)
create table if not exists public.sessies (
  auth_id   uuid primary key references auth.users on delete cascade,
  speler_id uuid not null references public.spelers on delete cascade
);

-- Alle vakjes die bestaan. Alleen deze kun je melden, dus je score kan nooit hoger dan de berg.
-- Bijwerken als een vak verandert: node scripts/vakjes-sql.mjs  (en de uitvoer hier draaien)
create table if not exists public.vakjes (
  vak   text not null,
  vakje text not null,
  primary key (vak, vakje)
);

create table if not exists public.gehaalde_vakjes (
  speler_id uuid not null references public.spelers on delete cascade,
  vak       text not null,
  vakje     text not null,
  op        timestamptz not null default now(),
  primary key (speler_id, vak, vakje),
  foreign key (vak, vakje) references public.vakjes (vak, vakje) on delete cascade
);
create index if not exists gehaalde_vakjes_vak on public.gehaalde_vakjes (vak);

-- Alles op slot: RLS aan en geen enkele regel -> direct lezen/schrijven kan niet
alter table public.spelers         enable row level security;
alter table public.sessies         enable row level security;
alter table public.vakjes          enable row level security;
alter table public.gehaalde_vakjes enable row level security;
revoke all on public.spelers, public.sessies, public.vakjes, public.gehaalde_vakjes from anon, authenticated;

-- ---------- Hulpfuncties (niet van buitenaf aan te roepen) ----------

-- Welke speler hoort bij deze sessie?
create or replace function public.huidige_speler() returns uuid
language sql stable security definer set search_path = '' as $$
  select speler_id from public.sessies where auth_id = auth.uid();
$$;

-- Een kort lijstje woorden dat niet in een naam mag
create or replace function public.nette_naam(p_naam text) returns boolean
language sql immutable set search_path = '' as $$
  select not exists (
    select 1
    from unnest(array['kanker','tering','tyfus','hoer','neuk','nazi','hitler','fuck','bitch','slet','mongool','admin']) as w
    where regexp_replace(lower(p_naam), '[^a-z0-9]', '', 'g') like '%' || w || '%'
  );
$$;

-- ---------- Loketten voor de site ----------

-- Nieuwe speler. Antwoord: ok | naam_ongeldig | naam_ongepast | naam_bezet | klas_ongeldig | wachtwoord_kort | geen_sessie
create or replace function public.maak_speler(p_naam text, p_klas text, p_wachtwoord text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_naam text := btrim(p_naam);
  v_klas text := upper(regexp_replace(coalesce(p_klas, ''), '\s', '', 'g'));
  v_id uuid;
begin
  if auth.uid() is null then return 'geen_sessie'; end if;
  if v_naam is null or v_naam !~ '^[[:alnum:] _-]{3,20}$' then return 'naam_ongeldig'; end if;
  if not public.nette_naam(v_naam) then return 'naam_ongepast'; end if;
  if v_klas !~ '^[A-Z0-9-]{2,12}$' then return 'klas_ongeldig'; end if;
  if length(coalesce(p_wachtwoord, '')) < 6 or length(p_wachtwoord) > 72 then return 'wachtwoord_kort'; end if;
  if exists (select 1 from public.spelers where lower(naam) = lower(v_naam)) then return 'naam_bezet'; end if;

  insert into public.spelers (naam, klas, wachtwoord)
  values (v_naam, v_klas, extensions.crypt(p_wachtwoord, extensions.gen_salt('bf')))
  returning id into v_id;

  insert into public.sessies (auth_id, speler_id) values (auth.uid(), v_id)
  on conflict (auth_id) do update set speler_id = excluded.speler_id;
  return 'ok';
exception when unique_violation then
  return 'naam_bezet';
end;
$$;

-- Inloggen. Antwoord: ok | fout | geblokkeerd | geen_sessie
create or replace function public.log_in(p_naam text, p_wachtwoord text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  s public.spelers;
begin
  if auth.uid() is null then return 'geen_sessie'; end if;
  select * into s from public.spelers where lower(naam) = lower(btrim(p_naam));
  if not found then return 'fout'; end if;
  if s.geblokkeerd_tot is not null and s.geblokkeerd_tot > now() then return 'geblokkeerd'; end if;

  if s.wachtwoord <> extensions.crypt(coalesce(p_wachtwoord, ''), s.wachtwoord) then
    update public.spelers
       set mislukt = case when s.mislukt + 1 >= 5 then 0 else s.mislukt + 1 end,
           geblokkeerd_tot = case when s.mislukt + 1 >= 5 then now() + interval '5 minutes' else null end
     where id = s.id;
    return 'fout';
  end if;

  update public.spelers set mislukt = 0, geblokkeerd_tot = null where id = s.id;
  insert into public.sessies (auth_id, speler_id) values (auth.uid(), s.id)
  on conflict (auth_id) do update set speler_id = excluded.speler_id;
  return 'ok';
end;
$$;

create or replace function public.log_uit() returns void
language sql security definer set search_path = '' as $$
  delete from public.sessies where auth_id = auth.uid();
$$;

-- Wie ben ik? (leeg als deze sessie niet ingelogd is)
create or replace function public.mijn_speler() returns table (naam text, klas text)
language sql stable security definer set search_path = '' as $$
  select s.naam, s.klas from public.spelers s where s.id = public.huidige_speler();
$$;

-- Mijn gehaalde vakjes van één vak (zo komt je voortgang terug op een andere laptop)
create or replace function public.mijn_vakjes(p_vak text) returns setof text
language sql stable security definer set search_path = '' as $$
  select vakje from public.gehaalde_vakjes where speler_id = public.huidige_speler() and vak = p_vak;
$$;

-- Een vakje melden. Antwoord: ok | al | te_snel | ongeldig | geen_speler
-- Streng: alleen bestaande vakjes, en hooguit één nieuw vakje per 15 seconden.
create or replace function public.meld_vakje(p_vak text, p_vakje text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_speler uuid := public.huidige_speler();
  v_laatst timestamptz;
begin
  if v_speler is null then return 'geen_speler'; end if;
  if not exists (select 1 from public.vakjes where vak = p_vak and vakje = p_vakje) then return 'ongeldig'; end if;
  if exists (select 1 from public.gehaalde_vakjes where speler_id = v_speler and vak = p_vak and vakje = p_vakje) then
    return 'al';
  end if;
  select max(op) into v_laatst from public.gehaalde_vakjes where speler_id = v_speler;
  if v_laatst is not null and v_laatst > now() - interval '15 seconds' then return 'te_snel'; end if;

  insert into public.gehaalde_vakjes (speler_id, vak, vakje) values (v_speler, p_vak, p_vakje);
  return 'ok';
end;
$$;

-- Het klassement van één vak (eventueel alleen één klas). Hoogste eerst; bij gelijkspel wie er het eerst was.
create or replace function public.klassement(p_vak text, p_klas text default null)
returns table (plek bigint, naam text, klas text, vakjes bigint, ik boolean)
language sql stable security definer set search_path = '' as $$
  with stand as (
    select s.id, s.naam, s.klas, count(g.vakje) as vakjes, max(g.op) as laatst
    from public.spelers s
    join public.gehaalde_vakjes g on g.speler_id = s.id and g.vak = p_vak
    where p_klas is null or s.klas = p_klas
    group by s.id
  )
  select row_number() over (order by vakjes desc, laatst asc), naam, klas, vakjes, id = public.huidige_speler()
  from stand
  order by 1
  limit 100;
$$;

-- Wie mag welk loket gebruiken
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.maak_speler(text, text, text) to authenticated;
grant execute on function public.log_in(text, text)             to authenticated;
grant execute on function public.log_uit()                      to authenticated;
grant execute on function public.mijn_speler()                  to authenticated;
grant execute on function public.mijn_vakjes(text)              to authenticated;
grant execute on function public.meld_vakje(text, text)         to authenticated;
grant execute on function public.klassement(text, text)         to anon, authenticated;

-- ---------- De vakjes van elk vak ----------
-- (gemaakt met: node scripts/vakjes-sql.mjs)
insert into public.vakjes (vak, vakje) values
  ('kwa', 'h1-v1'),
  ('kwa', 'h1-v2'),
  ('kwa', 'h1-v3'),
  ('kwa', 'h1-v4'),
  ('kwa', 'h2-v1'),
  ('kwa', 'h2-v2'),
  ('kwa', 'h2-v3'),
  ('kwa', 'h2-v4'),
  ('kwa', 'h2-v5'),
  ('kwa', 'h2-v6'),
  ('kwa', 'h2-v7'),
  ('kwa', 'h3-v1'),
  ('kwa', 'h3-v2'),
  ('kwa', 'h3-v3'),
  ('kwa', 'h3-v4'),
  ('kwa', 'h3-v5'),
  ('kwa', 'h3-v6'),
  ('kwa', 'h4-v1'),
  ('kwa', 'h4-v2'),
  ('kwa', 'h4-v3'),
  ('kwa', 'h4-v4'),
  ('kwa', 'h5-v1'),
  ('kwa', 'h5-v2'),
  ('kwa', 'h5-v3'),
  ('kwa', 'h5-v4'),
  ('kwa', 'h5-v5'),
  ('kwa', 'h5-v6'),
  ('kwa', 'h6-v1'),
  ('kwa', 'h6-v2'),
  ('kwa', 'h6-v3'),
  ('kwa', 'h6-v4'),
  ('kwa', 'h6-v5'),
  ('kwa', 'h6-v6'),
  ('kwa', 'h6-v7'),
  ('kwa', 'h7-v1'),
  ('kwa', 'h7-v2'),
  ('kwa', 'h7-v3'),
  ('kwa', 'h7-v4'),
  ('kwa', 'h7-v5'),
  ('kwa', 'h7-v6'),
  ('ops', 'h1-v1'),
  ('ops', 'h1-v2'),
  ('ops', 'h1-v3'),
  ('ops', 'h1-v4'),
  ('ops', 'h1-v5'),
  ('ops', 'h1-v6')
on conflict do nothing;
