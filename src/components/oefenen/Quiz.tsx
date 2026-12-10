"use client";
// Snelle quiz: 10 gesloten vragen door elkaar uit de gekozen hoofdstukken.
// Alleen je eerste poging telt voor de score (opnieuw proberen mag wel, om te leren).

import { useState } from "react";
import type { Vraag } from "@/data/vakken/types";
import { hussel } from "../berg/VraagVormen";
import { VraagKaart } from "../berg/VraagKaart";
import { LAAGKLEUREN } from "../berg/Berg3D";
import type { OefenProps } from "./OefenScherm";

const AANTAL = 10;

type QuizVraag = { vraag: Vraag; laag: number };

export function Quiz({ vak, lagen, zaad, markeerGoed, meldPoging }: OefenProps) {
  // Alleen gesloten vragen (geen casus): een quiz moet snel gaan
  const pot: QuizVraag[] = lagen.flatMap((l) => vak.lagen[l].vragen.filter((v) => v.type !== "casus").map((vraag) => ({ vraag, laag: l })));
  const trek = (z: string) => hussel(pot, z).slice(0, AANTAL);

  const [ronde, setRonde] = useState(0);
  const [vragen, setVragen] = useState<QuizVraag[]>(() => trek(zaad));
  const [nr, setNr] = useState(0);
  const [fouten, setFouten] = useState<QuizVraag[]>([]);
  const [foutNu, setFoutNu] = useState(false); // had je de huidige vraag (eerst) fout?

  function volgende(goed: boolean) {
    const nu = vragen[nr];
    if (goed && !foutNu) markeerGoed(nu.vraag.id);
    else setFouten([...fouten, nu]);
    setFoutNu(false);
    setNr(nr + 1);
  }

  function opnieuw() {
    setVragen(trek(`${zaad}-${ronde + 1}`));
    setRonde(ronde + 1);
    setNr(0);
    setFouten([]);
  }

  if (vragen.length === 0) return <p className="p-6 text-slate-600">Geen quizvragen in deze hoofdstukken.</p>;

  // Klaar: de score en welke vragen je fout had
  if (nr >= vragen.length) {
    const score = vragen.length - fouten.length;
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-4xl">{score === vragen.length ? "🏆" : score >= vragen.length * 0.7 ? "💪" : "📚"}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">
            {score}/{vragen.length} in één keer goed
          </h2>
          <button onClick={opnieuw} className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            Nieuwe quiz
          </button>
        </div>
        {fouten.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="font-semibold text-slate-900">Deze had je niet in één keer goed: lees ze nog eens</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {fouten.map(({ vraag, laag }) => (
                <li key={vraag.id} className="text-sm text-slate-700">
                  <span className="mr-2 rounded px-1.5 py-0.5 text-xs font-semibold text-white" style={{ background: LAAGKLEUREN[laag % LAAGKLEUREN.length] }}>
                    H{vak.lagen[laag].nr}
                  </span>
                  {vraag.vraag}
                  {"uitleg" in vraag && <p className="mt-0.5 pl-9 text-xs text-slate-500">{vraag.uitleg}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const nu = vragen[nr];
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-3 flex items-center gap-3 text-sm text-slate-600">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${(nr / vragen.length) * 100}%` }} />
        </div>
        <span>
          Vraag {nr + 1}/{vragen.length} · {nr - fouten.length} goed
        </span>
      </div>
      <VraagKaart
        key={`${ronde}-${nr}`}
        inline
        vraag={nu.vraag}
        kop={`H${vak.lagen[nu.laag].nr} · ${vak.lagen[nu.laag].titel}`}
        kleur={LAAGKLEUREN[nu.laag % LAAGKLEUREN.length]}
        goedTekst={foutNu ? "Nu goed! (Telt niet mee: de eerste keer was fout.)" : "Goed!"}
        knoppen={{ verder: nr + 1 < vragen.length ? "Volgende vraag" : "Bekijk je score", later: "Sla over" }}
        vak={vak.vak}
        onFout={() => setFoutNu(true)}
        onPoging={(deel) => meldPoging(nu.vraag.id, deel)}
        onGoed={() => volgende(true)}
        onSluit={() => volgende(false)}
      />
    </div>
  );
}
