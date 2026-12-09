"use client";
// Het scorebord van één vak: wie staat het hoogst op de berg? Met een filter op je eigen klas.

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Regel = { plek: number; naam: string; klas: string; vakjes: number; ik: boolean };

export function KlassementPaneel(props: { vakCode: string; vakNaam: string; totaal: number; mijnKlas: string | null; onSluit: () => void }) {
  const [alleenKlas, setAlleenKlas] = useState(false);
  const [lijst, setLijst] = useState<Regel[] | null>(null);
  const [fout, setFout] = useState(false);
  const klas = alleenKlas ? props.mijnKlas : null;

  useEffect(() => {
    if (!supabase) return;
    let weg = false;
    supabase.rpc("klassement", { p_vak: props.vakCode, p_klas: klas }).then(({ data, error }) => {
      if (weg) return;
      setFout(!!error);
      setLijst(error ? [] : (data as Regel[]));
    });
    return () => {
      weg = true;
    };
  }, [props.vakCode, klas]);

  return (
    <div className="absolute inset-x-3 bottom-3 z-10 flex max-h-[75%] flex-col rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[400px]">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">🏆 Klassement</h2>
          <p className="text-sm text-slate-500">{props.vakNaam} · wie staat het hoogst?</p>
        </div>
        <button onClick={props.onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>

      {props.mijnKlas && (
        <div className="mt-3 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
          {[false, true].map((k) => (
            <button
              key={String(k)}
              onClick={() => setAlleenKlas(k)}
              className={`rounded-md py-1.5 ${alleenKlas === k ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}
            >
              {k ? `Klas ${props.mijnKlas}` : "Iedereen"}
            </button>
          ))}
        </div>
      )}

      <ol className="mt-3 overflow-y-auto">
        {lijst === null && <li className="py-4 text-center text-sm text-slate-500">Laden…</li>}
        {fout && <li className="py-4 text-center text-sm text-red-600">Kon het klassement niet laden.</li>}
        {lijst?.length === 0 && !fout && <li className="py-4 text-center text-sm text-slate-500">Nog niemand op de berg. Wees de eerste!</li>}
        {lijst?.map((r) => (
          <li
            key={r.plek}
            className={`flex items-center gap-3 border-b border-slate-100 px-2 py-2 text-sm last:border-0 ${r.ik ? "rounded-lg bg-emerald-50 font-semibold" : ""}`}
          >
            <span className="w-7 text-right tabular-nums text-slate-500">{r.plek <= 3 ? ["🥇", "🥈", "🥉"][r.plek - 1] : r.plek}</span>
            <span className="flex-1 truncate text-slate-900">
              {r.naam} {r.ik && <span className="text-xs font-normal text-emerald-700">(jij)</span>}
            </span>
            <span className="text-xs text-slate-400">{r.klas}</span>
            <span className="w-16 text-right tabular-nums text-slate-700">
              {r.vakjes}/{props.totaal}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
