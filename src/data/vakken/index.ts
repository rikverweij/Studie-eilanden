// Alle vakken van de site. Een nieuw vak toevoegen = een nieuw .json-bestand
// in deze map maken en het hieronder in de lijst zetten.

import type { Vak } from "./types";
import kwaData from "./kwa.json";
import opsData from "./ops.json";

export const kwa = kwaData as Vak;
export const ops = opsData as Vak;

export const vakken: Vak[] = [kwa, ops];
