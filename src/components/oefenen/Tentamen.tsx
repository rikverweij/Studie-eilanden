"use client";
// Oefententamen zoals het echte: open boek, 4 kleine casussen uit verschillende hoofdstukken, met de klok.
// Links schrijf je je antwoorden, rechts zoek je in je eigen samenvatting (het "open boek").
// Daarna kijk je zelf na met het modelantwoord en de checklist, en krijg je een cijfer.
// Alles wordt tussendoor bewaard: per ongeluk de pagina herladen kost je je antwoorden niet.

import { useEffect, useState } from "react";
import type { CasusVraag } from "@/data/vakken/types";
import { LAAGKLEUREN } from "../berg/Berg3D";
import { BoekPaneel } from "./BoekPaneel";
import type { OefenProps } from "./OefenScherm";

const AANTAL_CASUSSEN = 4;

type Stand = {
  ids: string[]; // welke casussen
  eind: number; // tijdstip (in ms) waarop de tijd op is
  antwoorden: Record<string, string>;
  ingeleverd: boolean;
  vinkjes: Record<string, boolean[]>;
  cijfer: number | null;
};

// Het tijdstip over zoveel minuten (alleen aangeroepen bij de klik op "Start")
const overMinuten = (minuten: number) => Date.now() + minuten * 60_000;

const sleutel = (afkorting: string) => `studie-eilanden:${afkorting.toLowerCase()}:tentamen:v1`;

function leesStand(afkorting: string): Stand | null {
  try {
    const tekst = window.localStorage.getItem(sleutel(afkorting));
    return tekst ? (JSON.parse(tekst) as Stand) : null;
  } catch {
    return null;
  }
}

