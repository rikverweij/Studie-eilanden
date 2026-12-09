// Van elke vraag een flitskaart maken: een voorkant (de vraag) en een achterkant (het antwoord).
// Zo kun je dezelfde vragen ook als flitskaarten of in een tabel oefenen.

import type { Vraag } from "@/data/vakken/types";

export type Flitskaart = {
  voor: string; // de vraag (met de opties eronder, als die er zijn)
  antwoord: string; // het goede antwoord, kort
  uitleg: string; // extra uitleg of het modelantwoord
};

const lijst = (regels: string[]) => regels.map((r) => `• ${r}`).join("\n");

export function maakFlitskaart(v: Vraag): Flitskaart {
  switch (v.type) {
    case "mc":
      return { voor: `${v.vraag}\n\n${lijst(v.opties)}`, antwoord: v.opties[v.antwoord], uitleg: v.uitleg };
    case "meerdere":
      return { voor: `${v.vraag}\n\n${lijst(v.opties)}`, antwoord: lijst(v.goed.map((i) => v.opties[i])), uitleg: v.uitleg };
    case "koppel":
      return {
        voor: `${v.vraag}\n\nGroepen: ${v.groepen.join(" · ")}\n\n${lijst(v.items.map((it) => it.tekst))}`,
        antwoord: v.items.map((it) => `${it.tekst} → ${v.groepen[it.groep]}`).join("\n"),
        uitleg: v.uitleg,
      };
    case "volgorde":
      return { voor: v.vraag, antwoord: v.stappen.map((s, i) => `${i + 1}. ${s}`).join("\n"), uitleg: v.uitleg };
    case "casus":
      return {
        voor: v.casus ? `${v.casus}\n\n${v.vraag}` : v.vraag,
        antwoord: lijst(v.checklist),
        uitleg: v.modelantwoord,
      };
  }
}
