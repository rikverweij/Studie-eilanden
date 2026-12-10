// Controle: verraadt de lengte van een antwoord welk antwoord goed is?
// Gebruik:  node scripts/check-lengte.mjs          (overzicht per vak)
//           node scripts/check-lengte.mjs --lijst  (ook elke verdachte vraag)
//
// Meerkeuze ("mc"):  hoe vaak is het goede antwoord het langste? Doel: 25–35%
//                    (bij 4 opties is toeval 25%). En geen goed antwoord dat
//                    meer dan 30% langer is dan de langste foute optie.
// Meerdere goed:     zijn de goede opties gemiddeld veel langer dan de foute?
//                    Verdacht als goed gemiddeld >30% langer is.

import { readdirSync, readFileSync } from "node:fs";

const MAP = new URL("../src/data/vakken/", import.meta.url);
const lijst = process.argv.includes("--lijst");
const gem = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

let fout = false;
for (const bestand of readdirSync(MAP).filter((f) => f.endsWith(".json") && !f.includes("samenvatting"))) {
  const vak = JSON.parse(readFileSync(new URL(bestand, MAP), "utf8"));
  const vragen = [...(vak.lagen ?? []).flatMap((l) => l.vragen), ...(vak.eindcasus?.vragen ?? [])];

  const mc = vragen.filter((v) => v.type === "mc");
  const langste = [];
  const veelLanger = [];
  for (const v of mc) {
    const goed = v.opties[v.antwoord].length;
    const rest = Math.max(...v.opties.filter((_, i) => i !== v.antwoord).map((o) => o.length));
    if (goed >= rest) langste.push(v.id);
    if (goed > rest * 1.3) veelLanger.push(`${v.id} (${Math.round((goed / rest - 1) * 100)}%)`);
  }

  const meer = vragen.filter((v) => v.type === "meerdere");
  const meerVerdacht = [];
  for (const v of meer) {
    const g = gem(v.goed.map((i) => v.opties[i].length));
    const f = v.opties.filter((_, i) => !v.goed.includes(i));
    if (f.length && g > gem(f.map((o) => o.length)) * 1.3) meerVerdacht.push(v.id);
  }

  const pct = mc.length ? Math.round((langste.length / mc.length) * 100) : 0;
  const ok = pct <= 35 && veelLanger.length === 0 && meerVerdacht.length === 0;
  if (!ok) fout = true;
  console.log(`\n${ok ? "✅" : "❌"} ${bestand}`);
  console.log(`   meerkeuze: goed = langste bij ${langste.length}/${mc.length} (${pct}%, doel 25–35%)`);
  console.log(`   meerkeuze: goed >30% langer dan alle afleiders: ${veelLanger.length}`);
  console.log(`   meerdere goed: goede opties gemiddeld >30% langer: ${meerVerdacht.length}/${meer.length}`);
  if (lijst) {
    if (veelLanger.length) console.log(`   te lang: ${veelLanger.join(", ")}`);
    if (langste.length) console.log(`   goed = langste: ${langste.join(", ")}`);
    if (meerVerdacht.length) console.log(`   meerdere verdacht: ${meerVerdacht.join(", ")}`);
  }
}
process.exitCode = fout ? 1 : 0;
