"use client";
// Knoppen bovenin om een vak te kiezen (KWA, OPS, ...). Toont de berg van het gekozen vak.
// De browser onthoudt je laatste keuze, zodat je de volgende keer meteen bij dat vak bent.

import { useSyncExternalStore } from "react";
import type { Boek, Vak } from "@/data/vakken/types";
import { BergWeergave } from "./BergWeergave";

const OPGESLAGEN = "studie-eilanden:vak";
const WISSEL = "studie-eilanden:vak-gewisseld"; // eigen seintje als je een ander vak kiest

function luister(seintje: () => void) {
  window.addEventListener(WISSEL, seintje);
  return () => window.removeEventListener(WISSEL, seintje);
}

export function VakKiezer({ vakken, boeken }: { vakken: Vak[]; boeken: Record<string, Boek> }) {
  // Welk vak gekozen is: uit het browsergeheugen (op de server nog niet bekend: dan het eerste vak)
  const opgeslagen = useSyncExternalStore(luister, () => localStorage.getItem(OPGESLAGEN), () => null);
  const vak = vakken.find((v) => v.afkorting.toLowerCase() === opgeslagen) ?? vakken[0];
  const code = vak.afkorting.toLowerCase();

  const kies = (nieuw: string) => {
    localStorage.setItem(OPGESLAGEN, nieuw);
    window.dispatchEvent(new Event(WISSEL));
  };

  return (
    <div className="relative h-full w-full">
      {/* key = vakcode: bij een ander vak begint de berg helemaal opnieuw (geen oude rondjes) */}
      <BergWeergave key={code} vak={vak} boek={boeken[code]} />

      <nav className="absolute left-1/2 top-3 flex -translate-x-1/2 gap-1 rounded-xl bg-slate-900/80 p-1 backdrop-blur sm:top-5">
        {vakken.map((v) => {
          const c = v.afkorting.toLowerCase();
          const actief = c === code;
          return (
            <button
              key={c}
              onClick={() => kies(c)}
              title={v.vak}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                actief ? "bg-white text-slate-900" : "text-slate-200 hover:bg-white/15"
              }`}
            >
              {v.afkorting}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
