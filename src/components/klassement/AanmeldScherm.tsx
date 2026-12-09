"use client";
// Meedoen aan het klassement: nieuwe speler (naam, klas, wachtwoord) of inloggen (naam, wachtwoord).

import { useState } from "react";
import { aanmelden, inloggen } from "@/lib/speler";

export function AanmeldScherm({ onSluit }: { onSluit: () => void }) {
  const [soort, setSoort] = useState<"nieuw" | "inloggen">("nieuw");
  const [naam, setNaam] = useState("");
  const [klas, setKlas] = useState("");
  const [wachtwoord, setWachtwoord] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function verstuur(e: React.FormEvent) {
    e.preventDefault();
    setBezig(true);
    setFout(null);
    const melding = soort === "nieuw" ? await aanmelden(naam, klas, wachtwoord) : await inloggen(naam, wachtwoord);
    setBezig(false);
    if (melding) setFout(melding);
    else onSluit();
  }

  const veld = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-900";

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <form onSubmit={verstuur} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <h2 className="text-xl font-semibold text-slate-900">🏆 Doe mee aan het klassement</h2>
          <button type="button" onClick={onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
            ✕
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-600">Wie staat het hoogst op de berg? Geen e-mail nodig.</p>

        <div className="mt-4 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
          {(["nieuw", "inloggen"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSoort(s);
                setFout(null);
              }}
              className={`rounded-md py-1.5 ${soort === s ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}
            >
              {s === "nieuw" ? "Nieuw" : "Inloggen"}
            </button>
          ))}
        </div>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          Naam
          <input value={naam} onChange={(e) => setNaam(e.target.value)} maxLength={20} autoFocus autoComplete="username" className={veld} />
        </label>
        {soort === "nieuw" && (
          <label className="mt-3 block text-sm font-medium text-slate-700">
            Klas
            <input value={klas} onChange={(e) => setKlas(e.target.value)} maxLength={12} placeholder="bijv. BK3A" className={veld} />
          </label>
        )}
        <label className="mt-3 block text-sm font-medium text-slate-700">
          Wachtwoord
          <input
            type="password"
            value={wachtwoord}
            onChange={(e) => setWachtwoord(e.target.value)}
            autoComplete={soort === "nieuw" ? "new-password" : "current-password"}
            className={veld}
          />
          {soort === "nieuw" && <span className="mt-1 block text-xs font-normal text-slate-500">Minstens 6 tekens. Hiermee log je later in op elke laptop.</span>}
        </label>

        {fout && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</p>}

        <button disabled={bezig} className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
          {bezig ? "Even geduld…" : soort === "nieuw" ? "Meedoen" : "Inloggen"}
        </button>
        <button type="button" onClick={onSluit} className="mt-2 w-full text-center text-xs text-slate-500 underline hover:text-slate-900">
          Eerst zonder naam proberen
        </button>
      </form>
    </div>
  );
}
