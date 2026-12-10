"use client";
// Het oefenscherm: dezelfde vragen als op de berg, maar dan als flitskaarten, quiz of oefententamen.
// Bovenaan kies je welke hoofdstukken je wilt oefenen.

import { useState } from "react";
import type { Boek, Vak } from "@/data/vakken/types";
import { LAAGKLEUREN } from "../berg/Berg3D";
import { Flitskaarten } from "./Flitskaarten";
import { Quiz } from "./Quiz";
import { Tentamen } from "./Tentamen";

export type Vorm = "flits" | "quiz" | "tentamen";

const VORMEN: { id: Vorm; naam: string; uitleg: string }[] = [
  { id: "flits", naam: "🃏 Flitskaarten", uitleg: "Draai om, zeg eerlijk of je het wist" },
  { id: "quiz", naam: "⚡ Quiz", uitleg: "10 snelle vragen, met een score" },
  { id: "tentamen", naam: "📝 Oefententamen", uitleg: "Open boek, casussen, met de klok" },
];

export type OefenProps = {
  vak: Vak;
  boek?: Boek;
  lagen: number[]; // gekozen hoofdstukken (0 = H1)
  zaad: string; // willekeurig getal van deze keer, om de kaarten te schudden
  markeerGoed: (vraagId: string) => void;
  meldPoging: (vraagId: string, deel: number) => void; // eerste poging, voor de punten in het klassement
};

export function OefenScherm(props: {
  vak: Vak;
  boek?: Boek;
  start: Vorm;
  zaad: string;
  markeerGoed: (vraagId: string) => void;
  meldPoging: (vraagId: string, deel: number) => void; // eerste poging, voor de punten in het klassement
  onSluit: () => void;
}) {
  const { vak } = props;
  const [vorm, setVorm] = useState<Vorm>(props.start);
  const [lagen, setLagen] = useState<number[]>(() => vak.lagen.map((_, i) => i));

  function wissel(l: number) {
    // minstens één hoofdstuk moet aan blijven
    if (lagen.includes(l)) {
      if (lagen.length > 1) setLagen(lagen.filter((x) => x !== l));
    } else setLagen([...lagen, l].sort((a, b) => a - b));
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-slate-100">
      {/* Bovenbalk: titel, tabbladen en sluiten */}
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mr-2">
          <p className="text-xs uppercase tracking-wider text-slate-500">{vak.afkorting} · oefenen</p>
          <h1 className="text-lg font-semibold leading-tight text-slate-900">{vak.vak}</h1>
        </div>
        <nav className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {VORMEN.map((v) => (
            <button
              key={v.id}
              onClick={() => setVorm(v.id)}
              title={v.uitleg}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                vorm === v.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {v.naam}
            </button>
          ))}
        </nav>
        <button onClick={props.onSluit} className="ml-auto rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          ⛰️ Terug naar de berg
        </button>
      </header>

      {/* Hoofdstukken kiezen */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-white/70 px-4 py-2 sm:px-6">
        <span className="mr-1 text-xs font-semibold text-slate-500">Hoofdstukken:</span>
        {vak.lagen.map((laag, l) => {
          const aan = lagen.includes(l);
          return (
            <button
              key={laag.id}
              onClick={() => wissel(l)}
              title={laag.titel}
              className={`rounded-md px-2 py-0.5 text-xs font-semibold transition ${aan ? "text-white" : "bg-slate-200 text-slate-500 line-through"}`}
              style={aan ? { background: LAAGKLEUREN[l % LAAGKLEUREN.length] } : undefined}
            >
              H{laag.nr} {laag.titel}
            </button>
          );
        })}
        <button onClick={() => setLagen(vak.lagen.map((_, i) => i))} className="ml-1 text-xs text-slate-500 underline hover:text-slate-800">
          alles
        </button>
      </div>

      {/* "key": bij andere hoofdstukken begint het oefenen opnieuw */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {vorm === "flits" && <Flitskaarten {...props} lagen={lagen} />}
        {vorm === "quiz" && <Quiz key={lagen.join()} {...props} lagen={lagen} />}
        {vorm === "tentamen" && <Tentamen {...props} lagen={lagen} />}
      </div>
    </div>
  );
}
