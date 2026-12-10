"use client";
// De berg met alles eromheen: titel, voortgang, de vraagkaart en het infopaneel van de top.

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Boek, Vak, Vraag } from "@/data/vakken/types";
import { useVoortgang } from "@/lib/voortgang";
import { moetHerhalen, vandaag } from "@/lib/herhaling";
import { aantalVakjes, laagBeklommen, trekRondje, vakjeId, vakjesGehaald, VRAGEN_PER_RONDJE } from "@/lib/pot";
import { Berg3D, LAAGKLEUREN } from "./Berg3D";
import { VraagKaart } from "./VraagKaart";
import { OefenScherm, type Vorm } from "../oefenen/OefenScherm";
import { uitloggen, useSpeler } from "@/lib/speler";
import { AanmeldScherm } from "../klassement/AanmeldScherm";
import { KlassementPaneel } from "../klassement/KlassementPaneel";
import { MiniKlassement } from "../klassement/MiniKlassement";

const geenAbonnement = () => () => {};
// Heeft deze browser het aanmeldscherm al eens weggeklikt? Dan niet steeds opnieuw tonen.
const AANMELD_OVERGESLAGEN = "studie-eilanden:aanmelden-overgeslagen";

// Na hoeveel nieuwe vakjes er (als het kan) een herhaalrondje tussendoor komt
const HERHAAL_ELKE = 2;

// Een vraag in een rondje, met het hoofdstuk (laag) waar hij uit komt
type RondjeVraag = { vraag: Vraag; laag: number };

// Wat er geopend is: een rondje van een vakje, een herhaalrondje, de top, of een melding.
// "nr" = bij welke vraag van het rondje je bent.
type Gekozen =
  | { soort: "vakje"; index: number; vragen: RondjeVraag[]; nr: number }
  | { soort: "herhaal"; vragen: RondjeVraag[]; nr: number }
  | { soort: "top" }
  | { soort: "tussenstand"; laag: number; verder: () => void } // na een rondje: hoe sta je ervoor in dit hoofdstuk?
  | { soort: "slot"; index: number }
  | null;

