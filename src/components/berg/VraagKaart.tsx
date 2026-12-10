"use client";
// De kaart met één vraag. Per soort vraag een eigen stukje:
// - meerkeuze ("mc"): kies een antwoord, je ziet meteen of het goed is + uitleg
// - casus: schrijf je antwoord, bekijk het modelantwoord en vink de checklist af
// - koppel, volgorde, meerdere: zie VraagVormen.tsx

import { useState } from "react";
import type { CasusVraag, MeerkeuzeVraag, Vraag } from "@/data/vakken/types";
import { claudeLink, maakHulpVraag } from "@/lib/vraagHulp";
import { hussel, Koppelen, MeerdereGoed, Volgorde } from "./VraagVormen";

export type VraagProps = {
  vraag: Vraag;
  kop: string; // bijv. "H2 · Veiligheid"
  kleur: string;
  onGoed: () => void; // vraag goed: pion mag verder
  onSluit: () => void;
  goedTekst?: string; // tekst bij een goed antwoord (standaard: "je pion klimt een vakje")
  onFout?: () => void; // seintje: dit antwoord was fout (telt dan niet als "gekend" voor herhaling)
  onPoging?: (deel: number) => void; // seintje: je antwoordde, met hoeveel goed (0 tot 1), voor de punten
  vak?: string; // naam van het vak, voor de AI-hulp
  inline?: boolean; // true = gewoon in de pagina (oefenscherm), anders zwevend boven de berg
  knoppen?: Knoppen; // andere knopteksten, bijv. in de quiz "Volgende vraag" i.p.v. "Verder klimmen"
};

export type Knoppen = { verder: string; later: string };

export function VraagKaart(props: VraagProps) {
  const v = props.vraag;
  // Bij welke vraag had je het fout? Dan tonen we de AI-hulpknop (alleen bij díe vraag)
  const [foutBij, setFoutBij] = useState<string | null>(null);
  const meldFout = () => {
    setFoutBij(v.id);
    props.onFout?.();
  };
  // Punten: alleen je eerste poging bij deze vraag telt (opnieuw proberen levert niets meer op)
  const [gemeld, setGemeld] = useState<string | null>(null);
  const meldPoging = (deel: number) => {
    if (gemeld === v.id) return;
    setGemeld(v.id);
    props.onPoging?.(deel);
  };
  const kaartProps = { ...props, onFout: meldFout, onPoging: meldPoging };
  return (
    <div
      className={
        props.inline
          ? "rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
          : "absolute inset-x-3 bottom-3 max-h-[78%] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[460px]"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md px-2 py-0.5 text-sm font-semibold text-white" style={{ background: props.kleur }}>
            {props.kop}
          </span>
          {v.niveau && <NiveauLabel niveau={v.niveau} />}
        </div>
        <button onClick={props.onSluit} className="rounded-md px-2 text-slate-500 hover:bg-slate-100" aria-label="Sluiten">
          ✕
        </button>
      </div>

      {/* Bij een casus eerst de situatie, daarna de opdracht */}
      {v.type === "casus" && v.casus && (
        <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">{v.casus}</p>
      )}
      <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-900">{v.vraag}</h2>

      {/* "key" zorgt dat de kaart helemaal opnieuw begint bij een nieuwe vraag */}
      {v.type === "mc" && <Meerkeuze key={v.id} {...kaartProps} vraag={v} />}
      {v.type === "casus" && <Casus key={v.id} {...kaartProps} vraag={v} />}
      {v.type === "koppel" && <Koppelen key={v.id} {...kaartProps} vraag={v} />}
      {v.type === "volgorde" && <Volgorde key={v.id} {...kaartProps} vraag={v} />}
      {v.type === "meerdere" && <MeerdereGoed key={v.id} {...kaartProps} vraag={v} />}

      {foutBij === v.id && <VraagHetClaude vraag={v} vak={props.vak ?? "dit vak"} hoofdstuk={props.kop} />}
    </div>
  );
}

// Knop die Claude opent met de vraag, het goede antwoord en de uitleg al ingevuld.
// De tekst gaat ook naar het klembord: werkt het invullen niet, dan plak je hem met Ctrl+V.
function VraagHetClaude({ vraag, vak, hoofdstuk }: { vraag: Vraag; vak: string; hoofdstuk: string }) {
  const [gekopieerd, setGekopieerd] = useState(false);
  const tekst = maakHulpVraag(vraag, vak, hoofdstuk);
  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-violet-300 bg-violet-50 px-4 py-3">
      <a
        href={claudeLink(tekst)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          navigator.clipboard?.writeText(tekst).then(() => setGekopieerd(true), () => {});
        }}
        className="text-sm font-semibold text-violet-900 underline-offset-2 hover:underline"
      >
        leg het me uit.
      </a>
      <p className="mt-1 text-xs text-violet-800">
        {gekopieerd
          ? "De vraag staat ook op je klembord. Staat hij niet al klaar bij Claude? Plak hem dan met Ctrl+V."
          : "Opent Claude in een nieuw tabblad, met deze vraag en de uitleg al ingevuld. Vertel erbij wat jij dacht."}
      </p>
    </div>
  );
}

