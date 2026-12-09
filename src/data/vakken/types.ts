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

export type CasusVraag = {
  id: string;
  niveau?: Niveau;
  type: "casus";
  vraag: string;
  modelantwoord: string; // een nieuwe regel maak je met \n
  // Optioneel: voorbeeldantwoorden met of ze goed of fout zijn, en waarom
  valkuilen?: { antwoord: string; goed: boolean; waarom: string }[];
};

export type Vraag = MeerkeuzeVraag | CasusVraag;

export type Laag = {
  nr: number;
  id: string;
  titel: string;
  samenvatting: string;
  vragen: Vraag[];
};

export type Vak = {
  vak: string;
  afkorting: string;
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
