// De "vorm" van een vak-bestand (zoals kwa.json).
// TypeScript controleert hiermee of elk vak-bestand de juiste onderdelen heeft.

// Moeilijkheid: 1 = basis (wat is het?), 2 = toepassen (herken het in een situatie),
// 3 = analyseren (hoe en waarom werkt het, adviseer, wees kritisch). Binnen een laag
// komen de vragen van makkelijk naar moeilijk op het pad.
export type Niveau = 1 | 2 | 3;

export type MeerkeuzeVraag = {
  id: string;
  niveau?: Niveau;
  type: "mc";
  vraag: string;
  opties: string[];
  antwoord: number; // welke optie goed is (0 = de eerste)
  uitleg: string;
};

// Open vraag. Regels voor een goede open vraag:
// - "casus": een situatie met concrete feiten (namen, getallen, wat er gebeurde)
// - "vraag": een duidelijke opdracht (hoeveel punten, welke theorie, welke deelvragen)
// - "checklist": wat er in een goed antwoord moet staan; de student vinkt aan wat hij had
// - "nodig": hoeveel punten van de checklist je minstens moet hebben om verder te klimmen
export type CasusVraag = {
  id: string;
  niveau?: Niveau;
  type: "casus";
  casus?: string;
  vraag: string;
  modelantwoord: string; // een nieuwe regel maak je met \n
  checklist: string[];
  nodig: number;
  // Tentamenwaardig: zo diep als Riks eigen vragen (h3-5 aanrijding, h6-6 audit): casus met feiten,
  // modelantwoord in stappen met theorie en kritische conclusie, 5–6 checklistpunten, valkuilen.
  // Alleen deze casussen komen in het oefententamen.
  tentamen?: boolean;
  // Optioneel: voorbeeldantwoorden met of ze goed of fout zijn, en waarom
  valkuilen?: { antwoord: string; goed: boolean; waarom: string }[];
};

// Koppelen: zet elk item bij de juiste groep
export type KoppelVraag = {
  id: string;
  niveau?: Niveau;
  type: "koppel";
  vraag: string;
  groepen: string[];
  items: { tekst: string; groep: number }[]; // groep = nummer in "groepen" (0 = de eerste)
  uitleg: string;
};

// Volgorde: zet de stappen in de goede volgorde ("stappen" staat al goed; de site husselt ze)
export type VolgordeVraag = {
  id: string;
  niveau?: Niveau;
  type: "volgorde";
  vraag: string;
  stappen: string[];
  uitleg: string;
};

// Meerdere goed: kies álle juiste antwoorden
export type MeerdereVraag = {
  id: string;
  niveau?: Niveau;
  type: "meerdere";
  vraag: string;
  opties: string[];
  goed: number[]; // nummers van de goede opties (0 = de eerste)
  uitleg: string;
};

export type Vraag = MeerkeuzeVraag | CasusVraag | KoppelVraag | VolgordeVraag | MeerdereVraag;

export type Laag = {
  nr: number;
  id: string;
  titel: string;
  samenvatting: string;
  // Hoeveel vakjes deze laag op het pad heeft. Elk vakje trekt een rondje uit "vragen" (de pot).
  vakjes?: number;
  vragen: Vraag[];
};

export type Vak = {
  vak: string;
  afkorting: string;
  periode?: string; // in welke onderwijsperiode het vak valt, bijv. "3.1"
  eiland?: string; // korte beschrijving van het eiland (voor de hoofdpagina)
  versie: string;
  let_op?: string;
  top: { naam: string; beschrijving: string };
  tentamen: {
    vorm: string;
    toetst: string[];
    kernvraag: string;
    taal: string;
    tijd_minuten: number | null;
  };
  lagen: Laag[];
  eindcasus: { titel: string; casus: string; vragen: Vraag[] };
};

// Je eigen boeksamenvatting, per hoofdstuk en paragraaf (voor het open-boekpaneel in het oefententamen)
export type Boek = {
  bron: string;
  hoofdstukken: { nr: number; titel: string; secties: { kop: string; tekst: string }[] }[];
};
