"use client";
// Onthoudt je voortgang in het geheugen van je browser ("localStorage"):
// - welke vakjes je al gehaald hebt (de pion klimt); oude voortgang bevat hier vraag-id's, zie pot.ts;
// - op welke dagen je elke vraag goed had (voor herhaling, zie herhaling.ts).
// Doe je mee aan het klassement (ingelogd), dan komen je gehaalde vakjes van de server (Supabase),
// zodat je voortgang op elke laptop terugkomt en niemand zijn score kan vervalsen.

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { vandaag } from "./herhaling";
import { useSpeler } from "./speler";
import { supabase } from "./supabase";

const SEINTJE = "studie-eilanden-voortgang";

// React laten "luisteren" naar veranderingen in de opslag
function abonneer(bijWijziging: () => void) {
  window.addEventListener(SEINTJE, bijWijziging);
  window.addEventListener("storage", bijWijziging); // ook als een ander tabblad iets wijzigt
  return () => {
    window.removeEventListener(SEINTJE, bijWijziging);
    window.removeEventListener("storage", bijWijziging);
  };
}

// Tekst uit de opslag veilig omzetten; kapotte opslag = gewoon leeg beginnen
function lees<T>(ruw: string | null, leeg: T): T {
  try {
    return ruw ? (JSON.parse(ruw) as T) : leeg;
  } catch {
    return leeg;
  }
}

export type Dagen = Record<string, string[]>; // vraag-id -> datums waarop hij goed was

const seintje = () => window.dispatchEvent(new Event(SEINTJE));

// ---------- Met klassement: de server is de baas over je gehaalde vakjes ----------
// "speler"-sleutel = kopie van wat de server weet; "wacht"-sleutel = net gehaald, nog niet gemeld.

// Twee soorten wat je meldt: gehaalde vakjes (hoe hoog je pion staat) en eerste pogingen (punten per hoofdstuk).
// Een poging staat in de wachtrij als "vraag-id|deel goed", bijv. "h2-3|0.5"; de server onthoudt alleen het vraag-id.
type Soort = { naam: string; ophalen: string; melden: string; wachten: number; args: (item: string) => Record<string, unknown> };
const VAKJES: Soort = { naam: "", ophalen: "mijn_vakjes", melden: "meld_vakje", wachten: 16_000, args: (item) => ({ p_vakje: item }) };
const POGINGEN: Soort = {
  naam: "pogingen:",
  ophalen: "mijn_pogingen",
  melden: "meld_poging",
  wachten: 10_000,
  args: (item) => ({ p_vraag: item.split("|")[0], p_deel: Number(item.split("|")[1]) }),
};
const idVan = (item: string) => item.split("|")[0];

const spelerSleutel = (vak: string, s: Soort = VAKJES) => `studie-eilanden:${vak}:${s.naam}speler:v1`;
const wachtSleutel = (vak: string, s: Soort = VAKJES) => `studie-eilanden:${vak}:${s.naam}wacht:v1`;
const bezig = new Set<string>(); // wachtrijen die nu verstuurd worden

// Haal je voortgang van de server (bijv. op een andere laptop) en meld wat nog wacht
async function synchroniseer(vak: string, s: Soort) {
  if (!supabase) return;
  const { data, error } = await supabase.rpc(s.ophalen, { p_vak: vak });
  if (error || !Array.isArray(data)) return;
  localStorage.setItem(spelerSleutel(vak, s), JSON.stringify(data));
  seintje();
  await stuurWachtrij(vak, s);
}

// Meld wat in de wachtrij staat, één voor één. De server laat niet te veel tegelijk toe ("te_snel").
async function stuurWachtrij(vak: string, s: Soort) {
  const rij = wachtSleutel(vak, s);
  if (!supabase || bezig.has(rij)) return;
  bezig.add(rij);
  try {
    for (;;) {
      const wacht = lees<string[]>(localStorage.getItem(rij), []);
      if (wacht.length === 0) return;
      const item = wacht[0];
      const { data, error } = await supabase.rpc(s.melden, { p_vak: vak, ...s.args(item) });
      if (error || data === "geen_speler") return; // later opnieuw (bij het volgende bezoek)
      if (data === "te_snel") {
        setTimeout(() => stuurWachtrij(vak, s), s.wachten);
        return;
      }
      // ok / al = de server heeft hem; ongeldig = bestaat niet (meer): weggooien
      const rest = lees<string[]>(localStorage.getItem(rij), []).filter((v) => v !== item);
      localStorage.setItem(rij, JSON.stringify(rest));
      if (data !== "ongeldig") {
        const server = lees<string[]>(localStorage.getItem(spelerSleutel(vak, s)), []);
        if (!server.includes(idVan(item))) localStorage.setItem(spelerSleutel(vak, s), JSON.stringify([...server, idVan(item)]));
      }
      seintje();
    }
  } finally {
    bezig.delete(rij);
  }
}

