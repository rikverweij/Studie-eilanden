-- Punten per hoofdstuk (draai dit NA klassement.sql, één keer, in de SQL Editor van Supabase).
-- Daarna ook de uitvoer van: node scripts/vakjes-sql.mjs   (die zet alle vragen in de tabel "vragen").
--
-- Spelregels:
-- - Een vraag is 1, 2 of 3 punten waard (= zijn niveau).
-- - Alleen je ALLEREERSTE poging bij een vraag telt. Later goed maken levert niets meer op.
-- - Deels goed (koppelen, volgorde, meerdere goed, casus-checklist) = deel van de punten, afgerond op een halve.
-- - Reeksbonus: elke 5 vragen op rij helemaal goed (in hetzelfde vak) = +0,5.

create table if not exists public.vragen (
  vak    text not null,
  vraag  text not null,
  laag   text not null,
  waarde smallint not null default 1 check (waarde between 1 and 3),
  primary key (vak, vraag)
);

create table if not exists public.pogingen (
  speler_id uuid not null references public.spelers on delete cascade,
  vak       text not null,
  vraag     text not null,
  punten    numeric(3,1) not null,
  vol       boolean not null,              -- helemaal goed? (voor de reeksbonus)
  bonus     numeric(3,1) not null default 0,
  op        timestamptz not null default now(),
  primary key (speler_id, vak, vraag),
  foreign key (vak, vraag) references public.vragen (vak, vraag) on delete cascade
);
create index if not exists pogingen_vak on public.pogingen (vak);
create index if not exists pogingen_tijd on public.pogingen (speler_id, op);

-- Op slot, net als de andere tabellen: alleen via de functies hieronder
alter table public.vragen   enable row level security;
alter table public.pogingen enable row level security;
revoke all on public.vragen, public.pogingen from anon, authenticated;

-- Welke vragen van dit vak heb ik al eens geprobeerd? (die leveren geen punten meer op)
create or replace function public.mijn_pogingen(p_vak text) returns setof text
language sql stable security definer set search_path = '' as $$
  select vraag from public.pogingen where speler_id = public.huidige_speler() and vak = p_vak;
$$;

-- Een eerste poging melden. p_deel = hoeveel goed, van 0 tot 1.
-- Antwoord: ok | al | te_snel | ongeldig | geen_speler
create or replace function public.meld_poging(p_vak text, p_vraag text, p_deel numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_speler uuid := public.huidige_speler();
  v_waarde smallint;
  v_deel   numeric := least(greatest(coalesce(p_deel, 0), 0), 1);
  v_vol    boolean;
  v_reeks  bigint;
begin
  if v_speler is null then return 'geen_speler'; end if;
  select waarde into v_waarde from public.vragen where vak = p_vak and vraag = p_vraag;
  if v_waarde is null then return 'ongeldig'; end if;
  if exists (select 1 from public.pogingen where speler_id = v_speler and vak = p_vak and vraag = p_vraag) then
    return 'al';
  end if;
  -- Hooguit 12 vragen per minuut: sneller kan een mens niet eerlijk lezen en antwoorden
  if (select count(*) from public.pogingen where speler_id = v_speler and op > now() - interval '1 minute') >= 12 then
    return 'te_snel';
  end if;

  v_vol := v_deel = 1;
  -- Reeks: hoeveel vragen op rij helemaal goed sinds je laatste niet-helemaal-goede (in dit vak)?
  if v_vol then
    select count(*) + 1 into v_reeks from public.pogingen
    where speler_id = v_speler and vak = p_vak and vol
      and op > coalesce((select max(op) from public.pogingen where speler_id = v_speler and vak = p_vak and not vol), '-infinity');
  end if;

  insert into public.pogingen (speler_id, vak, vraag, punten, vol, bonus)
  values (v_speler, p_vak, p_vraag, round(v_deel * v_waarde * 2) / 2, v_vol,
          case when v_vol and v_reeks % 5 = 0 then 0.5 else 0 end);
  return 'ok';
end;
$$;

-- Ranglijst van één hoofdstuk: wie heeft de meeste punten? Bij gelijkspel wie er het eerst was.
create or replace function public.klassement_hoofdstuk(p_vak text, p_laag text, p_klas text default null)
returns table (plek bigint, naam text, klas text, punten numeric, ik boolean)
language sql stable security definer set search_path = '' as $$
  with stand as (
    select s.id, s.naam, s.klas, sum(p.punten + p.bonus) as punten, max(p.op) as laatst
    from public.spelers s
    join public.pogingen p on p.speler_id = s.id and p.vak = p_vak
    join public.vragen v on v.vak = p.vak and v.vraag = p.vraag and v.laag = p_laag
    where p_klas is null or s.klas = p_klas
    group by s.id
  )
  select row_number() over (order by punten desc, laatst asc), naam, klas, punten, id = public.huidige_speler()
  from stand
  where punten > 0
  order by 1
  limit 100;
$$;

-- Wie mag welk loket gebruiken
revoke execute on function public.mijn_pogingen(text)                    from public, anon, authenticated;
revoke execute on function public.meld_poging(text, text, numeric)       from public, anon, authenticated;
revoke execute on function public.klassement_hoofdstuk(text, text, text) from public, anon, authenticated;
grant execute on function public.mijn_pogingen(text)                     to authenticated;
grant execute on function public.meld_poging(text, text, numeric)        to authenticated;
grant execute on function public.klassement_hoofdstuk(text, text, text)  to anon, authenticated;
