// AI-hulp bij een fout antwoord: we maken een kant-en-klare vraag voor Claude,
// met de vraag, het goede antwoord en de uitleg. De student kan daar verder doorvragen.
// (Later, als de site live is, kan dit misschien een chat in de site zelf worden.)

import type { Vraag } from "@/data/vakken/types";

const MAX_TEKENS = 3500; // een webadres mag niet eindeloos lang zijn

// Opties met streepjes, niet met letters: in de site worden ze gehusseld, dus letters zouden niet kloppen
function antwoordDeel(v: Vraag): string {
  switch (v.type) {
    case "mc":
      return ["Antwoordopties:", ...v.opties.map((o) => `- ${o}`), "", `Goede antwoord: ${v.opties[v.antwoord]}`, `Uitleg: ${v.uitleg}`].join("\n");
    case "meerdere":
      return ["Antwoordopties:", ...v.opties.map((o) => `- ${o}`), "", `Goede antwoorden: ${v.goed.map((i) => v.opties[i]).join("; ")}`, `Uitleg: ${v.uitleg}`].join("\n");
    case "koppel":
      return ["Goede koppeling:", ...v.items.map((it) => `- ${it.tekst} → ${v.groepen[it.groep]}`), `Uitleg: ${v.uitleg}`].join("\n");
    case "volgorde":
      return ["Goede volgorde:", ...v.stappen.map((s, i) => `${i + 1}. ${s}`), `Uitleg: ${v.uitleg}`].join("\n");
    case "casus":
      return [`Modelantwoord:\n${v.modelantwoord}`, "", `Checklist: ${v.checklist.join("; ")}`].join("\n");
  }
}

export function maakHulpVraag(v: Vraag, vak: string, hoofdstuk: string): string {
  const kop = hoofdstuk.replace(/\s·\s\d+\/\d+$/, ""); // "· 1/3" (vraag in het rondje) hoort er niet bij
  const tekst = [
    `Ik oefen voor mijn HBO-tentamen ${vak} (${kop}). Ik had deze vraag fout en snap het nog niet goed.`,
    "",
    v.type === "casus" && v.casus ? `Casus: ${v.casus}` : "",
    `Vraag: ${v.vraag}`,
    "",
    antwoordDeel(v),
    "",
    "Leg in gewone taal en kort uit waarom dit het goede antwoord is, met een voorbeeld uit de praktijk. Stel me daarna één controlevraag om te kijken of ik het snap. Ik vertel je ook wat ik zelf dacht.",
  ]
    .filter((regel, i, alle) => regel !== "" || alle[i - 1] !== "")
    .join("\n");
  return tekst.length > MAX_TEKENS ? tekst.slice(0, MAX_TEKENS) + "…" : tekst;
}

export function claudeLink(tekst: string): string {
  return `https://claude.ai/new?q=${encodeURIComponent(tekst)}`;
}