export function Tentamen({ vak, boek, lagen, markeerGoed, meldPoging }: OefenProps) {
  const minuten = vak.tentamen.tijd_minuten ?? 60;
  const [stand, setStand] = useState<Stand | null>(() => leesStand(vak.afkorting));
  const [nu, setNu] = useState(0); // de klok (0 = nog niet gelezen)

  // Alleen tentamenwaardige casussen (zo diep als h3-5 en h6-6), met hun hoofdstuk
  const alleCasussen = vak.lagen.flatMap((laag, l) =>
    laag.vragen.filter((v): v is CasusVraag => v.type === "casus" && !!v.tentamen).map((vraag) => ({ vraag, laag: l })),
  );
  const casussen = (stand?.ids ?? []).flatMap((id) => alleCasussen.filter((c) => c.vraag.id === id));

  // Bewaar elke verandering, zodat herladen niets kost
  useEffect(() => {
    if (stand) window.localStorage.setItem(sleutel(vak.afkorting), JSON.stringify(stand));
  }, [stand, vak.afkorting]);

  // De klok: elke seconde bijwerken zolang het tentamen loopt; bij 0:00 automatisch inleveren
  const bezig = !!stand && !stand.ingeleverd;
  const eind = stand?.eind ?? 0;
  useEffect(() => {
    if (!bezig) return;
    const tik = () => {
      const t = Date.now();
      setNu(t);
      if (t >= eind) setStand((s) => (s ? { ...s, ingeleverd: true } : s));
    };
    tik();
    const klok = window.setInterval(tik, 1000);
    return () => window.clearInterval(klok);
  }, [bezig, eind]);

  function start() {
    // Uit elk gekozen hoofdstuk hooguit één casus, zo veel mogelijk verschillende hoofdstukken
    const pot = alleCasussen.filter((c) => lagen.includes(c.laag)).sort(() => Math.random() - 0.5);
    const gekozen: typeof pot = [];
    for (const c of pot) if (gekozen.length < AANTAL_CASUSSEN && !gekozen.some((g) => g.laag === c.laag)) gekozen.push(c);
    for (const c of pot) if (gekozen.length < AANTAL_CASUSSEN && !gekozen.includes(c)) gekozen.push(c);
    gekozen.sort((a, b) => a.laag - b.laag);
    setStand({
      ids: gekozen.map((c) => c.vraag.id),
      eind: overMinuten(minuten),
      antwoorden: {},
      ingeleverd: false,
      vinkjes: Object.fromEntries(gekozen.map((c) => [c.vraag.id, c.vraag.checklist.map(() => false)])),
      cijfer: null,
    });
  }

  function stop() {
    if (!window.confirm("Weet je het zeker? Dit tentamen en je antwoorden worden gewist.")) return;
    window.localStorage.removeItem(sleutel(vak.afkorting));
    setStand(null);
  }

  // ---------- Startscherm ----------
  if (!stand || casussen.length === 0) {
    const aantalInKeuze = alleCasussen.filter((c) => lagen.includes(c.laag)).length;
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-2xl font-semibold text-slate-900">📝 Oefententamen</h2>
          <p className="mt-1 text-slate-600">Zoals je echte tentamen: {vak.tentamen.vorm.toLowerCase()}.</p>
          <ul className="mt-4 flex flex-col gap-2 text-sm text-slate-700">
            <li>
              ⏱ <b>{minuten} minuten</b> voor <b>{AANTAL_CASUSSEN} casussen</b>, dus ongeveer {Math.round(minuten / AANTAL_CASUSSEN)} minuten per casus.
            </li>
            <li>
              📖 Rechts staat je <b>eigen samenvatting</b>: zoek erin zoals in je boek.
            </li>
            <li>✍️ Schrijf in hele zinnen: noem de theorie, pas hem toe op de feiten, en sluit af met een conclusie.</li>
            <li>✅ Daarna kijk je zelf na met het modelantwoord en de checklist, en krijg je een cijfer.</li>
          </ul>
          <p className="mt-4 text-xs text-slate-500">
            Er zijn {aantalInKeuze} casussen in de gekozen hoofdstukken; je krijgt er {Math.min(AANTAL_CASUSSEN, aantalInKeuze)}, steeds andere.
          </p>
          <button
            onClick={start}
            disabled={aantalInKeuze === 0}
            className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
          >
            Start het tentamen ({minuten} min)
          </button>
        </div>
      </div>
    );
  }

  const zet = (veranderd: Partial<Stand>) => setStand({ ...stand, ...veranderd });

  // ---------- Bezig: casussen links, boek rechts ----------
  if (!stand.ingeleverd) {
    const over = Math.max(0, stand.eind - nu);
    const mm = Math.floor(over / 60_000);
    const ss = Math.floor((over % 60_000) / 1000);
    const krap = nu > 0 && over < 5 * 60_000;
    return (
      <div className="grid h-full md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="min-h-0 overflow-y-auto">
          {/* Klok en inleveren: blijft bovenaan staan */}
          <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur sm:px-6">
            <span className={`rounded-lg px-3 py-1 font-mono text-lg font-semibold ${krap ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-900"}`}>
              ⏱ {nu === 0 ? "--:--" : `${mm}:${String(ss).padStart(2, "0")}`}
            </span>
            <span className="text-sm text-slate-500">
              {casussen.filter((c) => (stand.antwoorden[c.vraag.id] ?? "").trim().length > 0).length}/{casussen.length} beantwoord
            </span>
            <button onClick={stop} className="ml-auto text-xs text-slate-400 underline hover:text-slate-700">
              Stoppen
            </button>
            <button
              onClick={() => window.confirm("Inleveren? Daarna kun je je antwoorden niet meer aanpassen.") && zet({ ingeleverd: true })}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Inleveren
            </button>
          </div>

          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
            {casussen.map(({ vraag, laag }, i) => (
              <section key={vraag.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">Casus {i + 1}</h2>
                  <span className="rounded-md px-2 py-0.5 text-xs font-semibold text-white" style={{ background: LAAGKLEUREN[laag % LAAGKLEUREN.length] }}>
                    H{vak.lagen[laag].nr}
                  </span>
                </div>
                {vraag.casus && <p className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">{vraag.casus}</p>}
                <p className="mt-3 whitespace-pre-line font-semibold leading-snug text-slate-900">{vraag.vraag}</p>
                <textarea
                  value={stand.antwoorden[vraag.id] ?? ""}
                  onChange={(e) => zet({ antwoorden: { ...stand.antwoorden, [vraag.id]: e.target.value } })}
                  rows={10}
                  placeholder="Typ hier je antwoord…"
                  className="mt-3 w-full rounded-xl border-2 border-slate-200 p-3 text-sm leading-relaxed text-slate-800 outline-none focus:border-slate-400"
                />
              </section>
            ))}
          </div>
        </div>
        <aside className="hidden min-h-0 border-l border-slate-200 bg-slate-50 md:block">
          <BoekPaneel boek={boek} />
        </aside>
      </div>
    );
  }

  // ---------- Nakijken: jouw antwoord naast het modelantwoord, checklist aanvinken ----------
  const totaalPunten = casussen.reduce((som, c) => som + c.vraag.checklist.length, 0);
  const behaald = casussen.reduce((som, c) => som + (stand.vinkjes[c.vraag.id] ?? []).filter(Boolean).length, 0);

  function berekenCijfer() {
    // Cijfer van 1 tot 10: 1 + 9 × (deel van de punten), op één decimaal
    const cijfer = Math.round((1 + (9 * behaald) / totaalPunten) * 10) / 10;
    // Casussen waarvan je genoeg punten had, tellen ook als "goed" voor herhaling op de berg
    for (const c of casussen) if ((stand!.vinkjes[c.vraag.id] ?? []).filter(Boolean).length >= c.vraag.nodig) markeerGoed(c.vraag.id);
    // Punten voor het klassement: deel van de checklist (telt alleen als je de vraag nog nooit eerder deed)
    for (const c of casussen) meldPoging(c.vraag.id, (stand!.vinkjes[c.vraag.id] ?? []).filter(Boolean).length / c.vraag.checklist.length);
    zet({ cijfer });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        {stand.cijfer === null ? (
          <>
            <h2 className="text-xl font-semibold text-slate-900">Ingeleverd! Kijk nu zelf na</h2>
            <p className="mt-1 text-sm text-slate-600">
              Vergelijk per casus je antwoord met het modelantwoord en vink <b>eerlijk</b> aan wat er in jouw antwoord stond. Twijfel? Dan niet aanvinken: op het echte tentamen krijg je dat punt ook niet.
            </p>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <p className={`text-5xl font-bold ${stand.cijfer >= 5.5 ? "text-emerald-600" : "text-rose-600"}`}>{stand.cijfer.toFixed(1).replace(".", ",")}</p>
            <div>
              <p className="font-semibold text-slate-900">
                {stand.cijfer >= 5.5 ? "Voldoende! 🎉" : "Nog onvoldoende: lees de modelantwoorden goed door."} ({behaald}/{totaalPunten} punten)
              </p>
              <p className="text-sm text-slate-600">Kijk vooral naar de punten die je miste: welke theorie had je moeten noemen?</p>
            </div>
            <button onClick={() => setStand(null)} className="ml-auto rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
              Nieuw tentamen
            </button>
          </div>
        )}
      </div>

      {casussen.map(({ vraag, laag }, i) => {
        const vinkjes = stand.vinkjes[vraag.id] ?? vraag.checklist.map(() => false);
        return (
          <section key={vraag.id} className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">Casus {i + 1}</h2>
              <span className="rounded-md px-2 py-0.5 text-xs font-semibold text-white" style={{ background: LAAGKLEUREN[laag % LAAGKLEUREN.length] }}>
                H{vak.lagen[laag].nr} · {vak.lagen[laag].titel}
              </span>
              <span className="ml-auto text-sm font-semibold text-slate-600">
                {vinkjes.filter(Boolean).length}/{vraag.checklist.length}
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-800">{vraag.vraag}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <p className="font-semibold text-slate-900">Jouw antwoord</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">{stand.antwoorden[vraag.id]?.trim() || "(niets ingevuld)"}</p>
              </div>
              <div className="rounded-xl bg-sky-50 px-4 py-3 text-sm">
                <p className="font-semibold text-sky-950">Modelantwoord</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-sky-950">{vraag.modelantwoord}</p>
              </div>
            </div>
            <ul className="mt-3 flex flex-col gap-1.5">
              {vraag.checklist.map((punt, j) => (
                <li key={j}>
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-800">
                    <input
                      type="checkbox"
                      checked={vinkjes[j]}
                      disabled={stand.cijfer !== null}
                      onChange={() => zet({ vinkjes: { ...stand.vinkjes, [vraag.id]: vinkjes.map((v, k) => (k === j ? !v : v)) } })}
                      className="mt-0.5 h-4 w-4 accent-emerald-600"
                    />
                    <span>{punt}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {stand.cijfer === null && (
        <button onClick={berekenCijfer} className="mt-6 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500">
          Klaar met nakijken: bereken mijn cijfer
        </button>
      )}
    </div>
  );
}
