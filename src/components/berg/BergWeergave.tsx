"use client";
// De berg met alles eromheen: titel, voortgang en het infopaneel als je een hoofdstuk aanklikt.

import { useMemo, useState } from "react";
import type { Vak } from "@/data/vakken/types";
import { Berg3D, LAAGKLEUREN } from "./Berg3D";

export function BergWeergave({ vak }: { vak: Vak }) {
  const [gekozen, setGekozen] = useState<number | "top" | null>(null);
  const vragenPerLaag = useMemo(() => vak.lagen.map((l) => l.vragen.length), [vak]);
  const totaal = vragenPerLaag.reduce((a, b) => a + b, 0);
  const voortgang = 0; // komt later uit je opgeslagen resultaten

  return (
    <div className="relative h-full w-full">
      <Berg3D
        vragenPerLaag={vragenPerLaag}
        voortgang={voortgang}
        gekozenLaag={gekozen}
        onKiesLaag={setGekozen}
      />

      {/* Titelkaartje linksboven */}
      <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-slate-900/80 px-4 py-3 text-white backdrop-blur sm:left-5 sm:top-5">
        <p className="text-xs uppercase tracking-wider text-sky-200">{vak.afkorting}</p>
        <h1 className="text-lg font-semibold leading-tight sm:text-xl">{vak.vak}</h1>
        <p className="mt-1 text-sm text-slate-300">
          {voortgang}/{totaal} vakjes · {vak.lagen.length} hoofdstukken
        </p>
      </div>

      {/* Hint */}
      {gekozen === null && (
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/70 px-4 py-2 text-center text-sm text-white">
          Sleep om te draaien · tik op een vakje
        </p>
      )}

      {/* Infopaneel */}
      {gekozen !== null && (
        <InfoPaneel vak={vak} gekozen={gekozen} onSluit={() => setGekozen(null)} />
      )}
    </div>
  );
}

function InfoPaneel({ vak, gekozen, onSluit }: { vak: Vak; gekozen: number | "top"; onSluit: () => void }) {
  const isTop = gekozen === "top";
  const laag = isTop ? null : vak.lagen[gekozen];
  const kleur = isTop ? "#1f3b57" : LAAGKLEUREN[gekozen % LAAGKLEUREN.length];
  const vragen = isTop ? vak.eindcasus.vragen : laag!.vragen;
  const mc = vragen.filter((v) => v.type === "mc").length;
  const casus = vragen.length - mc;

  return (
    <div className="absolute inset-x-3 bottom-3 max-h-[55%] overflow-y-auto rounded-2xl bg-white/95 p-5 shadow-xl backdrop-blur sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-md px-2 py-0.5 text-sm font-semibold text-white" style={{ background: kleur }}>
          {isTop ? "Top" : `H${laag!.nr}`}
        </span>
        <button onClick={onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>
      <h2 className="mt-2 text-xl font-semibold text-slate-900">{isTop ? vak.top.naam : laag!.titel}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {isTop ? `${vak.top.beschrijving} ${vak.eindcasus.casus}` : laag!.samenvatting}
      </p>
      <p className="mt-3 text-sm font-medium text-slate-800">
        {vragen.length} vragen · {mc} meerkeuze · {casus} casus
      </p>
      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
        Proefversie: vragen beantwoorden komt in de volgende stap.
      </p>
    </div>
  );
}
