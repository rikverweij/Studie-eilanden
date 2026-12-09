// De "wiskunde" achter de berg: hoe hoog is de grond op elke plek,
// en waar komen de vakjes van het pad te liggen.

export const BERG = {
  straal: 12, // hoe breed de berg is (tot waar het gras loopt)
  hoogtePerLaag: 1.25, // hoe hoog elke trap/laag is
  strandHoogte: 0.4,
};

// Een vaste "willekeurige" getallenreeks, zodat de berg er elke keer hetzelfde uitziet
export function willekeurig(zaad: number) {
  let s = zaad;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Maakt de rand van de berg grillig in plaats van een perfecte cirkel
function vervorming(hoek: number) {
  return 1 + 0.08 * Math.sin(3 * hoek + 0.4) + 0.05 * Math.sin(5 * hoek + 1.3) + 0.03 * Math.sin(9 * hoek);
}

function zacht(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Hoogte van de grond op punt (x, z) voor een berg met "aantalLagen" lagen
export function hoogte(x: number, z: number, aantalLagen: number) {
  const { straal, hoogtePerLaag, strandHoogte } = BERG;
  const hoek = Math.atan2(z, x);
  const afstand = Math.sqrt(x * x + z * z) * vervorming(hoek);
  const ruis = 0.07 * Math.sin(x * 1.7) * Math.cos(z * 1.3) + 0.04 * Math.sin(x * 4.1 + z * 3.3);

  // Buiten de berg: strand dat de zee in loopt
  if (afstand > straal) {
    return Math.max(-1.5, strandHoogte - (afstand - straal) * 0.45) + ruis * 0.3;
  }

  // Op de berg: trappen (terrassen), één per laag, plus een plateau op de top
  const band = straal / (aantalLagen + 1);
  const u = (straal - afstand) / band;
  const trede = Math.floor(u);
  const deel = u - trede;
  const onder = strandHoogte + trede * hoogtePerLaag;
  // De eerste 30% van elke band is de steile rotswand omhoog
  return onder + zacht(0, 0.3, deel) * hoogtePerLaag + ruis;
}

export type Vakje = {
  x: number;
  y: number;
  z: number;
  hoek: number;
  laag: number; // index van de laag (0 = eerste hoofdstuk)
  nummer: number; // vakje nummer binnen die laag
};

// Bereken de plek van elk vakje: per laag een stuk pad over het terras
export function vakjesPad(vragenPerLaag: number[]) {
  const { straal } = BERG;
  const aantalLagen = vragenPerLaag.length;
  const band = straal / (aantalLagen + 1);
  const lijst: Vakje[] = [];
  let hoek = 0.9;

  vragenPerLaag.forEach((aantal, laag) => {
    // midden van het vlakke deel van dit terras
    const afstandMidden = straal - band * (laag + 1) + band * 0.38;
    for (let i = 0; i < aantal; i++) {
      const r = afstandMidden / vervorming(hoek);
      const x = Math.cos(hoek) * r;
      const z = Math.sin(hoek) * r;
      lijst.push({ x, z, y: hoogte(x, z, aantalLagen), hoek, laag, nummer: i });
      hoek += 1.15 / Math.max(r, 1.5); // ongeveer gelijke afstand tussen vakjes
    }
    hoek += 0.35 / Math.max(afstandMidden, 1.5); // kleine sprong: de trap naar de volgende laag
  });

  return lijst;
}
