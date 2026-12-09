"use client";
// De berg met alles eromheen: titel, voortgang, de vraagkaart en het infopaneel van de top.

import { useMemo, useState } from "react";
import type { Vak, Vraag } from "@/data/vakken/types";
import { useVoortgang } from "@/lib/voortgang";
import { Berg3D, LAAGKLEUREN } from "./Berg3D";
import { VraagKaart } from "./VraagKaart";

// Wat er geopend is: een vakje (vraag), de top, of een melding
type Gekozen = { soort: "vakje"; index: number } | { soort: "top" } | { soort: "slot"; index: number } | null;

export function BergWeergave({ vak }: { vak: Vak }) {
  const [gekozen, setGekozen] = useState<Gekozen>(null);
  const { gehaald, markeerGehaald, reset } = useVoortgang(vak.afkorting.toLowerCase());

  // Alle vragen achter elkaar, in de volgorde van het pad (laag 1, laag 2, ...).
  // Binnen een laag: eerst basis (niveau 1), dan toepassen (2), dan analyseren (3).
  const pad = useMemo(
    () =>
      vak.lagen.flatMap((laag, l) =>
        [...laag.vragen]
          .sort((a, b) => (a.niveau ?? 2) - (b.niveau ?? 2))
          .map((vraag, n) => ({ vraag, laag: l, nummer: n })),
      ),
    [vak],
  );
  const vragenPerLaag = useMemo(() => vak.lagen.map((l) => l.vragen.length), [vak]);

  const gehaaldLijst = pad.map((p) => gehaald.has(p.vraag.id));
  // De pion staat op het eerste vakje dat je nog niet gehaald hebt
  const eersteOpen = gehaaldLijst.indexOf(false);
  const pionIndex = eersteOpen === -1 ? pad.length - 1 : eersteOpen;
  const aantalGehaald = gehaaldLijst.filter(Boolean).length;
  const alles = eersteOpen === -1;

  function kiesVakje(index: number) {
    // Je mag vakjes opnieuw spelen die je al had, en het vakje waar je pion staat.
    // Verder vooruit springen mag niet: eerst klimmen!
    if (index <= pionIndex || gehaaldLijst[index]) setGekozen({ soort: "vakje", index });
    else setGekozen({ soort: "slot", index });
  }

  function volgende() {
    if (gekozen?.soort !== "vakje") return;
    markeerGehaald(pad[gekozen.index].vraag.id);
    // Na een goed antwoord meteen door naar het volgende open vakje
    const volgendeOpen = gehaaldLijst.findIndex((g, i) => !g && i > gekozen.index);
    setGekozen(volgendeOpen === -1 ? null : { soort: "vakje", index: volgendeOpen });
  }

  const gekozenLaag = gekozen?.soort === "vakje" ? pad[gekozen.index].laag : gekozen?.soort === "top" ? "top" : null;

  return (
    <div className="relative h-full w-full">
      <Berg3D
        vragenPerLaag={vragenPerLaag}
        gehaald={gehaaldLijst}
        pionIndex={pionIndex}
        gekozenLaag={gekozenLaag}
        onKiesVakje={kiesVakje}
        onKiesTop={() => setGekozen({ soort: "top" })}
      />

      {/* Titelkaartje linksboven */}
      <div className="absolute left-3 top-3 rounded-xl bg-slate-900/80 px-4 py-3 text-white backdrop-blur sm:left-5 sm:top-5">
        <p className="text-xs uppercase tracking-wider text-sky-200">{vak.afkorting}</p>
        <h1 className="text-lg font-semibold leading-tight sm:text-xl">{vak.vak}</h1>
        <p className="mt-1 text-sm text-slate-300">
          {aantalGehaald}/{pad.length} vakjes · {vak.lagen.length} hoofdstukken
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(aantalGehaald / pad.length) * 100}%` }} />
        </div>
        {aantalGehaald > 0 && (
          <button
            onClick={() => window.confirm("Weet je zeker dat je opnieuw wilt beginnen? Je voortgang wordt gewist.") && reset()}
            className="mt-2 text-xs text-slate-400 underline hover:text-white"
          >
            Opnieuw beginnen
          </button>
        )}
      </div>

      {/* Knop om verder te spelen */}
      {gekozen === null && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
          <button
            onClick={() => (alles ? setGekozen({ soort: "top" }) : kiesVakje(pionIndex))}
            className="rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900 shadow-lg hover:bg-slate-100"
          >
            {alles ? "Naar de top" : aantalGehaald === 0 ? "Begin met klimmen" : "Verder klimmen"}
          </button>
          <p className="pointer-events-none rounded-full bg-slate-900/60 px-3 py-1 text-xs text-white">
            Sleep om te draaien · tik op een vakje
          </p>
        </div>
      )}

      {gekozen?.soort === "vakje" && (
        <VraagKaart
          vraag={pad[gekozen.index].vraag}
          kop={`H${pad[gekozen.index].laag + 1} · ${vak.lagen[pad[gekozen.index].laag].titel}`}
          kleur={LAAGKLEUREN[pad[gekozen.index].laag % LAAGKLEUREN.length]}
          onGoed={volgende}
          onSluit={() => setGekozen(null)}
        />
      )}

      {gekozen?.soort === "slot" && (
        <Melding
          kop="Nog op slot"
          tekst={`Dit vakje ligt hoger op de berg. Klim eerst verder: je pion staat op vakje ${pionIndex + 1}.`}
          knop="Naar mijn pion"
          onKnop={() => kiesVakje(pionIndex)}
          onSluit={() => setGekozen(null)}
        />
      )}

      {gekozen?.soort === "top" && <TopPaneel vak={vak} open={alles} onSluit={() => setGekozen(null)} />}
    </div>
  );
}

function Melding(props: { kop: string; tekst: string; knop: string; onKnop: () => void; onSluit: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]">
      <div className="flex items-start justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{props.kop}</h2>
        <button onClick={props.onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>
      <p className="mt-2 text-sm text-slate-600">{props.tekst}</p>
      <button onClick={props.onKnop} className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
        {props.knop}
      </button>
    </div>
  );
}

function TopPaneel({ vak, open, onSluit }: { vak: Vak; open: boolean; onSluit: () => void }) {
  const [index, setIndex] = useState<number | null>(null);
  const vragen: Vraag[] = vak.eindcasus.vragen;

  if (index !== null) {
    return (
      <VraagKaart
        vraag={vragen[index]}
        kop={`Top · casus ${index + 1}/${vragen.length}`}
        kleur="#1f3b57"
        onGoed={() => (index + 1 < vragen.length ? setIndex(index + 1) : onSluit())}
        onSluit={onSluit}
      />
    );
  }

  return (
    <div className="absolute inset-x-3 bottom-3 max-h-[70%] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[440px]">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-md bg-[#1f3b57] px-2 py-0.5 text-sm font-semibold text-white">Top · tentamenmodus</span>
        <button onClick={onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>
      <h2 className="mt-2 text-xl font-semibold text-slate-900">{vak.eindcasus.titel}</h2>
      {open ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{vak.eindcasus.casus}</p>
          <button onClick={() => setIndex(0)} className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            Start de eindcasus ({vragen.length} vragen)
          </button>
        </>
      ) : (
        <p className="mt-2 text-sm text-slate-600">
          De top gaat open als je alle vakjes van de berg gehaald hebt. Dan wacht hier de eindcasus, zoals op het tentamen.
        </p>
      )}
    </div>
  );
}
