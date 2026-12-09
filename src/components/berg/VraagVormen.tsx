"use client";
// De speelse vraagvormen: koppelen, volgorde en meerdere goed.

import { useState } from "react";
import type { KoppelVraag, MeerdereVraag, VolgordeVraag } from "@/data/vakken/types";
import { Uitslag, knopDonker, type VraagProps } from "./VraagKaart";

// Husselt een lijst altijd op dezelfde manier (op basis van de vraag-id),
// en zorgt dat de gehusselde volgorde niet toevallig al goed is.
export function hussel<T>(lijst: T[], zaad: string): T[] {
  let s = [...zaad].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const kopie = [...lijst];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  if (kopie.length > 1 && kopie.every((x, i) => x === lijst[i])) kopie.push(kopie.shift()!);
  return kopie;
}

// ---------- Koppelen ----------

export function Koppelen({ vraag, onGoed, onSluit, goedTekst, onFout, knoppen }: VraagProps & { vraag: KoppelVraag }) {
  const [volgorde] = useState(() => hussel(vraag.items.map((_, i) => i), vraag.id));
  const [keuzes, setKeuzes] = useState<(number | null)[]>(() => vraag.items.map(() => null));
  const [klaar, setKlaar] = useState(false);
  const [fout, setFout] = useState("");

  const allesGoed = keuzes.every((k, i) => k === vraag.items[i].groep);

  function controleer() {
    if (keuzes.some((k) => k === null)) {
      setFout("Koppel eerst elk item aan een groep.");
      return;
    }
    setKlaar(true);
    if (!allesGoed) onFout?.();
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      {volgorde.map((i) => {
        const item = vraag.items[i];
        const juist = keuzes[i] === item.groep;
        return (
          <div
            key={i}
            className={`rounded-xl border-2 px-3 py-2.5 ${
              !klaar ? "border-slate-200" : juist ? "border-emerald-500 bg-emerald-50" : "border-rose-500 bg-rose-50"
            }`}
          >
            <p className="text-sm font-medium text-slate-900">{item.tekst}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {vraag.groepen.map((groep, g) => (
                <button
                  key={g}
                  disabled={klaar}
                  onClick={() => {
                    setKeuzes(keuzes.map((k, j) => (j === i ? g : k)));
                    setFout("");
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    keuzes[i] === g ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {groep}
                </button>
              ))}
            </div>
            {klaar && !juist && <p className="mt-1.5 text-xs text-rose-800">Goed antwoord: {vraag.groepen[item.groep]}</p>}
          </div>
        );
      })}
      {fout && <p className="text-sm text-rose-600">{fout}</p>}
      {!klaar ? (
        <button onClick={controleer} className={`self-start ${knopDonker}`}>
          Controleer
        </button>
      ) : (
        <Uitslag
          goed={allesGoed}
          goedTekst={goedTekst}
          uitleg={vraag.uitleg}
          onGoed={onGoed}
          onOpnieuw={() => {
            setKeuzes(vraag.items.map(() => null));
            setKlaar(false);
          }}
          onSluit={onSluit}
          knoppen={knoppen}
        />
      )}
    </div>
  );
}

// ---------- Volgorde ----------

export function Volgorde({ vraag, onGoed, onSluit, goedTekst, onFout, knoppen }: VraagProps & { vraag: VolgordeVraag }) {
  const [lijst, setLijst] = useState(() => hussel(vraag.stappen, vraag.id));
  const [klaar, setKlaar] = useState(false);
  const allesGoed = lijst.every((s, i) => s === vraag.stappen[i]);

  function verschuif(i: number, richting: -1 | 1) {
    const j = i + richting;
    if (j < 0 || j >= lijst.length) return;
    const nieuw = [...lijst];
    [nieuw[i], nieuw[j]] = [nieuw[j], nieuw[i]];
    setLijst(nieuw);
  }

  return (
    <div className="mt-4 flex flex-col gap-2">
      <p className="text-xs text-slate-500">Gebruik de pijltjes om de stappen te verschuiven.</p>
      {lijst.map((stap, i) => {
        const juist = stap === vraag.stappen[i];
        return (
          <div
            key={stap}
            className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 ${
              !klaar ? "border-slate-200" : juist ? "border-emerald-500 bg-emerald-50" : "border-rose-500 bg-rose-50"
            }`}
          >
            <span className="w-5 text-sm font-semibold text-slate-500">{i + 1}</span>
            <span className="flex-1 text-sm text-slate-800">{stap}</span>
            {!klaar && (
              <div className="flex flex-col">
                <button onClick={() => verschuif(i, -1)} disabled={i === 0} className="px-2 text-slate-500 hover:text-slate-900 disabled:opacity-25" aria-label="Omhoog">
                  ▲
                </button>
                <button onClick={() => verschuif(i, 1)} disabled={i === lijst.length - 1} className="px-2 text-slate-500 hover:text-slate-900 disabled:opacity-25" aria-label="Omlaag">
                  ▼
                </button>
              </div>
            )}
          </div>
        );
      })}
      {!klaar ? (
        <button
          onClick={() => {
            setKlaar(true);
            if (!allesGoed) onFout?.();
          }}
          className={`mt-1 self-start ${knopDonker}`}
        >
          Controleer
        </button>
      ) : (
        <Uitslag
          goed={allesGoed}
          goedTekst={goedTekst}
          uitleg={allesGoed ? vraag.uitleg : `De goede volgorde is:\n${vraag.stappen.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n${vraag.uitleg}`}
          onGoed={onGoed}
          onOpnieuw={() => setKlaar(false)}
          onSluit={onSluit}
          knoppen={knoppen}
        />
      )}
    </div>
  );
}

// ---------- Meerdere goed ----------

export function MeerdereGoed({ vraag, onGoed, onSluit, goedTekst, onFout, knoppen }: VraagProps & { vraag: MeerdereVraag }) {
  const [aan, setAan] = useState<boolean[]>(() => vraag.opties.map(() => false));
  const [volgorde] = useState(() => hussel(vraag.opties.map((_, i) => i), vraag.id));
  const [klaar, setKlaar] = useState(false);
  const [fout, setFout] = useState("");
  const allesGoed = aan.every((a, i) => a === vraag.goed.includes(i));

  function controleer() {
    if (!aan.some(Boolean)) {
      setFout("Kies minstens één antwoord.");
      return;
    }
    setKlaar(true);
    if (!allesGoed) onFout?.();
  }

  return (
    <div className="mt-4 flex flex-col gap-2">
      <p className="text-xs text-slate-500">Er kunnen meerdere antwoorden goed zijn.</p>
      {volgorde.map((i) => {
        const optie = vraag.opties[i];
        const hoortAan = vraag.goed.includes(i);
        let stijl = aan[i] ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-400";
        if (klaar && hoortAan) stijl = "border-emerald-500 bg-emerald-50";
        else if (klaar && aan[i]) stijl = "border-rose-500 bg-rose-50";
        else if (klaar) stijl = "border-slate-200 opacity-60";
        return (
          <label key={i} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 text-sm text-slate-800 transition ${stijl}`}>
            <input
              type="checkbox"
              checked={aan[i]}
              disabled={klaar}
              onChange={() => {
                setAan(aan.map((a, j) => (j === i ? !a : a)));
                setFout("");
              }}
              className="mt-0.5 h-4 w-4 accent-slate-900"
            />
            <span>{optie}</span>
          </label>
        );
      })}
      {fout && <p className="text-sm text-rose-600">{fout}</p>}
      {!klaar ? (
        <button onClick={controleer} className={`mt-1 self-start ${knopDonker}`}>
          Controleer
        </button>
      ) : (
        <Uitslag
          goed={allesGoed}
          goedTekst={goedTekst}
          uitleg={vraag.uitleg}
          onGoed={onGoed}
          onOpnieuw={() => {
            setAan(vraag.opties.map(() => false));
            setKlaar(false);
          }}
          onSluit={onSluit}
          knoppen={knoppen}
        />
      )}
    </div>
  );
}

