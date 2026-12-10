"use client";
// Klein tussenstandje na een rondje: de top 3 van dit hoofdstuk en jouw plek.

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Regel = { plek: number; naam: string; klas: string; punten: number; ik: boolean };

export function MiniKlassement(props: {
  vakCode: string;
  laag: { id: string; nr: number; titel: string; max: number };
  kleur: string;
  onVerder: () => void;
  onSluit: () => void;
}) {
  const [lijst, setLijst] = useState<Regel[] | null>(null);
  const { vakCode } = props;
  const laagId = props.laag.id;

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    let weg = false;
    // Even wachten: je laatste antwoorden zijn misschien nog onderweg naar de server
    const wekker = setTimeout(() => {
      db.rpc("klassement_hoofdstuk", { p_vak: vakCode, p_laag: laagId, p_klas: null }).then(({ data, error }) => {
        if (!weg) setLijst(error ? [] : ((data ?? []) as Regel[]).map((r) => ({ ...r, punten: Number(r.punten) })));
      });
    }, 1500);
    return () => {
      weg = true;
      clearTimeout(wekker);
    };
  }, [vakCode, laagId]);

  const ik = lijst?.find((r) => r.ik);
  // Top 3, plus jezelf als je daar niet bij zit
  const tonen = lijst ? [...lijst.slice(0, 3), ...(ik && ik.plek > 3 ? [ik] : [])] : [];
  const pt = (n: number) => `${String(n).replace(".", ",")} pt`;

  return (
    <div className="absolute inset-x-3 bottom-3 z-10 rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[400px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="rounded-md px-2 py-0.5 text-sm font-semibold text-white" style={{ background: props.kleur }}>
            H{props.laag.nr} · {props.laag.titel}
          </span>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">🏆 Rondje klaar! Tussenstand</h2>
        </div>
        <button onClick={props.onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>

      {lijst === null && <p className="py-4 text-center text-sm text-slate-500">Punten tellen…</p>}
      {lijst && (
        <>
          <p className="mt-1 text-sm text-slate-600">
            {ik ? (
              <>
                Jij staat op plek <b>{ik.plek}</b> met <b>{pt(ik.punten)}</b> (van de {props.laag.max} te halen).
              </>
            ) : (
              "Nog geen punten in dit hoofdstuk. Alleen je eerste poging per vraag telt."
            )}
          </p>
          <ol className="mt-3">
            {tonen.map((r) => (
              <li
                key={r.plek}
                className={`flex items-center gap-3 border-b border-slate-100 px-2 py-2 text-sm last:border-0 ${r.ik ? "rounded-lg bg-emerald-50 font-semibold" : ""}`}
              >
                <span className="w-7 text-right tabular-nums text-slate-500">{r.plek <= 3 ? ["🥇", "🥈", "🥉"][r.plek - 1] : r.plek}</span>
                <span className="flex-1 truncate text-slate-900">
                  {r.naam} {r.ik && <span className="text-xs font-normal text-emerald-700">(jij)</span>}
                </span>
                <span className="text-xs text-slate-400">{r.klas}</span>
                <span className="w-16 text-right tabular-nums text-slate-700">{pt(r.punten)}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <button onClick={props.onVerder} className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
        Verder klimmen
      </button>
    </div>
  );
}
