"use client";
// Onthoudt je voortgang in het geheugen van je browser ("localStorage"):
// - welke vakjes je al gehaald hebt (de pion klimt); oude voortgang bevat hier vraag-id's, zie pot.ts;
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

  // Rondje van een vakje af: de pion klimt
  const markeerVakje = useCallback(
    (vakjeId: string) => {
      const alle = lees<string[]>(localStorage.getItem(sleutel), []);
      if (alle.includes(vakjeId)) return;
      localStorage.setItem(sleutel, JSON.stringify([...alle, vakjeId]));
      seintje();
    },
    [sleutel],
  );

  const reset = useCallback(() => {
    localStorage.removeItem(sleutel);
    localStorage.removeItem(dagenSleutel);
    seintje();
  }, [sleutel, dagenSleutel]);

  return { gehaald, dagen, markeerGoed, markeerVakje, reset };
}
