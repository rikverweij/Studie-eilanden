"use client";
// De kaart met één vraag. Werkt voor twee soorten vragen:
// - meerkeuze ("mc"): kies een antwoord, je ziet meteen of het goed is + uitleg
// - casus: schrijf je eigen antwoord, vergelijk met het modelantwoord en beoordeel jezelf

import { useState } from "react";
import type { CasusVraag, MeerkeuzeVraag, Vraag } from "@/data/vakken/types";

type Props = {
  vraag: Vraag;
  kop: string; // bijv. "H2 · vakje 3"
  kleur: string;
  onGoed: () => void; // vraag goed: pion mag verder
  onSluit: () => void;
};

export function VraagKaart(props: Props) {
  return (
    <div className="absolute inset-x-3 bottom-3 max-h-[75%] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[440px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md px-2 py-0.5 text-sm font-semibold text-white" style={{ background: props.kleur }}>
            {props.kop}
          </span>
          {props.vraag.niveau && <NiveauLabel niveau={props.vraag.niveau} />}
        </div>
        <button onClick={props.onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>
      <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-900">{props.vraag.vraag}</h2>
      {/* "key" zorgt dat de kaart helemaal opnieuw begint bij een nieuwe vraag */}
      {props.vraag.type === "mc" ? (
        <Meerkeuze key={props.vraag.id} {...props} vraag={props.vraag} />
      ) : (
        <Casus key={props.vraag.id} {...props} vraag={props.vraag} />
      )}
    </div>
  );
}

// Laat zien hoe moeilijk een vraag is: 1 = basis, 2 = toepassen, 3 = analyseren
const NIVEAUS = {
  1: { naam: "Basis", stijl: "bg-slate-100 text-slate-700" },
  2: { naam: "Toepassen", stijl: "bg-sky-100 text-sky-800" },
  3: { naam: "Analyseren", stijl: "bg-violet-100 text-violet-800" },
} as const;

function NiveauLabel({ niveau }: { niveau: 1 | 2 | 3 }) {
  const n = NIVEAUS[niveau];
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${n.stijl}`}>
      {"●".repeat(niveau)}
      {"○".repeat(3 - niveau)} {n.naam}
    </span>
  );
}

function Meerkeuze({ vraag, onGoed, onSluit }: Props & { vraag: MeerkeuzeVraag }) {
  const [gekozen, setGekozen] = useState<number | null>(null);
  const klaar = gekozen !== null;
  const goed = gekozen === vraag.antwoord;

  return (
    <div className="mt-4">
      <div className="flex flex-col gap-2">
        {vraag.opties.map((optie, i) => {
          // kleur van de knop na het antwoorden: groen = juiste antwoord, rood = jouw foute keuze
          let stijl = "border-slate-200 hover:border-slate-400 hover:bg-slate-50";
          if (klaar && i === vraag.antwoord) stijl = "border-emerald-500 bg-emerald-50";
          else if (klaar && i === gekozen) stijl = "border-rose-500 bg-rose-50";
          else if (klaar) stijl = "border-slate-200 opacity-60";
          return (
            <button
              key={i}
              onClick={() => !klaar && setGekozen(i)}
              className={`rounded-xl border-2 px-4 py-3 text-left text-sm text-slate-800 transition ${stijl}`}
            >
              <span className="mr-2 font-semibold text-slate-500">{String.fromCharCode(65 + i)}</span>
              {optie}
            </button>
          );
        })}
      </div>

      {klaar && (
        <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${goed ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}>
          <p className="font-semibold">{goed ? "Goed! Je pion klimt een vakje." : "Helaas, dat is niet goed."}</p>
          <p className="mt-1 leading-relaxed">{vraag.uitleg}</p>
        </div>
      )}

      {klaar && (
        <div className="mt-4 flex gap-2">
          {goed ? (
            <button onClick={onGoed} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
              Verder klimmen
            </button>
          ) : (
            <>
              <button onClick={() => setGekozen(null)} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
                Opnieuw proberen
              </button>
              <button onClick={onSluit} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Later
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Casus({ vraag, onGoed, onSluit }: Props & { vraag: CasusVraag }) {
  const [antwoord, setAntwoord] = useState("");
  const [fout, setFout] = useState("");
  const [toonModel, setToonModel] = useState(false);

  function vergelijk() {
    // eerst zelf nadenken: zonder eigen antwoord geen modelantwoord
    if (antwoord.trim().length < 20) {
      setFout("Schrijf eerst je eigen antwoord (minstens een paar zinnen).");
      return;
    }
    setToonModel(true);
  }

  return (
    <div className="mt-4">
      <textarea
        value={antwoord}
        onChange={(e) => {
          setAntwoord(e.target.value);
          setFout("");
        }}
        disabled={toonModel}
        rows={5}
        placeholder="Typ hier je antwoord…"
        className="w-full rounded-xl border-2 border-slate-200 p-3 text-sm text-slate-800 outline-none focus:border-slate-400 disabled:bg-slate-50"
      />
      {fout && <p className="mt-1 text-sm text-rose-600">{fout}</p>}

      {!toonModel ? (
        <button onClick={vergelijk} className="mt-3 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
          Vergelijk met modelantwoord
        </button>
      ) : (
        <>
          <div className="mt-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
            <p className="font-semibold">Modelantwoord</p>
            {/* whitespace-pre-line: een \n in de tekst wordt een nieuwe regel */}
            <p className="mt-1 whitespace-pre-line leading-relaxed">{vraag.modelantwoord}</p>
          </div>
          {vraag.valkuilen && (
            <div className="mt-3">
              <p className="text-sm font-semibold text-slate-800">Goed of fout?</p>
              <ul className="mt-2 flex flex-col gap-2">
                {vraag.valkuilen.map((v, i) => (
                  <li
                    key={i}
                    className={`rounded-lg border-l-4 px-3 py-2 text-sm ${v.goed ? "border-emerald-500 bg-emerald-50" : "border-rose-500 bg-rose-50"}`}
                  >
                    <p className="font-medium text-slate-900">
                      {v.goed ? "✅" : "❌"} &ldquo;{v.antwoord}&rdquo;
                    </p>
                    <p className="mt-0.5 text-slate-700">{v.waarom}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-4 text-sm font-medium text-slate-800">Hoe ging het? Wees eerlijk tegen jezelf:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={onGoed} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500">
              Goed, ik had de kern
            </button>
            <button onClick={onSluit} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Nog niet, later opnieuw
            </button>
          </div>
        </>
      )}
    </div>
  );
}
