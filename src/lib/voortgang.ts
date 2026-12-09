"use client";
// Onthoudt je voortgang in het geheugen van je browser ("localStorage"):
// - welke vragen je al goed hebt (de pion klimt);
// - op welke dagen je elke vraag goed had (voor herhaling, zie herhaling.ts).
// Later, als er accounts zijn, verhuist dit naar de database (Supabase).

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { vandaag } from "./herhaling";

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

export function useVoortgang(vakCode: string) {
  const sleutel = `studie-eilanden:${vakCode}:v1`;
  const dagenSleutel = `studie-eilanden:${vakCode}:dagen:v1`;

  // De opgeslagen tekst lezen (op de server bestaat localStorage niet: dan "leeg")
  const ruw = useSyncExternalStore(abonneer, () => localStorage.getItem(sleutel), () => null);
  const ruwDagen = useSyncExternalStore(abonneer, () => localStorage.getItem(dagenSleutel), () => null);

  const gehaald = useMemo(() => new Set<string>(lees<string[]>(ruw, [])), [ruw]);
  const dagen = useMemo(() => lees<Dagen>(ruwDagen, {}), [ruwDagen]);

  const seintje = () => window.dispatchEvent(new Event(SEINTJE));

  // Vandaag toevoegen aan de goede dagen van een vraag (één keer per dag)
  const noteerDag = useCallback(
    (vraagId: string) => {
      const nu = vandaag();
      const lijst = dagen[vraagId] ?? [];
      if (lijst.includes(nu)) return;
      localStorage.setItem(dagenSleutel, JSON.stringify({ ...dagen, [vraagId]: [...lijst, nu] }));
    },
    [dagen, dagenSleutel],
  );

  // Nieuw vakje goed: de pion klimt
  const markeerGehaald = useCallback(
    (vraagId: string) => {
      localStorage.setItem(sleutel, JSON.stringify([...new Set(gehaald).add(vraagId)]));
      noteerDag(vraagId);
      seintje();
    },
    [gehaald, noteerDag, sleutel],
  );

  // Herhaalvraag goed: alleen de datum noteren
  const markeerHerhaald = useCallback(
    (vraagId: string) => {
      noteerDag(vraagId);
      seintje();
    },
    [noteerDag],
  );

  const reset = useCallback(() => {
    localStorage.removeItem(sleutel);
    localStorage.removeItem(dagenSleutel);
    seintje();
  }, [sleutel, dagenSleutel]);

  return { gehaald, dagen, markeerGehaald, markeerHerhaald, reset };
}
