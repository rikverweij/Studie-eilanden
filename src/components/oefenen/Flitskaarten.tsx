"use client";
// Flitskaarten: klik op de kaart om hem om te draaien, en zeg eerlijk of je het wist.
// "Nog niet" = de kaart komt achteraan terug. Of bekijk alles in een tabel om snel door te lezen.

import { useState } from "react";
import { maakFlitskaart } from "@/lib/flitskaart";
import { hussel } from "../berg/VraagVormen";
import { LAAGKLEUREN } from "../berg/Berg3D";
import type { OefenProps } from "./OefenScherm";

export function Flitskaarten({ vak, lagen, zaad }: OefenProps) {
  const [metCasus, setMetCasus] = useState(false);
  const [weergave, setWeergave] = useState<"kaart" | "tabel">("kaart");

  // Alle vragen uit de gekozen hoofdstukken, met het hoofdstuk erbij
  const alle = lagen.flatMap((l) => vak.lagen[l].vragen.map((vraag) => ({ vraag, laag: l })));
  const kaarten = alle.filter((k) => metCasus || k.vraag.type !== "casus");

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
          {(["kaart", "tabel"] as const).map((w) => (
            <button
              key={w}
              onClick={() => setWeergave(w)}
              className={`rounded-lg px-3 py-1 text-sm font-semibold ${weergave === w ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}
            >
              {w === "kaart" ? "Kaartjes" : "Tabel"}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={metCasus} onChange={() => setMetCasus(!metCasus)} className="h-4 w-4 accent-slate-900" />
          Ook casusvragen
        </label>
        <span className="text-sm text-slate-500">{kaarten.length} kaarten</span>
      </div>

      {weergave === "kaart" ? (
        // "key": bij een andere selectie begint de stapel opnieuw
        <Stapel key={`${metCasus}-${lagen.join()}`} kaarten={kaarten} zaad={zaad} titels={vak.lagen.map((l) => `H${l.nr} · ${l.titel}`)} />
      ) : (
        <Tabel kaarten={kaarten} titels={vak.lagen.map((l) => `H${l.nr}`)} />
      )}
    </div>
  );
}

type Kaart = { vraag: Parameters<typeof maakFlitskaart>[0]; laag: number };

function Stapel({ kaarten, zaad, titels }: { kaarten: Kaart[]; zaad: string; titels: string[] }) {
  // De stapel = de volgorde van de kaarten die nog over zijn (nummers in "kaarten")
  const [stapel, setStapel] = useState<number[]>(() => hussel(kaarten.map((_, i) => i), zaad));
  const [omgedraaid, setOmgedraaid] = useState(false);
  const [nogNiet, setNogNiet] = useState(0); // hoe vaak je "nog niet" zei
  const [rondes, setRondes] = useState(0);

  if (kaarten.length === 0) return <p className="text-slate-600">Geen kaarten in deze hoofdstukken.</p>;

  const gekend = kaarten.length - stapel.length;

  if (stapel.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-4xl">🎉</p>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">Alle {kaarten.length} kaarten gekend!</h2>
        <p className="mt-1 text-sm text-slate-600">
          Je zei {nogNiet} keer &ldquo;nog niet&rdquo;. Die kaarten kwamen terug tot je ze wist.
        </p>
        <button
          onClick={() => {
            setStapel(hussel(kaarten.map((_, i) => i), `${zaad}-${rondes + 1}`));
            setRondes(rondes + 1);
            setNogNiet(0);
          }}
          className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Nog een keer (opnieuw geschud)
        </button>
      </div>
    );
  }

  const nu = kaarten[stapel[0]];
  const k = maakFlitskaart(nu.vraag);

  function antwoord(wist: boolean) {
    const [eerste, ...rest] = stapel;
    setStapel(wist ? rest : [...rest, eerste]); // nog niet: achteraan terug
    if (!wist) setNogNiet(nogNiet + 1);
    setOmgedraaid(false);
  }

  return (
    <div>
      {/* Voortgang */}
      <div className="mb-3 flex items-center gap-3 text-sm text-slate-600">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(gekend / kaarten.length) * 100}%` }} />
        </div>
        <span>
          {gekend}/{kaarten.length} gekend
        </span>
      </div>

      {/* De kaart: klik om om te draaien */}
      <button
        onClick={() => setOmgedraaid(!omgedraaid)}
        className="block min-h-[300px] w-full rounded-2xl bg-white p-6 text-left shadow-md ring-1 ring-slate-200 transition hover:shadow-lg"
      >
        <span className="rounded-md px-2 py-0.5 text-xs font-semibold text-white" style={{ background: LAAGKLEUREN[nu.laag % LAAGKLEUREN.length] }}>
          {titels[nu.laag]}
        </span>
        <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-slate-900">{k.voor}</p>
        {omgedraaid ? (
          <div className="mt-5 border-t-2 border-dashed border-slate-200 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Antwoord</p>
            <p className="mt-1 whitespace-pre-line font-semibold leading-relaxed text-slate-900">{k.antwoord}</p>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{k.uitleg}</p>
          </div>
        ) : (
          <p className="mt-6 text-sm text-slate-400">Denk eerst zelf na… klik dan om om te draaien</p>
        )}
      </button>

      {omgedraaid && (
        <div className="mt-4 flex gap-3">
          <button onClick={() => antwoord(false)} className="flex-1 rounded-xl bg-rose-100 px-4 py-3 text-sm font-semibold text-rose-900 hover:bg-rose-200">
            ✗ Nog niet (komt terug)
          </button>
          <button onClick={() => antwoord(true)} className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500">
            ✓ Wist ik
          </button>
        </div>
      )}
    </div>
  );
}

// Tabel: alle vragen met het antwoord ernaast, om snel door te lezen. Uitleg zit achter "meer".
function Tabel({ kaarten, titels }: { kaarten: Kaart[]; titels: string[] }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="w-12 px-3 py-2">H</th>
            <th className="px-3 py-2">Vraag</th>
            <th className="px-3 py-2">Antwoord</th>
          </tr>
        </thead>
        <tbody>
          {kaarten.map(({ vraag, laag }) => {
            const k = maakFlitskaart(vraag);
            return (
              <tr key={vraag.id} className="border-t border-slate-100 align-top">
                <td className="px-3 py-2 font-semibold text-slate-500">{titels[laag]}</td>
                <td className="whitespace-pre-line px-3 py-2 text-slate-800">{k.voor}</td>
                <td className="px-3 py-2">
                  <p className="whitespace-pre-line font-medium text-slate-900">{k.antwoord}</p>
                  <details className="mt-1 text-slate-600">
                    <summary className="cursor-pointer text-xs text-slate-400 hover:text-slate-700">meer uitleg</summary>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed">{k.uitleg}</p>
                  </details>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