// Zet iets in de wachtrij (als de server het nog niet heeft) en stuur hem op
function zetInRij(vak: string, s: Soort, item: string) {
  const server = lees<string[]>(localStorage.getItem(spelerSleutel(vak, s)), []);
  const wacht = lees<string[]>(localStorage.getItem(wachtSleutel(vak, s)), []);
  if (server.includes(idVan(item)) || wacht.some((w) => idVan(w) === idVan(item))) return;
  localStorage.setItem(wachtSleutel(vak, s), JSON.stringify([...wacht, item]));
  seintje();
  stuurWachtrij(vak, s);
}

export function useVoortgang(vakCode: string) {
  const speler = useSpeler();
  const ingelogd = speler.status === "in";
  // Ingelogd: je voortgang van de server. Niet ingelogd: het kladblokje van deze browser.
  const sleutel = ingelogd ? spelerSleutel(vakCode) : `studie-eilanden:${vakCode}:v1`;
  const dagenSleutel = `studie-eilanden:${vakCode}:dagen:v1`;

  // De opgeslagen tekst lezen (op de server bestaat localStorage niet: dan "leeg")
  const ruw = useSyncExternalStore(abonneer, () => localStorage.getItem(sleutel), () => null);
  const ruwWacht = useSyncExternalStore(abonneer, () => (ingelogd ? localStorage.getItem(wachtSleutel(vakCode)) : null), () => null);
  const ruwDagen = useSyncExternalStore(abonneer, () => localStorage.getItem(dagenSleutel), () => null);

  const gehaald = useMemo(
    () => new Set<string>([...lees<string[]>(ruw, []), ...lees<string[]>(ruwWacht, [])]),
    [ruw, ruwWacht],
  );
  const dagen = useMemo(() => lees<Dagen>(ruwDagen, {}), [ruwDagen]);

  // Net ingelogd (of de pagina geopend terwijl je ingelogd bent): voortgang ophalen
  useEffect(() => {
    if (!ingelogd) return;
    synchroniseer(vakCode, VAKJES);
    synchroniseer(vakCode, POGINGEN);
  }, [ingelogd, vakCode]);

  // Vraag goed: vandaag toevoegen aan de goede dagen van die vraag (één keer per dag).
  // We lezen de opslag hier vers, zodat twee keer kort na elkaar opslaan elkaar niet overschrijft.
  const markeerGoed = useCallback(
    (vraagId: string) => {
      const nu = vandaag();
      const alle = lees<Dagen>(localStorage.getItem(dagenSleutel), {});
      const lijst = alle[vraagId] ?? [];
      if (lijst.includes(nu)) return;
      localStorage.setItem(dagenSleutel, JSON.stringify({ ...alle, [vraagId]: [...lijst, nu] }));
      seintje();
    },
    [dagenSleutel],
  );

  // Eerste poging bij een vraag: naar de server voor de punten (alleen als je meedoet aan het klassement).
  // "deel" = hoeveel goed, van 0 tot 1. Had je deze vraag al eens geprobeerd, dan gebeurt er niets.
  const meldPoging = useCallback(
    (vraagId: string, deel: number) => {
      if (ingelogd) zetInRij(vakCode, POGINGEN, `${vraagId}|${Math.round(deel * 100) / 100}`);
    },
    [ingelogd, vakCode],
  );

  // Rondje van een vakje af: de pion klimt
  const markeerVakje = useCallback(
    (vakjeId: string) => {
      const alle = lees<string[]>(localStorage.getItem(sleutel), []);
      if (alle.includes(vakjeId)) return;
      if (ingelogd) {
        // In de wachtrij zetten en naar de server sturen (die telt je score)
        zetInRij(vakCode, VAKJES, vakjeId);
        return;
      }
      localStorage.setItem(sleutel, JSON.stringify([...alle, vakjeId]));
      seintje();
    },
    [sleutel, ingelogd, vakCode],
  );

  const reset = useCallback(() => {
    localStorage.removeItem(sleutel);
    localStorage.removeItem(dagenSleutel);
    seintje();
  }, [sleutel, dagenSleutel]);

  return { gehaald, dagen, markeerGoed, markeerVakje, meldPoging, reset, ingelogd };
}