export function BergWeergave({ vak, boek }: { vak: Vak; boek?: Boek }) {
  const [gekozen, setGekozen] = useState<Gekozen>(null);
  // Het oefenscherm (flitskaarten, quiz, tentamen); "zaad" = willekeurig getal om te schudden
  const [oefenen, setOefenen] = useState<{ start: Vorm; zaad: string } | null>(null);
  const openOefenen = (start: Vorm) => setOefenen({ start, zaad: String(Math.random()) });
  const vakCode = vak.afkorting.toLowerCase();
  const { gehaald, dagen, markeerGoed, markeerVakje, meldPoging, reset, ingelogd } = useVoortgang(vakCode);
  const speler = useSpeler();
  // Aanmeldscherm: vanzelf bij het eerste bezoek, of als je op "Doe mee" klikt
  const overgeslagen = useSyncExternalStore(geenAbonnement, () => localStorage.getItem(AANMELD_OVERGESLAGEN) === "1", () => true);
  const [aanmelden, setAanmelden] = useState<boolean | null>(null); // null = nog niet zelf gekozen
  const toonAanmelden = aanmelden ?? (speler.status === "uit" && !overgeslagen);
  const sluitAanmelden = () => {
    localStorage.setItem(AANMELD_OVERGESLAGEN, "1");
    setAanmelden(false);
  };
  const [klassement, setKlassement] = useState(false);
  const [teller, setTeller] = useState(0); // nieuwe vakjes sinds de laatste herhaling
  const recent = useRef(new Set<string>()); // vragen die je deze sessie al kreeg (liever niet meteen weer)
  const fout = useRef(new Set<string>()); // vragen die je in dit rondje eerst fout had
  // De datum van vandaag pas in de browser lezen (op de server is er nog geen "vandaag" van de bezoeker)
  const nu = useSyncExternalStore(geenAbonnement, vandaag, () => null);

  // Het pad: per laag een vast aantal vakjes (laag 1, laag 2, ...). Elk vakje trekt een rondje uit de pot.
  const pad = useMemo(
    () => vak.lagen.flatMap((laag, l) => Array.from({ length: aantalVakjes(laag) }, (_, k) => ({ laag: l, k }))),
    [vak],
  );
  const vakjesPerLaag = useMemo(() => vak.lagen.map(aantalVakjes), [vak]);

  const perLaag = vak.lagen.map((laag) => vakjesGehaald(laag, gehaald));
  const gehaaldLijst = perLaag.flat();
  // De pion staat op het eerste vakje dat je nog niet gehaald hebt
  const eersteOpen = gehaaldLijst.indexOf(false);
  const pionIndex = eersteOpen === -1 ? pad.length - 1 : eersteOpen;
  const aantalGehaald = gehaaldLijst.filter(Boolean).length;
  const alles = eersteOpen === -1;

  // Vragen die je al eens goed had en die vandaag weer aan de beurt zijn (laagste hoofdstuk eerst)
  const teHerhalen: RondjeVraag[] = nu
    ? vak.lagen.flatMap((laag, l) =>
        laag.vragen
          .filter((v) => (dagen[v.id]?.length ?? 0) > 0 && moetHerhalen(dagen[v.id], nu))
          .map((vraag) => ({ vraag, laag: l })),
      )
    : [];
  const beklommen = vak.lagen.map((laag, l) => laagBeklommen(laag, perLaag[l], dagen));
  const aantalBeklommen = beklommen.filter(Boolean).length;
  const potTotaal = vak.lagen.reduce((som, laag) => som + laag.vragen.length, 0);
  const potGeoefend = vak.lagen.reduce((som, laag) => som + laag.vragen.filter((v) => dagen[v.id]?.length).length, 0);

  function startVakje(index: number) {
    const { laag, k } = pad[index];
    const vragen = trekRondje(vak.lagen[laag], k, dagen, recent.current);
    if (vragen.length === 0) return;
    vragen.forEach((v) => recent.current.add(v.id));
    fout.current.clear();
    setGekozen({ soort: "vakje", index, vragen: vragen.map((vraag) => ({ vraag, laag })), nr: 0 });
  }

  function startHerhaal(lijst: RondjeVraag[]) {
    fout.current.clear();
    setGekozen({ soort: "herhaal", vragen: lijst.slice(0, VRAGEN_PER_RONDJE), nr: 0 });
  }

  function kiesVakje(index: number) {
    // Je mag vakjes opnieuw spelen die je al had, en het vakje waar je pion staat.
    // Verder vooruit springen mag niet: eerst klimmen!
    if (index <= pionIndex || gehaaldLijst[index]) startVakje(index);
    else setGekozen({ soort: "slot", index });
  }

  // Kies wat er na een rondje komt: een herhaalrondje of het volgende nieuwe vakje.
  // "netVragen" en "netVakje" = wat je net af had (de opslag is in deze klik nog niet bijgewerkt).
  function gaVerder(nieuweTeller: number, netVragen: string[] = [], netVakje = -1, opnieuw = false) {
    // Een oud vakje opnieuw gespeeld? Dan door met het volgende vakje van datzelfde hoofdstuk,
    // zonder terug te springen naar je pion. Hoofdstuk klaar = terug naar de berg.
    if (opnieuw) {
      const volgend = netVakje + 1;
      if (volgend < pad.length && pad[volgend].laag === pad[netVakje].laag && gehaaldLijst[volgend]) startVakje(volgend);
      else setGekozen(null);
      return;
    }
    const herhaal = teHerhalen.filter((h) => !netVragen.includes(h.vraag.id));
    const open = gehaaldLijst.findIndex((g, i) => !g && i !== netVakje);
    if (herhaal.length > 0 && (nieuweTeller >= HERHAAL_ELKE || open === -1)) {
      setTeller(0);
      startHerhaal(herhaal);
    } else {
      setTeller(nieuweTeller);
      if (open === -1) setGekozen(null);
      else startVakje(open);
    }
  }

  // Vraag goed: noteer hem (alleen als hij de eerste keer goed was) en ga naar de volgende vraag van het rondje
  function volgende() {
    if (gekozen?.soort !== "vakje" && gekozen?.soort !== "herhaal") return;
    const huidig = gekozen.vragen[gekozen.nr];
    if (!fout.current.has(huidig.vraag.id)) markeerGoed(huidig.vraag.id);
    if (gekozen.nr + 1 < gekozen.vragen.length) {
      setGekozen({ ...gekozen, nr: gekozen.nr + 1 });
      return;
    }
    const ids = gekozen.vragen.map((v) => v.vraag.id);
    if (gekozen.soort === "vakje") {
      const { laag, k } = pad[gekozen.index];
      const opnieuw = gehaaldLijst[gekozen.index]; // had je dit vakje al?
      markeerVakje(vakjeId(vak.lagen[laag], k));
      const verder = () => gaVerder(opnieuw ? teller : teller + 1, ids, gekozen.index, opnieuw);
      // Doe je mee aan het klassement? Dan eerst de tussenstand van dit hoofdstuk
      if (ingelogd) setGekozen({ soort: "tussenstand", laag, verder });
      else verder();
    } else {
      gaVerder(0, ids);
    }
  }

  const rondje = gekozen?.soort === "vakje" || gekozen?.soort === "herhaal" ? gekozen : null;
  const huidig = rondje ? rondje.vragen[rondje.nr] : null;
  const laatsteVraag = rondje ? rondje.nr + 1 === rondje.vragen.length : false;
  const gekozenLaag = huidig ? huidig.laag : gekozen?.soort === "top" ? "top" : null;

  return (
    <div className="relative h-full w-full">
      <Berg3D
        vragenPerLaag={vakjesPerLaag}
        gehaald={gehaaldLijst}
        beklommen={beklommen}
        pionIndex={pionIndex}
        gekozenLaag={gekozenLaag}
        onKiesVakje={kiesVakje}
        onKiesTop={() => setGekozen({ soort: "top" })}
        vakCode={vakCode}
      />

      {/* Titelkaartje linksboven */}
      <div className="absolute left-3 top-3 rounded-xl bg-slate-900/80 px-4 py-3 text-white backdrop-blur sm:left-5 sm:top-5">
        <p className="text-xs uppercase tracking-wider text-sky-200">{vak.afkorting}</p>
        <h1 className="text-lg font-semibold leading-tight sm:text-xl">{vak.vak}</h1>
        <p className="mt-1 text-sm text-slate-300">
          {aantalGehaald}/{pad.length} vakjes · {vak.lagen.length} hoofdstukken
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(aantalGehaald / pad.length) * 100}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-slate-300">
          {potGeoefend}/{potTotaal} vragen uit de pot goed gehad
        </p>
        <p className="text-xs text-slate-300">
          {aantalBeklommen}/{vak.lagen.length} beklommen
          {teHerhalen.length > 0 && <span className="text-amber-200"> · {teHerhalen.length} te herhalen</span>}
        </p>
        {speler.status === "in" && (
          <p className="mt-2 border-t border-white/15 pt-2 text-xs text-slate-300">
            👤 {speler.naam} · {speler.klas} ·{" "}
            <button onClick={() => uitloggen()} className="underline hover:text-white">
              Uitloggen
            </button>
          </p>
        )}
        {speler.status === "uit" && (
          <button onClick={() => setAanmelden(true)} className="mt-2 block text-xs font-semibold text-amber-200 underline hover:text-white">
            🏆 Doe mee aan het klassement
          </button>
        )}
        {aantalGehaald > 0 && !ingelogd && (
          <button
            onClick={() => window.confirm("Weet je zeker dat je opnieuw wilt beginnen? Je voortgang wordt gewist.") && reset()}
            className="mt-2 text-xs text-slate-400 underline hover:text-white"
          >
            Opnieuw beginnen
          </button>
        )}
      </div>

      {/* Knop om verder te spelen */}
      {gekozen === null && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
          <div className="flex gap-2">
            {!alles && (
              <button
                onClick={() => gaVerder(teller)}
                className="rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900 shadow-lg hover:bg-slate-100"
              >
                {aantalGehaald === 0 ? "Begin met klimmen" : "Verder klimmen"}
              </button>
            )}
            {alles && teHerhalen.length > 0 && (
              <button
                onClick={() => startHerhaal(teHerhalen)}
                className="rounded-full bg-amber-300 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg hover:bg-amber-200"
              >
                Herhalen ({teHerhalen.length})
              </button>
            )}
            <button
              onClick={() => openOefenen("flits")}
              className="rounded-full bg-sky-200 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg hover:bg-sky-100"
            >
              🃏 Oefenen
            </button>
            {(speler.status === "in" || speler.status === "uit") && (
              <button
                onClick={() => setKlassement(true)}
                className="rounded-full bg-amber-300 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg hover:bg-amber-200"
              >
                🏆 Klassement
              </button>
            )}
            {alles && (
              <button
                onClick={() => setGekozen({ soort: "top" })}
                className="rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900 shadow-lg hover:bg-slate-100"
              >
                Naar de top
              </button>
            )}
          </div>
          <p className="pointer-events-none rounded-full bg-slate-900/60 px-3 py-1 text-xs text-white">
            Sleep om te draaien · tik op een vakje
          </p>
        </div>
      )}

      {gekozen?.soort === "tussenstand" && (
        <MiniKlassement
          vakCode={vakCode}
          laag={{
            id: vak.lagen[gekozen.laag].id,
            nr: vak.lagen[gekozen.laag].nr,
            titel: vak.lagen[gekozen.laag].titel,
            max: vak.lagen[gekozen.laag].vragen.reduce((som, v) => som + (v.niveau ?? 1), 0),
          }}
          kleur={LAAGKLEUREN[gekozen.laag % LAAGKLEUREN.length]}
          onVerder={gekozen.verder}
          onSluit={() => setGekozen(null)}
        />
      )}

      {rondje && huidig && (
        <VraagKaart
          vraag={huidig.vraag}
          kop={`${rondje.soort === "herhaal" ? "Herhaling · " : ""}H${huidig.laag + 1} · ${vak.lagen[huidig.laag].titel} · ${rondje.nr + 1}/${rondje.vragen.length}`}
          kleur={LAAGKLEUREN[huidig.laag % LAAGKLEUREN.length]}
          goedTekst={
            !laatsteVraag
              ? "Goed! Op naar de volgende vraag."
              : rondje.soort === "vakje"
                ? "Goed! Rondje klaar: je pion klimt een vakje."
                : "Goed, dit weet je nog! Deze vragen komen later nog eens terug."
          }
          onGoed={volgende}
          onFout={() => fout.current.add(huidig.vraag.id)}
          onPoging={(deel) => meldPoging(huidig.vraag.id, deel)}
          vak={vak.vak}
          onSluit={() => setGekozen(null)}
        />
      )}

      {gekozen?.soort === "slot" && (
        <Melding
          kop="Nog op slot"
          tekst={`Dit vakje ligt hoger op de berg. Klim eerst verder: je pion staat op vakje ${pionIndex + 1}.`}
          knop="Naar mijn pion"
          onKnop={() => kiesVakje(pionIndex)}
          onSluit={() => setGekozen(null)}
        />
      )}

      {gekozen?.soort === "top" && <TopPaneel vak={vak} open={alles} onSluit={() => setGekozen(null)} />}

      {klassement && gekozen === null && (
        <KlassementPaneel
          vakCode={vakCode}
          vakNaam={vak.vak}
          totaal={pad.length}
          hoofdstukken={vak.lagen.map((laag) => ({ id: laag.id, nr: laag.nr, max: laag.vragen.reduce((som, v) => som + (v.niveau ?? 1), 0) }))}
          mijnKlas={speler.status === "in" ? speler.klas : null}
          onSluit={() => setKlassement(false)}
        />
      )}

      {toonAanmelden && <AanmeldScherm onSluit={sluitAanmelden} />}

      {oefenen && (
        <OefenScherm vak={vak} boek={boek} start={oefenen.start} zaad={oefenen.zaad} markeerGoed={markeerGoed} meldPoging={meldPoging} onSluit={() => setOefenen(null)} />
      )}
    </div>
  );
}