// ---------- Gedeelde onderdelen ----------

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

export const knopDonker = "rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700";
export const knopLicht = "rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50";

// Groen of rood blok met de uitleg, plus de knoppen eronder
export function Uitslag({
  goed,
  kop,
  goedTekst,
  uitleg,
  onGoed,
  onOpnieuw,
  onSluit,
  knoppen,
}: {
  goed: boolean;
  kop?: string;
  goedTekst?: string;
  uitleg: string;
  onGoed: () => void;
  onOpnieuw: () => void;
  onSluit: () => void;
  knoppen?: Knoppen;
}) {
  return (
    <>
      <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${goed ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}>
        <p className="font-semibold">{kop ?? (goed ? (goedTekst ?? "Goed! Je pion klimt een vakje.") : "Helaas, dat is niet goed.")}</p>
        <p className="mt-1 whitespace-pre-line leading-relaxed">{uitleg}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {goed ? (
          <button onClick={onGoed} className={knopDonker}>
            {knoppen?.verder ?? "Verder klimmen"}
          </button>
        ) : (
          <>
            <button onClick={onOpnieuw} className={knopDonker}>
              Opnieuw proberen
            </button>
            <button onClick={onSluit} className={knopLicht}>
              {knoppen?.later ?? "Later"}
            </button>
          </>
        )}
      </div>
    </>
  );
}

// ---------- Meerkeuze ----------

function Meerkeuze({ vraag, onGoed, onSluit, goedTekst, onFout, onPoging, knoppen }: VraagProps & { vraag: MeerkeuzeVraag }) {
  const [gekozen, setGekozen] = useState<number | null>(null);
  // De antwoorden in een vaste, gehusselde volgorde tonen, zodat het goede antwoord niet steeds bij A staat
  const [volgorde] = useState(() => hussel(vraag.opties.map((_, i) => i), vraag.id));
  const klaar = gekozen !== null;
  const goed = gekozen === vraag.antwoord;

  return (
    <div className="mt-4">
      <div className="flex flex-col gap-2">
        {volgorde.map((i, plek) => {
          const optie = vraag.opties[i];
          // kleur van de knop na het antwoorden: groen = juiste antwoord, rood = jouw foute keuze
          let stijl = "border-slate-200 hover:border-slate-400 hover:bg-slate-50";
          if (klaar && i === vraag.antwoord) stijl = "border-emerald-500 bg-emerald-50";
          else if (klaar && i === gekozen) stijl = "border-rose-500 bg-rose-50";
          else if (klaar) stijl = "border-slate-200 opacity-60";
          return (
            <button
              key={i}
              onClick={() => {
                if (klaar) return;
                setGekozen(i);
                if (i !== vraag.antwoord) onFout?.();
                onPoging?.(i === vraag.antwoord ? 1 : 0);
              }}
              className={`rounded-xl border-2 px-4 py-3 text-left text-sm text-slate-800 transition ${stijl}`}
            >
              <span className="mr-2 font-semibold text-slate-500">{String.fromCharCode(65 + plek)}</span>
              {optie}
            </button>
          );
        })}
      </div>
      {klaar && <Uitslag goed={goed} goedTekst={goedTekst} uitleg={vraag.uitleg} onGoed={onGoed} onOpnieuw={() => setGekozen(null)} onSluit={onSluit} knoppen={knoppen} />}
    </div>
  );
}

