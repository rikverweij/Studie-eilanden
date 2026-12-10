// Alle vakken van de site. Een nieuw vak toevoegen = een nieuw .json-bestand
// in deze map maken en het hieronder in de lijst zetten.

import type { Boek, Vak } from "./types";
import kwaData from "./kwa.json";
import opsData from "./ops.json";
import kwaSamenvatting from "./kwa-samenvatting.json";

export const kwa = kwaData as Vak;
export const ops = opsData as Vak;

export const vakken: Vak[] = [kwa, ops];

// Boeksamenvattingen per vak (voor het open-boekpaneel); OPS heeft er nog geen
export const boeken: Record<string, Boek> = { kwa: kwaSamenvatting as Boek };