function Melding(props: { kop: string; tekst: string; knop: string; onKnop: () => void; onSluit: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]">
      <div className="flex items-start justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{props.kop}</h2>
        <button onClick={props.onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>
      <p className="mt-2 text-sm text-slate-600">{props.tekst}</p>
      <button onClick={props.onKnop} className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
        {props.knop}
      </button>
    </div>
  );
}

function TopPaneel({ vak, open, onSluit }: { vak: Vak; open: boolean; onSluit: () => void }) {
  const [index, setIndex] = useState<number | null>(null);
  const vragen: Vraag[] = vak.eindcasus.vragen;

  if (index !== null) {
    return (
      <VraagKaart
        vraag={vragen[index]}
        kop={`Top · casus ${index + 1}/${vragen.length}`}
        kleur="#1f3b57"
        vak={vak.vak}
        onGoed={() => (index + 1 < vragen.length ? setIndex(index + 1) : onSluit())}
        onSluit={onSluit}
      />
    );
  }

  return (
    <div className="absolute inset-x-3 bottom-3 max-h-[70%] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[440px]">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-md bg-[#1f3b57] px-2 py-0.5 text-sm font-semibold text-white">Top · tentamenmodus</span>
        <button onClick={onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>
      <h2 className="mt-2 text-xl font-semibold text-slate-900">{vak.eindcasus.titel}</h2>
      {open ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{vak.eindcasus.casus}</p>
          <button onClick={() => setIndex(0)} className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            Start de eindcasus ({vragen.length} vragen)
          </button>
        </>
      ) : (
        <p className="mt-2 text-sm text-slate-600">
          De top gaat open als je alle vakjes van de berg gehaald hebt. Dan wacht hier de eindcasus, zoals op het tentamen.
        </p>
      )}
    </div>
  );
}
