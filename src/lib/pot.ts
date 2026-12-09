// De "pot" van een hoofdstuk: alle vragen van die laag.
// Een vakje op de berg is geen vaste vraag, maar een kort rondje vragen uit de pot.
// Zo blijft het pad even lang, en krijg je bij opnieuw spelen andere vragen.

import type { Laag, Niveau, Vraag } from "@/data/vakken/types";
import { isBeklommen } from "./herhaling";
import type { Dagen } from "./voortgang";

export const VRAGEN_PER_RONDJE = 3;

// Een hoofdstuk is beklommen als alle vakjes gehaald zijn én je dit deel van de pot
// op meerdere dagen goed had (zie BEKLOMMEN_NA_DAGEN in herhaling.ts)
export const BEKLOMMEN_DEEL = 0.75;

// Hoeveel vakjes heeft deze laag op het pad? (staat vast in het vak-bestand)
export function aantalVakjes(laag: Laag): number {
  return laag.vakjes ?? Math.min(laag.vragen.length, 6);
}

// Elk vakje krijgt een eigen naam voor de opslag, bijv. "h2-v3"
export function vakjeId(laag: Laag, k: number): string {
  return `${laag.id}-v${k + 1}`;
}

// Welke niveaus horen bij vakje k van een laag met n vakjes?
// Het pad gaat van makkelijk naar moeilijk; het laatste vakje is altijd een niveau-3-casus.
export function niveausVoorVakje(k: number, n: number): Niveau[] {
  if (k === n - 1) return [3];
  const r = n <= 2 ? 0 : k / (n - 2); // 0 = eerste vakje, 1 = voorlaatste
  if (r < 0.25) return [1, 1, 1];
  if (r < 0.5) return [1, 1, 2];
  if (r < 0.75) return [1, 2, 2];
  return [2, 2, 2];
}

// Trek een rondje voor vakje k. Voorkeur voor vragen die je nog weinig goed had
// en die je deze sessie nog niet zag; daarbinnen toeval.
export function trekRondje(laag: Laag, k: number, dagen: Dagen, recent: Set<string>): Vraag[] {
  const score = new Map(
    laag.vragen.map((v) => [v.id, (dagen[v.id]?.length ?? 0) + (recent.has(v.id) ? 2 : 0) + Math.random()]),
  );
  const opScore = (a: Vraag, b: Vraag) => score.get(a.id)! - score.get(b.id)!;
  const gekozen: Vraag[] = [];

  for (const niveau of niveausVoorVakje(k, aantalVakjes(laag))) {
    // hooguit één open casus per rondje (anders duurt een rondje te lang)
    const vrij = laag.vragen.filter(
      (v) => !gekozen.includes(v) && !(v.type === "casus" && gekozen.some((g) => g.type === "casus")),
    );
    // eerst het gewenste niveau; is dat op, dan het dichtstbijzijnde niveau
    const afstand = (v: Vraag) => Math.abs((v.niveau ?? 2) - niveau);
    const keuze = [...vrij].sort((a, b) => afstand(a) - afstand(b) || opScore(a, b))[0];
    if (keuze) gekozen.push(keuze);
  }
  return gekozen;
}

// Is dit vakje gehaald? Ook oude voortgang telt mee: vroeger was een vakje één vraag,
// en bewaarden we vraag-id's. Zoveel vragen als je toen in deze laag had, zoveel vakjes tellen nu als gehaald.
export function vakjesGehaald(laag: Laag, gehaald: Set<string>): boolean[] {
  const vraagIds = new Set(laag.vragen.map((v) => v.id));
  const oud = [...gehaald].filter((id) => vraagIds.has(id)).length;
  return Array.from({ length: aantalVakjes(laag) }, (_, k) => gehaald.has(vakjeId(laag, k)) || k < oud);
}

export function laagBeklommen(laag: Laag, vakjes: boolean[], dagen: Dagen): boolean {
  if (!vakjes.every(Boolean)) return false;
  const vast = laag.vragen.filter((v) => isBeklommen(dagen[v.id])).length;
  return vast >= Math.ceil(laag.vragen.length * BEKLOMMEN_DEEL);
}