// ---------- Open vraag (casus) met checklist ----------

function Casus({ vraag, onGoed, onSluit, goedTekst, onFout, onPoging, knoppen }: VraagProps & { vraag: CasusVraag }) {
  const [antwoord, setAntwoord] = useState("");
  const [fout, setFout] = useState("");
  const [toonModel, setToonModel] = useState(false);
  const [vinkjes, setVinkjes] = useState<boolean[]>(() => vraag.checklist.map(() => false));
  const [beoordeeld, setBeoordeeld] = useState(false);

  const aantal = vinkjes.filter(Boolean).length;
  const gehaald = aantal >= vraag.nodig;

  function vergelijk() {
    // eerst zelf nadenken: zonder eigen antwoord geen modelantwoord
    if (antwoord.trim().length < 20) {
      setFout("Schrijf eerst je eigen antwoord (minstens een paar zinnen).");
      return;
    }
    setToonModel(true);
  }

  function opnieuw() {
    setToonModel(false);
    setBeoordeeld(false);
    setVinkjes(vraag.checklist.map(() => false));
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
        rows={6}
        placeholder="Typ hier je antwoord…"
        className="w-full rounded-xl border-2 border-slate-200 p-3 text-sm text-slate-800 outline-none focus:border-slate-400 disabled:bg-slate-50"
      />
      {fout && <p className="mt-1 text-sm text-rose-600">{fout}</p>}

      {!toonModel ? (
        <button onClick={vergelijk} className={`mt-3 ${knopDonker}`}>
          Bekijk het modelantwoord
        </button>
      ) : (
        <>
          <div className="mt-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
            <p className="font-semibold">Modelantwoord</p>
            {/* whitespace-pre-line: een \n in de tekst wordt een nieuwe regel */}
            <p className="mt-1 whitespace-pre-line leading-relaxed">{vraag.modelantwoord}</p>
          </div>

          {/* Checklist: eerlijk aanvinken wat in jouw antwoord stond */}
          <div className="mt-4 rounded-xl border-2 border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Vink aan wat in jouw antwoord stond</p>
            <p className="text-xs text-slate-500">
              Je hebt er minstens {vraag.nodig} van de {vraag.checklist.length} nodig om verder te klimmen.
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {vraag.checklist.map((punt, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-800">
                    <input
                      type="checkbox"
                      checked={vinkjes[i]}
                      disabled={beoordeeld}
                      onChange={() => setVinkjes(vinkjes.map((v, j) => (j === i ? !v : v)))}
                      className="mt-0.5 h-4 w-4 accent-emerald-600"
                    />
                    <span>{punt}</span>
                  </label>
                </li>
              ))}
            </ul>
            {!beoordeeld && (
              <button
                onClick={() => {
                  setBeoordeeld(true);
                  if (!gehaald) onFout?.();
                  onPoging?.(aantal / vraag.checklist.length);
                }}
                className={`mt-3 ${knopDonker}`}
              >
                Klaar met aanvinken
              </button>
            )}
          </div>

          {beoordeeld && (
            <Uitslag
              goed={gehaald}
              kop={
                gehaald
                  ? `${aantal}/${vraag.checklist.length} punten. ${goedTekst ?? "Je pion klimt een vakje!"}`
                  : `${aantal}/${vraag.checklist.length} punten: nog niet genoeg (nodig: ${vraag.nodig}).`
              }
              uitleg={gehaald ? "Lees de valkuilen hieronder nog even door." : "Lees het modelantwoord nog eens rustig en probeer het later opnieuw."}
              onGoed={onGoed}
              onOpnieuw={opnieuw}
              onSluit={onSluit}
              knoppen={knoppen}
            />
          )}

          {vraag.valkuilen && (
            <div className="mt-4">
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
        </>
      )}
    </div>
  );
}
