// Hier staan alle eilanden van de kaart.
// Elk eiland is één vak. Wil je een eiland aanpassen of toevoegen? Dat doe je hier.

// Het "thema" bepaalt welke tekening er op het eiland staat.
export type Thema =
  | "markt" // economie / financiën
  | "vuurtoren" // kwaliteit, veiligheid, regels
  | "haven" // internationaal, handel over zee
  | "vakwerk" // Duits
  | "handelspost" // verkoop / accountmanagement
  | "fabriek"; // operations, processen

export type Eiland = {
  id: string; // korte naam voor in de webadressen, zonder spaties
  naam: string; // naam van het eiland op de kaart
  vak: string; // het vak dat bij dit eiland hoort
  thema: Thema;
  grond: string; // kleur van het gras op het eiland
  hoofdstukken: number; // aantal stops op het eiland
  // Plek op de kaart: "breed" = computer, "smal" = telefoon
  breed: { x: number; y: number };
  smal: { x: number; y: number };
};

// Dit zijn voorbeeld-eilanden. De echte vakken en hoofdstukken vullen we later in.
export const eilanden: Eiland[] = [
  {
    id: "fma",
    naam: "Marktheuvel",
    vak: "FMA",
    thema: "markt",
    grond: "#8cc56b",
    hoofdstukken: 6,
    breed: { x: 170, y: 150 },
    smal: { x: 130, y: 120 },
  },
  {
    id: "kwa",
    naam: "Vuurtoreneiland",
    vak: "KWA",
    thema: "vuurtoren",
    grond: "#9ccc65",
    hoofdstukken: 5,
    breed: { x: 490, y: 115 },
    smal: { x: 270, y: 300 },
  },
  {
    id: "ib",
    naam: "Containerkust",
    vak: "International Business",
    thema: "haven",
    grond: "#7cb87a",
    hoofdstukken: 6,
    breed: { x: 820, y: 165 },
    smal: { x: 130, y: 480 },
  },
  {
    id: "ops",
    naam: "Tandwieleiland",
    vak: "OPS",
    thema: "fabriek",
    grond: "#93c47d",
    hoofdstukken: 7,
    breed: { x: 820, y: 440 },
    smal: { x: 270, y: 660 },
  },
  {
    id: "am",
    naam: "Handelspost",
    vak: "Accountmanagement",
    thema: "handelspost",
    grond: "#a5c96a",
    hoofdstukken: 4,
    breed: { x: 500, y: 480 },
    smal: { x: 130, y: 840 },
  },
  {
    id: "duits",
    naam: "Vakwerkdorp",
    vak: "Duits",
    thema: "vakwerk",
    grond: "#86c06c",
    hoofdstukken: 5,
    breed: { x: 180, y: 455 },
    smal: { x: 270, y: 1020 },
  },
];
