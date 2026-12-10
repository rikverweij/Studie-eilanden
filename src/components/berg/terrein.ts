// De "wiskunde" achter het eiland: hoe hoog is de grond op elke plek,
// waar loopt het wandelpad en waar komen de vakjes te liggen.
//
// Het eiland is overal hetzelfde ontwerp (alleen het aantal vakjes verschilt per vak),
// daarom rekenen we de hoogtes één keer uit en bewaren we ze in een "hoogtekaart".

export const EILAND = {
  kustStraal: 15.5, // tot waar het land loopt (gemiddeld)
  topHoogte: 9.5, // hoe hoog de berg ongeveer is
  havenHoek: 0.8, // aan welke kant de baai met de haven ligt (bij het begin van het pad)
  grootte: 52, // breedte van het stuk dat we uitrekenen (van -26 tot +26)
  punten: 347, // aantal meetpunten per rij (meer = gedetailleerder, maar trager)
};

// Een vaste "willekeurige" getallenreeks, zodat het eiland er elke keer hetzelfde uitziet
export function willekeurig(zaad: number) {
  let s = zaad;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function zacht(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// ---------- Ruis: vloeiende "willekeurige" bobbels, zoals echte heuvels ----------
function hash(ix: number, iy: number) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function hoekje(ix: number, iy: number, fx: number, fy: number) {
  const h = hash(ix, iy) & 7;
  const gx = [1, -1, 1, -1, 1.41, -1.41, 0, 0][h];
  const gy = [1, 1, -1, -1, 0, 0, 1.41, -1.41][h];
  return gx * fx + gy * fy;
}

// Eén laag ruis, uitkomst ongeveer tussen -1 en 1
export function ruis(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hoekje(ix, iy, fx, fy);
  const b = hoekje(ix + 1, iy, fx - 1, fy);
  const c = hoekje(ix, iy + 1, fx, fy - 1);
  const d = hoekje(ix + 1, iy + 1, fx - 1, fy - 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 0.9;
}

// Meerdere lagen ruis op elkaar: grote bulten + kleinere bobbels ("fbm")
export function lagenRuis(x: number, y: number, lagen: number) {
  let som = 0;
  let sterkte = 0.5;
  let schaal = 1;
  for (let i = 0; i < lagen; i++) {
    som += ruis(x * schaal + i * 17.3, y * schaal - i * 9.1) * sterkte;
    schaal *= 2.03;
    sterkte *= 0.5;
  }
  return som;
}

// Ruis met scherpe richels: geeft bergkammen en geulen (zoals erosie)
export function richelRuis(x: number, y: number, lagen: number) {
  let som = 0;
  let sterkte = 0.55;
  let schaal = 1;
  let gewicht = 1;
  for (let i = 0; i < lagen; i++) {
    let n = 1 - Math.abs(ruis(x * schaal + i * 5.7, y * schaal + i * 3.1));
    n *= n * gewicht;
    gewicht = Math.min(1, n * 1.6);
    som += n * sterkte;
    schaal *= 2.1;
    sterkte *= 0.5;
  }
  return som;
}

// ---------- Het meer op een plateau, met een beekje naar de rotswand (waterval) ----------
export const MEER = {
  hoek: -0.35, // richting vanaf het midden van het eiland
  straal: 12.5, // hoe ver van het midden
  plateauY: 3.0, // hoogte van de hoogvlakte rond het meer
  waterY: 2.85, // hoogte van het wateroppervlak
  meerStraal: 1.7,
  plateauStraal: 4.0,
};
export const MEER_MIDDEN = { x: Math.cos(MEER.hoek) * MEER.straal, z: Math.sin(MEER.hoek) * MEER.straal };
export const MEER_RICHTING = { x: Math.cos(MEER.hoek), z: Math.sin(MEER.hoek) }; // waar het beekje heen stroomt

// Afstand tot het midden van het meer (met een beetje ruis, zodat de oever niet perfect rond is)
export function meerAfstand(x: number, z: number) {
  return Math.hypot(x - MEER_MIDDEN.x, z - MEER_MIDDEN.z) + lagenRuis(x * 0.6, z * 0.6, 2) * 0.5;
}

function metMeer(x: number, z: number, y: number) {
  const md = meerAfstand(x, z);
  if (md > MEER.plateauStraal + 4) return y;
  // hoogvlakte
  const plateau = 1 - zacht(MEER.plateauStraal - 0.4, MEER.plateauStraal + 0.4, md);
  y += (MEER.plateauY + lagenRuis(x * 0.4 + 5, z * 0.4, 2) * 0.15 - y) * plateau;
  // de kom van het meer
  const bodem = MEER.waterY - 0.55 * (1 - zacht(0, MEER.meerStraal, md));
  y = Math.min(y, bodem + (y - bodem) * zacht(MEER.meerStraal - 0.25, MEER.meerStraal + 0.35, md));
  // geul van het beekje: recht naar buiten, tot over de rand
  const px = x - MEER_MIDDEN.x;
  const pz = z - MEER_MIDDEN.z;
  const langs = Math.min(MEER.plateauStraal + 1, Math.max(0, px * MEER_RICHTING.x + pz * MEER_RICHTING.z));
  const dwars = Math.hypot(px - MEER_RICHTING.x * langs, pz - MEER_RICHTING.z * langs);
  const bed = MEER.waterY - 0.15;
  y = Math.min(y, bed + (y - bed) * zacht(0.2, 0.55, dwars));
  // een kleine inham onder de waterval, zodat het water in zee valt
  const ix = px - MEER_RICHTING.x * (MEER.plateauStraal + 1.6);
  const iz = pz - MEER_RICHTING.z * (MEER.plateauStraal + 1.6);
  const id = Math.hypot(ix, iz) + lagenRuis(x * 0.9, z * 0.9, 2) * 0.4;
  return Math.min(y, -0.6 + (y + 0.6) * zacht(0.5, 1.9, id));
}

// ---------- De haven: vlakke kade en een diep bassin voor de boten ----------
export const HAVEN = {
  kadeStraal: 14.8, // waar de kademuur staat (afstand tot het midden)
  kadeHoogte: 0.55,
  kadeHalfLang: 3, // halve lengte van de kade
  bassinDiepte: -1.3,
};
export const HAVEN_RICHTING = { x: Math.cos(EILAND.havenHoek), z: Math.sin(EILAND.havenHoek) }; // van het land naar zee
export const HAVEN_DWARS = { x: -HAVEN_RICHTING.z, z: HAVEN_RICHTING.x }; // langs de kade
export const HAVEN_KADE = { x: HAVEN_RICHTING.x * HAVEN.kadeStraal, z: HAVEN_RICHTING.z * HAVEN.kadeStraal };

function metHaven(x: number, z: number, y: number) {
  const dx = x - HAVEN_KADE.x;
  const dz = z - HAVEN_KADE.z;
  const uit = dx * HAVEN_RICHTING.x + dz * HAVEN_RICHTING.z; // + = zee in
  const langs = Math.abs(dx * HAVEN_DWARS.x + dz * HAVEN_DWARS.z);
  if (uit < -4 || uit > 9 || langs > 5) return y;
  // bassin: diep water voor de kade
  const bassin = zacht(0, 0.5, uit) * (1 - zacht(2.6, 3.8, langs)) * (1 - zacht(6, 8.5, uit));
  y += (Math.min(y, HAVEN.bassinDiepte) - y) * bassin;
  // kade: vlak plein achter de kademuur
  const kade = (1 - zacht(HAVEN.kadeHalfLang - 0.6, HAVEN.kadeHalfLang + 0.2, langs)) * zacht(-2.6, -1.7, uit) * (1 - zacht(-0.05, 0.05, uit));
  return y + (HAVEN.kadeHoogte - y) * kade;
}

function hoekVerschil(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Hoe ver de kust van het midden ligt, per richting (met een baai voor de haven)
function kustStraal(hoek: number) {
  const golving = 1 + 0.06 * Math.sin(2 * hoek + 1) + 0.05 * Math.sin(3 * hoek + 0.4) + 0.025 * Math.sin(7 * hoek + 2);
  const baai = 2.6 * Math.exp(-((hoekVerschil(hoek, EILAND.havenHoek) / 0.2) ** 2));
  return EILAND.kustStraal * golving - baai;
}

// Hoogte van de grond zonder het pad (en nog zonder vlakke top)
function ruweHoogte(x: number, z: number) {
  // Het midden een beetje verschuiven met ruis, zodat de berg niet perfect rond is
  const wx = x + 1.8 * lagenRuis(x * 0.08 + 3, z * 0.08, 3);
  const wz = z + 1.8 * lagenRuis(x * 0.08, z * 0.08 + 7, 3);
  const r = Math.hypot(wx, wz);
  const R = kustStraal(Math.atan2(z, x));
  const s = r / R; // 0 = midden, 1 = kustlijn

  // Laagland en strand
  let y = s < 1 ? 0.35 + 0.75 * (1 - zacht(0.84, 1, s)) : 0.35 - (r - R) * 0.42;
  y = Math.max(y, -3.6);

  // De berg zelf
  const bergVorm = 0.55 * (1 - zacht(0, 0.95, s)) + 0.45 * Math.pow(Math.max(0, 1 - s / 0.95), 1.8);
  y += EILAND.topHoogte * bergVorm;

  // Bergkammen en geulen, vooral hoog op de berg
  const bergGewicht = 1 - zacht(0.3, 0.95, s);
  const binnenland = 1 - zacht(0.84, 0.97, s);
  y += bergGewicht * (richelRuis(wx * 0.14, wz * 0.14, 4) * 2.0 - 0.75);
  y += lagenRuis(x * 0.5, z * 0.5, 3) * 0.28 * (0.3 + bergGewicht) * binnenland;
  y += lagenRuis(x * 0.2 + 11, z * 0.2, 2) * 0.35 * (1 - bergGewicht) * binnenland;

  return metHaven(x, z, metMeer(x, z, y));
}

// Een vlakke top voor het gebouw
const TOP_Y = ruweHoogte(0, 0);
function hoogteZonderPad(x: number, z: number) {
  const y = ruweHoogte(x, z);
  return TOP_Y + (y - TOP_Y) * zacht(1.5, 2.7, Math.hypot(x, z));
}

// ---------- Het wandelpad: een spiraal van het strand naar de top ----------
const PAD = {
  startHoek: 0.8,
  windingen: 1.6,
  startStraal: 13.2,
  eindStraal: 2.0,
  stukjes: 700,
};

export type PadInfo = {
  x: Float32Array;
  z: Float32Array;
  y: Float32Array;
  afstand: Float32Array; // hoe ver je al gelopen hebt vanaf het begin
  lengte: number;
};

function maakPad(): PadInfo {
  const n = PAD.stukjes;
  const x = new Float32Array(n);
  const z = new Float32Array(n);
  const ruw = new Float32Array(n);
  const afstand = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const r = PAD.startStraal * (1 - t) + PAD.eindStraal * t + 0.45 * Math.sin(t * 23);
    const hoek = PAD.startHoek + t * PAD.windingen * Math.PI * 2;
    x[i] = Math.cos(hoek) * r;
    z[i] = Math.sin(hoek) * r;
    ruw[i] = hoogteZonderPad(x[i], z[i]);
    if (i > 0) afstand[i] = afstand[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  }
  // Pad-hoogte gladstrijken en alleen laten stijgen, zodat je rustig omhoog loopt
  const y = new Float32Array(n);
  const venster = 14;
  for (let i = 0; i < n; i++) {
    let som = 0;
    let aantal = 0;
    for (let j = Math.max(0, i - venster); j <= Math.min(n - 1, i + venster); j++) {
      som += ruw[j];
      aantal++;
    }
    y[i] = Math.max(som / aantal, i > 0 ? y[i - 1] : 0);
  }
  return { x, z, y, afstand, lengte: afstand[n - 1] };
}

// ---------- De hoogtekaart: alle hoogtes één keer uitgerekend ----------
export type Eiland = {
  pad: PadInfo;
  hoogtes: Float32Array; // hoogte per meetpunt
  padSterkte: Float32Array; // 1 = midden op het pad, 0 = ver ervan af
  padAfstand: Float32Array; // afstand tot het pad per meetpunt
  hoogte: (x: number, z: number) => number;
  afstandTotPad: (x: number, z: number) => number;
};

let opgeslagen: Eiland | null = null;

export function eiland(): Eiland {
  if (!opgeslagen) opgeslagen = bouwEiland(hoogteZonderPad, maakPad(), 0.75, 2.2);
  return opgeslagen;
}

// De "bouwplaat" voor elk eiland: een vorm (hoogte per plek) + een pad.
// Het pad wordt in de grond uitgegraven, met een overgang van "padVan" tot "padTot" meter.
export function bouwEiland(hoogteZonderPad: (x: number, z: number) => number, pad: PadInfo, padVan: number, padTot: number): Eiland {
  const { grootte, punten: n } = EILAND;
  const stap = grootte / (n - 1);

  // Snel zoeken welk stukje pad dichtbij is: verdeel de stukjes over vakken van 2x2
  const vak = 2;
  const emmers = new Map<string, number[]>();
  for (let i = 0; i < pad.x.length - 1; i++) {
    const sleutel = `${Math.floor(pad.x[i] / vak)},${Math.floor(pad.z[i] / vak)}`;
    if (!emmers.has(sleutel)) emmers.set(sleutel, []);
    emmers.get(sleutel)!.push(i);
  }
  function dichtstbij(px: number, pz: number) {
    const bx = Math.floor(px / vak);
    const bz = Math.floor(pz / vak);
    let beste = Infinity;
    let besteY = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const lijst = emmers.get(`${bx + dx},${bz + dz}`);
        if (!lijst) continue;
        for (const i of lijst) {
          const ax = pad.x[i];
          const az = pad.z[i];
          const sx = pad.x[i + 1] - ax;
          const sz = pad.z[i + 1] - az;
          const t = Math.min(1, Math.max(0, ((px - ax) * sx + (pz - az) * sz) / (sx * sx + sz * sz)));
          const d = Math.hypot(px - ax - sx * t, pz - az - sz * t);
          if (d < beste) {
            beste = d;
            besteY = pad.y[i] + (pad.y[i + 1] - pad.y[i]) * t;
          }
        }
      }
    }
    return { afstand: beste, y: besteY };
  }

  const hoogtes = new Float32Array(n * n);
  const padSterkte = new Float32Array(n * n);
  const padAfstand = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const x = -grootte / 2 + ix * stap;
      const z = -grootte / 2 + iz * stap;
      let y = hoogteZonderPad(x, z);
      const p = dichtstbij(x, z);
      if (p.afstand < 3) {
        // Het pad wordt in de helling uitgegraven (of opgehoogd), met een zachte overgang
        y = p.y + (y - p.y) * zacht(padVan, padTot, p.afstand);
      }
      const i = iz * n + ix;
      hoogtes[i] = y;
      padAfstand[i] = p.afstand;
      padSterkte[i] = 1 - zacht(0.45, 0.85, p.afstand);
    }
  }

  function bemonster(lijst: Float32Array, x: number, z: number, buiten: number) {
    const fx = (x + grootte / 2) / stap;
    const fz = (z + grootte / 2) / stap;
    if (fx < 0 || fz < 0 || fx >= n - 1 || fz >= n - 1) return buiten;
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const a = lijst[iz * n + ix];
    const b = lijst[iz * n + ix + 1];
    const c = lijst[(iz + 1) * n + ix];
    const d = lijst[(iz + 1) * n + ix + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }

  return {
    pad,
    hoogtes,
    padSterkte,
    padAfstand,
    hoogte: (x, z) => bemonster(hoogtes, x, z, -3.6),
    afstandTotPad: (x, z) => bemonster(padAfstand, x, z, 99),
  };
}

export type Vakje = {
  x: number;
  y: number;
  z: number;
  hoek: number; // richting van het pad op die plek
  laag: number; // index van de laag (0 = eerste hoofdstuk)
  nummer: number; // vakje nummer binnen die laag
};

// Bereken de plek van elk vakje langs het wandelpad.
// Tussen twee hoofdstukken laten we een iets groter stuk pad vrij.
// "van" en "tot" = welk deel van het pad (0 = begin, 1 = eind) de vakjes gebruiken.
export function vakjesPad(vragenPerLaag: number[], e: Eiland = eiland(), van = 0.03, tot = 0.9) {
  const { pad } = e;
  const totaal = vragenPerLaag.reduce((a, b) => a + b, 0);
  const begin = pad.lengte * van;
  const eind = pad.lengte * tot;
  const extraTussenHoofdstuk = 1.4;
  const tussenruimte = (eind - begin) / Math.max(1, totaal - 1 + extraTussenHoofdstuk * (vragenPerLaag.length - 1));

  const lijst: Vakje[] = [];
  let s = begin;
  let j = 0;
  vragenPerLaag.forEach((aantal, laag) => {
    for (let i = 0; i < aantal; i++) {
      while (j < pad.afstand.length - 2 && pad.afstand[j + 1] < s) j++;
      const t = Math.min(1, Math.max(0, (s - pad.afstand[j]) / (pad.afstand[j + 1] - pad.afstand[j])));
      const x = pad.x[j] + (pad.x[j + 1] - pad.x[j]) * t;
      const z = pad.z[j] + (pad.z[j + 1] - pad.z[j]) * t;
      const y = pad.y[j] + (pad.y[j + 1] - pad.y[j]) * t;
      const hoek = Math.atan2(pad.z[j + 1] - pad.z[j], pad.x[j + 1] - pad.x[j]);
      lijst.push({ x, y, z, hoek, laag, nummer: i });
      s += tussenruimte;
    }
    s += tussenruimte * extraTussenHoofdstuk;
  });
  return lijst;
}
