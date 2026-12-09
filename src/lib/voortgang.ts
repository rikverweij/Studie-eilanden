"use client";
// Onthoudt welke vragen je al goed hebt, in het geheugen van je browser ("localStorage").
// Later, als er accounts zijn, verhuist dit naar de database (Supabase).

import { useCallback, useMemo, useSyncExternalStore } from "react";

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

export function useVoortgang(vakCode: string) {
  const sleutel = `studie-eilanden:${vakCode}:v1`;

  // De opgeslagen tekst lezen (op de server bestaat localStorage niet: dan "leeg")
  const ruw = useSyncExternalStore(
    abonneer,
    () => localStorage.getItem(sleutel),
    () => null,
  );

  const gehaald = useMemo(() => {
    try {
      return new Set<string>(ruw ? (JSON.parse(ruw) as string[]) : []);
    } catch {
      return new Set<string>(); // kapotte opslag: gewoon opnieuw beginnen
    }
  }, [ruw]);

  const bewaar = useCallback(
    (nieuw: Set<string>) => {
      localStorage.setItem(sleutel, JSON.stringify([...nieuw]));
      window.dispatchEvent(new Event(SEINTJE));
    },
    [sleutel],
  );

  const markeerGehaald = useCallback(
    (vraagId: string) => bewaar(new Set(gehaald).add(vraagId)),
    [bewaar, gehaald],
  );

  const reset = useCallback(() => bewaar(new Set()), [bewaar]);

  return { gehaald, markeerGehaald, reset };
}
