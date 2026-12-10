// Eén pagina per vak: /kwa, /ops, ...
// Bovenaan het 3D-eiland (meteen spelen), daaronder gewone tekst over het vak.
// Die tekst is vooral voor Google: een 3D-eiland kan Google niet "lezen", tekst wel.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { BergWeergave } from "@/components/berg/BergWeergave";
import { boeken, vakken } from "@/data/vakken";
import type { Vak } from "@/data/vakken/types";

type Props = { params: Promise<{ vak: string }> };

// Welke vakpagina's er zijn (Next.js maakt ze bij het bouwen alvast klaar)
export function generateStaticParams() {
  return vakken.map((v) => ({ vak: v.afkorting.toLowerCase() }));
}

function zoekVak(code: string): Vak | undefined {
  return vakken.find((v) => v.afkorting.toLowerCase() === code);
}

// Titel en beschrijving voor Google, per vak
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const vak = zoekVak((await params).vak);
  if (!vak) return {};
  const aantal = vak.lagen.reduce((som, l) => som + l.vragen.length, 0);
  const titel = `Oefenvragen ${vak.vak} (${vak.afkorting}) – gratis hbo-oefentoets`;
  const beschrijving = `Oefen ${vak.vak} met ${aantal} gratis oefenvragen en casussen op hbo-niveau, per hoofdstuk: ${vak.lagen
    .map((l) => l.titel)
    .join(", ")}. Met flitskaarten, quiz, oefententamen en een klassement.`;
  const pad = `/${vak.afkorting.toLowerCase()}`;
  return {
    title: titel,
    description: beschrijving,
    alternates: { canonical: pad },
    openGraph: { title: titel, description: beschrijving, url: pad, siteName: "Studie-eilanden", locale: "nl_NL", type: "website" },
  };
}

// De pagina zelf: het deel dat het vak uit het webadres leest staat in een Suspense-blok
// (zo wil deze Next.js-versie het; Google krijgt de tekst toch, want /kwa en /ops worden vooraf gemaakt)
export default function VakPagina({ params }: Props) {
  return (
    <Suspense fallback={<main className="h-dvh bg-slate-900" />}>
      <VakInhoud params={params} />
    </Suspense>
  );
}

async function VakInhoud({ params }: Props) {
  const code = (await params).vak;
  const vak = zoekVak(code);
  if (!vak) notFound();
  const aantal = vak.lagen.reduce((som, l) => som + l.vragen.length, 0);

  return (
    <main className="bg-slate-900">
      {/* Het eiland: meteen spelen */}
      <section className="relative h-[88dvh]">
        <BergWeergave vak={vak} boek={boeken[code]} />
        <nav className="absolute left-1/2 top-3 flex -translate-x-1/2 gap-1 rounded-xl bg-slate-900/80 p-1 backdrop-blur sm:top-5">
          <Link href="/" title="Naar de hoofdpagina" className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-3 text-sm font-semibold text-slate-200 hover:bg-white/15">
            <Logo grootte={26} className="rounded-[6px]" />
            Home
          </Link>
          {vakken.map((v) => {
            const c = v.afkorting.toLowerCase();
            return (
              <Link
                key={c}
                href={`/${c}`}
                title={v.vak}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${c === code ? "bg-white text-slate-900" : "text-slate-200 hover:bg-white/15"}`}
              >
                {v.afkorting}
              </Link>
            );
          })}
        </nav>
      </section>

      {/* Tekst over het vak (voor Google en voor wie wil lezen wat er op het eiland zit) */}
      <article className="mx-auto max-w-3xl px-5 py-14 text-slate-300">
        <p className="text-sm uppercase tracking-wider text-sky-300">Studie-eilanden · {vak.afkorting}</p>
        <h1 className="mt-1 text-3xl font-semibold text-white">Gratis oefenvragen {vak.vak}</h1>
        <p className="mt-4 leading-relaxed">
          Oefen voor je tentamen {vak.vak} ({vak.afkorting}) op hbo-niveau. Op het eiland hierboven loop je een pad van vakjes af: elk vakje is
          een kort rondje oefenvragen, elk hoofdstuk heeft een eigen kleur en bovenaan wacht een oefententamen met een casus. In totaal zijn er{" "}
          {aantal} vragen: meerkeuze, koppelen, volgorde en open casusvragen met modelantwoord. Je kunt ook oefenen met flitskaarten en een quiz,
          en met je klas strijden in het klassement.
        </p>

        <h2 className="mt-10 text-xl font-semibold text-white">Over het tentamen</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>Vorm: {vak.tentamen.vorm}</li>
          <li>Wat er getoetst wordt: {vak.tentamen.toetst.join(", ")}</li>
          {vak.tentamen.tijd_minuten && <li>Tijd: {vak.tentamen.tijd_minuten} minuten</li>}
        </ul>
        <p className="mt-3 leading-relaxed">{vak.tentamen.kernvraag}</p>

        <h2 className="mt-10 text-xl font-semibold text-white">Hoofdstukken</h2>
        {vak.lagen.map((laag) => (
          <section key={laag.id} className="mt-6">
            <h3 className="text-lg font-semibold text-white">
              H{laag.nr}. {laag.titel}
            </h3>
            <p className="mt-1 text-sm text-slate-400">{laag.vragen.length} oefenvragen</p>
            <p className="mt-2 leading-relaxed">{laag.samenvatting}</p>
            <p className="mt-3 text-sm font-semibold text-slate-200">Voorbeeldvragen</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {laag.vragen
                .filter((v) => v.type === "mc" && (v.niveau ?? 1) <= 2)
                .slice(0, 3)
                .map((v) => (
                  <li key={v.id}>{v.vraag}</li>
                ))}
            </ul>
          </section>
        ))}

        <h2 className="mt-10 text-xl font-semibold text-white">Oefententamen: {vak.eindcasus.titel.replace(/^De top:\s*/, "")}</h2>
        <p className="mt-2 leading-relaxed">
          Als je alle vakjes gehaald hebt, gaat de top open: een oefententamen met {vak.eindcasus.vragen.length} casusvragen, zoals op het echte
          tentamen.
        </p>

        <a href="#" className="mt-10 inline-block rounded-full bg-white px-6 py-3 font-semibold text-slate-900 hover:bg-slate-100">
          Naar het eiland en begin met oefenen
        </a>
        <p className="mt-8 text-sm text-slate-500">
          Studie-eilanden is gratis. Ook beschikbaar:{" "}
          {vakken
            .filter((v) => v.afkorting.toLowerCase() !== code)
            .map((v) => (
              <Link key={v.afkorting} href={`/${v.afkorting.toLowerCase()}`} className="underline hover:text-white">
                oefenvragen {v.vak}
              </Link>
            ))}
          .
        </p>
      </article>
    </main>
  );
}
