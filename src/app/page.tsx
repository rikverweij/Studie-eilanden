// De hoofdpagina: eerst uitleg over wat je op de site kunt doen, dan kies je een vak.
// De eilanden zelf staan op de vakpagina's (/kwa, /ops, ...).

import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { vakken } from "@/data/vakken";

const MOGELIJKHEDEN = [
  {
    icoon: "🏝️",
    kop: "Oefen op een 3D-eiland",
    tekst: "Elk vak is een eigen eiland. Je loopt een pad van vakjes af; elk vakje is een kort rondje oefenvragen en elk hoofdstuk heeft een eigen kleur.",
  },
  {
    icoon: "🃏",
    kop: "Flitskaarten en quiz",
    tekst: "Herhaal de begrippen met flitskaarten (ook als tabel) of een snelle quiz. Vragen die je al kende komen later nog eens terug.",
  },
  {
    icoon: "📝",
    kop: "Oefententamen met casus",
    tekst: "Bovenaan het eiland wacht een oefententamen zoals het echte: casusvragen met een modelantwoord en een checklist om jezelf na te kijken.",
  },
  {
    icoon: "🏆",
    kop: "Klassement met je klas",
    tekst: "Meld je aan met een naam, je klas en een wachtwoord (geen e-mail nodig) en kijk wie het verst is op het eiland. Meedoen is niet verplicht.",
  },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-slate-950 text-slate-300">
      {/* Kop met naam van de site en de belangrijkste knop */}
      <section className="relative overflow-hidden bg-gradient-to-b from-sky-900 via-slate-900 to-slate-950">
        <div className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:pt-10">
          <div className="flex items-center gap-3">
            <Logo grootte={44} className="shadow-lg shadow-black/40 rounded-[11px]" />
            <span className="text-lg font-semibold tracking-tight text-white">Studie-eilanden</span>
          </div>
          <h1 className="mt-12 max-w-3xl sm:mt-16 text-4xl font-semibold leading-tight text-white sm:text-5xl">Oefen je hbo-tentamens op je eigen eiland</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            Gratis oefenvragen, flitskaarten en oefententamens per vak. Je ziet precies hoe ver je bent, je herhaalt wat je nog niet kent, en je kunt
            het opnemen tegen je klasgenoten.
          </p>
          {/* De drie dingen die drempels wegnemen: gratis, geen e-mail, door een student */}
          <ul className="mt-6 flex flex-wrap gap-2 text-sm">
            <li className="rounded-full bg-emerald-400/15 px-3 py-1 font-semibold text-emerald-300">✓ Helemaal gratis, kost nooit geld</li>
            <li className="rounded-full bg-emerald-400/15 px-3 py-1 font-semibold text-emerald-300">✓ Geen e-mail nodig: alleen je naam en klas</li>
            <li className="rounded-full bg-emerald-400/15 px-3 py-1 font-semibold text-emerald-300">✓ Gemaakt door een student van IVA Business School</li>
          </ul>
          <a href="#vakken" className="mt-8 inline-block rounded-full bg-white px-7 py-3.5 text-base font-semibold text-slate-900 shadow-lg hover:bg-slate-100">
            Oefen op de eilanden →
          </a>
          {/* Promoplaatje (gemaakt in Canva van de foto van het KWA-eiland) */}
          <Image
            src="/promo.jpg"
            alt="Studie-eilanden: het KWA-eiland met vuurtoren bij zonsondergang. Elke vraag brengt je hoger."
            width={1200}
            height={630}
            preload
            className="mt-12 w-full rounded-2xl border border-white/10 shadow-2xl shadow-black/50"
          />
        </div>
      </section>

      {/* Wat kun je hier doen? */}
      <section className="mx-auto max-w-5xl px-5 py-16">
        <h2 className="text-2xl font-semibold text-white">Wat kun je op Studie-eilanden doen?</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {MOGELIJKHEDEN.map((m) => (
            <div key={m.kop} className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <p className="text-2xl">{m.icoon}</p>
              <h3 className="mt-3 text-lg font-semibold text-white">{m.kop}</h3>
              <p className="mt-2 leading-relaxed">{m.tekst}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Kies je vak */}
      <section id="vakken" className="mx-auto max-w-5xl scroll-mt-6 px-5 pb-20">
        <h2 className="text-2xl font-semibold text-white">Kies je vak</h2>
        <p className="mt-2">Klik op een vak om naar het eiland te gaan en meteen te beginnen.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {vakken.map((vak) => {
            const code = vak.afkorting.toLowerCase();
            const aantal = vak.lagen.reduce((som, l) => som + l.vragen.length, 0);
            return (
              <div key={code} className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
                {/* Foto van het eiland (gemaakt vanuit de 3D-weergave); klikken = naar het eiland */}
                <Link href={`/${code}`} className="group block overflow-hidden">
                  <Image
                    src={`/eilanden/${code}.jpg`}
                    alt={`Het 3D-eiland van ${vak.vak}`}
                    width={1024}
                    height={576}
                    className="aspect-video w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-md bg-sky-400/15 px-2 py-0.5 text-sm font-semibold text-sky-300">{vak.afkorting}</span>
                  {vak.periode && <span className="text-sm text-slate-400">Periode {vak.periode}</span>}
                </div>
                <h3 className="mt-3 text-xl font-semibold text-white">{vak.vak}</h3>
                {vak.eiland && <p className="mt-1 text-sm text-slate-400">Eiland: {vak.eiland}</p>}
                <p className="mt-4 text-sm font-semibold text-slate-200">
                  Hoofdstukken ({vak.lagen.length}) · {aantal} oefenvragen
                </p>
                <ol className="mt-2 space-y-1 text-sm">
                  {vak.lagen.map((laag) => (
                    <li key={laag.id}>
                      <span className="text-slate-500">H{laag.nr}</span> {laag.titel}
                    </li>
                  ))}
                </ol>
                <p className="mb-6 mt-3 text-sm">
                  <span className="text-slate-500">Tentamen:</span> {vak.tentamen.vorm}
                </p>
                <Link
                  href={`/${code}`}
                  className="mt-auto inline-block self-start rounded-full bg-white px-6 py-3 font-semibold text-slate-900 hover:bg-slate-100"
                >
                  Oefen {vak.afkorting} op het eiland →
                </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Over deze site: wie, voor wie, en waarom het gratis en zonder e-mail is */}
      <section className="mx-auto max-w-5xl px-5 pb-20">
        <h2 className="text-2xl font-semibold text-white">Over deze site</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h3 className="font-semibold text-white">Door een student, voor studenten</h3>
            <p className="mt-2 text-sm leading-relaxed">
              Studie-eilanden is gemaakt door een student van IVA Business School, voor medestudenten. De vragen gaan over de stof van de vakken
              van IVA.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h3 className="font-semibold text-white">Helemaal gratis</h3>
            <p className="mt-2 text-sm leading-relaxed">Geen abonnement, geen proefperiode, geen reclame. Alles op de site kost niets, nu en later.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h3 className="font-semibold text-white">Geen e-mail nodig</h3>
            <p className="mt-2 text-sm leading-relaxed">
              Oefenen kan zonder account. Wil je in het klassement, dan kies je alleen een naam, je klas en een eigen wachtwoord. Meer gegevens
              vragen we niet.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto max-w-5xl px-5 py-8 text-sm text-slate-500">
          Studie-eilanden · gratis oefensite gemaakt door een student van IVA Business School. Dit is geen officiële site van de school.
        </div>
      </footer>
    </main>
  );
}
