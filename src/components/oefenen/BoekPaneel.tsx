"use client";
// Het "open boek": je eigen boeksamenvatting, per hoofdstuk en paragraaf, met een zoekvak.
// Zoek je iets, dan zie je alleen de paragrafen waar het in staat, met het woord gemarkeerd.

import { useState, type ReactNode } from "react";
import type { Boek } from "@/data/vakken/types";

// Zet <mark> om elk stukje tekst dat overeenkomt met de zoekterm
function markeer(tekst: string, zoek: string): ReactNode {
  if (zoek.length < 2) return tekst;
  const veilig = zoek.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); // tekens als ( en ? betekenen iets in een zoekpatroon
  return tekst.split(new RegExp(`(${veilig})`, "gi")).map((stuk, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded bg-amber-200 px-0.5">
        {stuk}
      </mark>
    ) : (
      stuk
    ),
  );
}

export function BoekPaneel({ boek }: { boek?: Boek }) {
  const [zoek, setZoek] = useState("");
  if (!boek) return <p className="p-4 text-sm text-slate-500">Voor dit vak is nog geen samenvatting toegevoegd.</p>;

  const z = zoek.trim();
  const zoekt = z.length >= 2;
  const bevat = (t: string) => t.toLowerCase().includes(z.toLowerCase());
  const treffers = zoekt
    ? boek.hoofdstukken.flatMap((h) => h.secties.filter((s) => bevat(s.kop) || bevat(s.tekst)).map((s) => ({ h, s })))
    : [];

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 bg-white p-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">📖 Open boek · {boek.bron}</p>
        <input
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          placeholder="Zoek in je samenvatting, bijv. Bow Tie of RI&E…"
          className="mt-2 w-full rounded-lg border-2 border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-slate-400"
        />
        {zoekt && <p className="mt-1 text-xs text-slate-500">{treffers.length} {treffers.length === 1 ? "paragraaf" : "paragrafen"} gevonden</p>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 text-sm">
        {zoekt
          ? treffers.map(({ h, s }) => (
              <section key={s.kop} className="mb-4">
                <p className="text-xs font-semibold text-slate-400">H{h.nr} {h.titel}</p>
                <h3 className="font-semibold text-slate-900">{markeer(s.kop, z)}</h3>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">{markeer(s.tekst, z)}</p>
              </section>
            ))
          : boek.hoofdstukken.map((h) => (
              <details key={h.nr} className="mb-2 rounded-lg bg-white ring-1 ring-slate-200">
                <summary className="cursor-pointer px-3 py-2 font-semibold text-slate-900">
                  H{h.nr} {h.titel}
                </summary>
                <div className="px-3 pb-3">
                  {h.secties.map((s) => (
                    <details key={s.kop} className="mt-1">
                      <summary className="cursor-pointer text-slate-800 hover:text-slate-950">{s.kop}</summary>
                      <p className="mt-1 whitespace-pre-line pl-4 leading-relaxed text-slate-700">{s.tekst}</p>
                    </details>
                  ))}
                </div>
              </details>
            ))}
      </div>
    </div>
  );
}
