// Maakt de SQL-regels met alle vakjes van alle vakken, voor het klassement in Supabase.
// Gebruik: node scripts/vakjes-sql.mjs   -> plak de uitvoer in de SQL Editor van Supabase.
// Draai dit opnieuw als er een vak bijkomt of het aantal vakjes van een hoofdstuk verandert.
// (Zelfde regels als aantalVakjes en vakjeId in src/lib/pot.ts.)

import { readdirSync, readFileSync } from "node:fs";

const map = new URL("../src/data/vakken/", import.meta.url);
const regels = [];
for (const bestand of readdirSync(map).filter((b) => b.endsWith(".json"))) {
  const vak = JSON.parse(readFileSync(new URL(bestand, map), "utf8"));
  if (!vak.lagen || !vak.afkorting) continue; // bijv. een samenvatting, geen vak
  const code = vak.afkorting.toLowerCase();
  for (const laag of vak.lagen) {
    const aantal = laag.vakjes ?? Math.min(laag.vragen.length, 6);
    for (let k = 0; k < aantal; k++) regels.push(`('${code}', '${laag.id}-v${k + 1}')`);
  }
}
console.log(`insert into public.vakjes (vak, vakje) values\n  ${regels.join(",\n  ")}\non conflict do nothing;`);
