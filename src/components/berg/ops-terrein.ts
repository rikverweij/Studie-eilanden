// Het OPS-eiland: een stadje dat Venetië en het Comomeer combineert (gekozen door Rik, 10-12-2026).
// Onderaan een lage stad met kanalen, bruggetjes en gondels; daarboven kleurige huizen tegen een heuvel.
// Het pad met vakjes slingert als een straat door het stadje omhoog naar het marktplein.
// Op het plein staat het stadhuis: dat is de "top" (tentamenmodus).
// Alleen rekenwerk; het tekenen gebeurt in Berg3D.tsx.

import { DAKKLEUREN, MUURKLEUREN, type Huis } from "./dorp";
import { EILAND, bouwEiland, lagenRuis, willekeurig, zacht, type Eiland, type PadInfo } from "./terrein";

export const STADJE = {
  kustStraal: 14.8,
  heuvelHoogte: 5.2, // ongeveer de hoogte van het marktplein
  pleinStraal: 2.9, // het vlakke marktplein bovenop
  padStart: 12.6, // afstand van het begin van het pad tot het midden
  padEind: 3.0,
  windingen: 1.45,
  padHoek: 0.8,
};
const S = STADJE;

export const KADE_Y = 0.7; // hoogte van de lage Venetiaanse stad en de kade

// Hoe ver de kust van het midden ligt, per richting (een beetje grillig)
export function kust(hoek: number) {
  return S.kustStraal * (1 + 0.05 * Math.sin(2 * hoek + 1.9) + 0.04 * Math.sin(3 * hoek + 0.5) + 0.025 * Math.sin(6 * hoek + 2.4));
}

// Onderaan: een lage, vlakke stad met een stenen kade direct aan het water (Venetië).
// In het midden: een heuvel waar de huizen tegenop gebouwd zijn (Comomeer).
function ruweHoogte(x: number, z: number) {
  const wx = x + 0.8 * lagenRuis(x * 0.08 + 6, z * 0.08, 3);
  const wz = z + 0.8 * lagenRuis(x * 0.08, z * 0.08 + 2, 3);
  const r = Math.hypot(wx, wz);
  const R = kust(Math.atan2(z, x));
  const s = r / R; // 0 = midden, 1 = kademuur
  // kade: vlak tot aan de rand, dan een rechte muur het water in
  let y = r < R ? KADE_Y : Math.max(KADE_Y - (r - R) * 6, -1.8 - (r - R) * 0.25);
  y = Math.max(y, -3.6);
  // de heuvel in het midden
  y += (S.heuvelHoogte - KADE_Y) * Math.pow(1 - zacht(0.0, 0.68, s), 1.1);
  y += lagenRuis(x * 0.25, z * 0.25, 3) * 0.4 * (1 - zacht(0.4, 0.66, s));
  return y;
}

// ---------- De kanalen (Venetië) ----------
// Een paar kanalen lopen vanaf zee de lage stad in. Ze buigen een beetje, zoals echte grachten.
const KANALEN = [0.15, 2.4, 4.2];
const KANAAL_BEGIN = 8.8; // hoe ver ze de stad in lopen (afstand tot het midden)
const KANAAL_BREED = 0.95; // halve breedte

function kanaalHoek(basis: number, r: number) {
  return basis + 0.12 * Math.sin(r * 0.45 + basis);
}

// Afstand tot het dichtstbijzijnde kanaal
export function kanaalAfstand(x: number, z: number) {
  const r = Math.hypot(x, z);
  const hoek = Math.atan2(z, x);
  let beste = Infinity;
  for (const basis of KANALEN) {
    if (r >= KANAAL_BEGIN) {
      let d = hoek - kanaalHoek(basis, r);
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
      beste = Math.min(beste, Math.abs(d) * r);
    } else {
      const a = kanaalHoek(basis, KANAAL_BEGIN);
      beste = Math.min(beste, Math.hypot(x - Math.cos(a) * KANAAL_BEGIN, z - Math.sin(a) * KANAAL_BEGIN));
    }
  }
  return beste;
}

function metKanalen(x: number, z: number, y: number) {
  const d = kanaalAfstand(x, z);
  if (d > KANAAL_BREED + 0.3) return y;
  return Math.min(y, -1.1 + (y + 1.1) * zacht(KANAAL_BREED - 0.05, KANAAL_BREED + 0.1, d));
}

// Het marktplein: helemaal vlak
export const MARKT_Y = ruweHoogte(0, 0) + 0.15;
function hoogteZonderKanaal(x: number, z: number) {
  const y = ruweHoogte(x, z);
  return MARKT_Y + (y - MARKT_Y) * zacht(S.pleinStraal - 0.2, S.pleinStraal + 1.2, Math.hypot(x, z));
}
function hoogteZonderPad(x: number, z: number) {
  return metKanalen(x, z, hoogteZonderKanaal(x, z));
}

// Het pad: een straat die rondom de heuvel omhoog loopt, met een paar bochtjes
function maakPad(): PadInfo {
  const n = 700;
  const x = new Float32Array(n);
  const z = new Float32Array(n);
  const ruw = new Float32Array(n);
  const afstand = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const r = S.padStart * (1 - t) + S.padEind * t + 0.4 * Math.sin(t * 19 + 1);
    const hoek = S.padHoek + t * S.windingen * Math.PI * 2;
    x[i] = Math.cos(hoek) * r;
    z[i] = Math.sin(hoek) * r;
    ruw[i] = hoogteZonderKanaal(x[i], z[i]); // het pad gaat met bruggetjes over de kanalen
    if (i > 0) afstand[i] = afstand[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  }
  // gladstrijken en alleen laten stijgen
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let som = 0;
    let aantal = 0;
    for (let j = Math.max(0, i - 14); j <= Math.min(n - 1, i + 14); j++) {
      som += ruw[j];
      aantal++;
    }
    y[i] = Math.max(som / aantal, i > 0 ? y[i - 1] : 0);
  }
  return { x, z, y, afstand, lengte: afstand[n - 1] };
}

let eilandOpslag: Eiland | null = null;
export function opsEiland(): Eiland {
  if (!eilandOpslag) {
    const e = bouwEiland(hoogteZonderPad, maakPad(), 0.7, 1.6);
    // Waar het pad een kanaal kruist, heeft bouwEiland de grond opgehoogd. Daar komt een brug,
    // dus graven we het kanaal eronder weer uit (dan stroomt het water onder de brug door).
    const n = EILAND.punten;
    const stap = EILAND.grootte / (n - 1);
    for (let iz = 0; iz < n; iz++) {
      for (let ix = 0; ix < n; ix++) {
        const x = -EILAND.grootte / 2 + ix * stap;
        const z = -EILAND.grootte / 2 + iz * stap;
        if (kanaalAfstand(x, z) < KANAAL_BREED + 0.2) e.hoogtes[iz * n + ix] = Math.min(e.hoogtes[iz * n + ix], hoogteZonderPad(x, z));
      }
    }
    eilandOpslag = e;
  }
  return eilandOpslag;
}

// Bruggetjes: overal waar het pad over een kanaal gaat
export type Brug = { x: number; y: number; z: number; hoek: number };
let bruggenOpslag: Brug[] | null = null;
export function bruggen(): Brug[] {
  if (bruggenOpslag) return bruggenOpslag;
  const { pad } = opsEiland();
  const lijst: Brug[] = [];
  let vorige = Infinity;
  for (let i = 1; i < pad.x.length - 1; i++) {
    const d = kanaalAfstand(pad.x[i], pad.z[i]);
    const volgende = kanaalAfstand(pad.x[i + 1], pad.z[i + 1]);
    // het punt van het pad dat het dichtst bij het midden van het kanaal ligt
    if (d < 0.3 && d <= vorige && d <= volgende) {
      lijst.push({ x: pad.x[i], y: pad.y[i], z: pad.z[i], hoek: Math.atan2(pad.z[i + 1] - pad.z[i - 1], pad.x[i + 1] - pad.x[i - 1]) });
    }
    vorige = d;
  }
  bruggenOpslag = lijst;
  return lijst;
}

// Gondels: aangemeerd langs de kanaalmuren en aan de kade
export type Gondel = { x: number; z: number; draai: number };
export function gondels(): Gondel[] {
  const rnd = willekeurig(21);
  const lijst: Gondel[] = [];
  for (const basis of KANALEN) {
    for (const r of [10.0, 11.6, 13.2]) {
      if (rnd() < 0.3) continue;
      const a = kanaalHoek(basis, r);
      const kant = rnd() < 0.5 ? -1 : 1;
      const x = Math.cos(a) * r - Math.sin(a) * 0.42 * kant;
      const z = Math.sin(a) * r + Math.cos(a) * 0.42 * kant;
      if (bruggen().some((b) => Math.hypot(b.x - x, b.z - z) < 1.6)) continue;
      lijst.push({ x, z, draai: -a });
    }
  }
  // aan de kade, evenwijdig aan de kademuur
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2;
    if (Math.abs(((a - S.padHoek + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.3) continue;
    const r = kust(a) + 0.75;
    if (paalHuizen().some((h) => Math.hypot(h.x - Math.cos(a) * r, h.z - Math.sin(a) * r) < 1.6)) continue; // niet onder een paalhuis
    lijst.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, draai: -a + Math.PI / 2 });
  }
  return lijst;
}

// Meerpalen (de gestreepte palen in Venetië): groepjes vóór de kade
export function meerpalen(): { x: number; z: number; kleur: number }[] {
  const rnd = willekeurig(5);
  const lijst: { x: number; z: number; kleur: number }[] = [];
  for (let g = 0; g < 10; g++) {
    const a = (g / 10) * Math.PI * 2 + rnd() * 0.4;
    const kleur = Math.floor(rnd() * 3);
    for (let k = 0; k < 3; k++) {
      const r = kust(a) + 1.4 + rnd() * 0.3;
      const aa = a + (k - 1) * 0.035;
      lijst.push({ x: Math.cos(aa) * r, z: Math.sin(aa) * r, kleur });
    }
  }
  return lijst;
}

// ---------- De huizen van het stadje ----------
// Dicht op elkaar, met de voorgevel naar de straat (het pad). Dichter bij het plein staan
// de huizen dichter op elkaar en zijn ze hoger (zoals in een oud centrum).

// Hoogtes onder de vier hoeken van een huis: laagste en hoogste
function hoeken(e: Eiland, x: number, z: number, breed: number, diep: number, draai: number) {
  const c = Math.cos(draai);
  const s = Math.sin(draai);
  let laag = Infinity;
  let hoog = -Infinity;
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [0, 0],
  ]) {
    const lx = (a * breed) / 2;
    const lz = (b * diep) / 2;
    const y = e.hoogte(x + lx * c + lz * s, z - lx * s + lz * c);
    laag = Math.min(laag, y);
    hoog = Math.max(hoog, y);
  }
  return { laag, hoog };
}

let huizenOpslag: Huis[] | null = null;
export function stadje(): Huis[] {
  if (huizenOpslag) return huizenOpslag;
  const e = opsEiland();
  const { pad } = e;
  const rnd = willekeurig(7);
  const huizen: Huis[] = [];

  const probeer = (x: number, z: number, draai: number, breed: number, diep: number) => {
    const y = e.hoogte(x, z);
    if (y < 0.5) return; // niet in het water
    if (Math.hypot(x, z) > kust(Math.atan2(z, x)) - 0.55 - Math.max(breed, diep) / 2) return; // een smalle kade vrijhouden
    if (kanaalAfstand(x, z) < KANAAL_BREED + 0.12 + Math.max(breed, diep) * 0.5) return; // niet in een kanaal
    if (Math.hypot(x, z) < S.pleinStraal + 0.3) return; // het plein vrijhouden
    if (e.afstandTotPad(x, z) < 0.9 + Math.max(breed, diep) * 0.45) return; // niet op de straat
    const { laag, hoog } = hoeken(e, x, z, breed, diep, draai);
    if (hoog - laag > 0.7) return; // te steil
    const straal = Math.max(breed, diep) * 0.56;
    if (huizen.some((h) => Math.hypot(h.x - x, h.z - z) < straal + Math.max(h.breed, h.diep) * 0.56 + 0.02)) return;
    const centrum = 1 - zacht(3, 12, Math.hypot(x, z)); // 1 = bij het plein, 0 = aan de rand
    const verdiepingen = 1 + Math.floor(rnd() * 1.6 + centrum * 2.2);
    huizen.push({
      x,
      z,
      y: laag - 0.08,
      breed,
      diep,
      hoog: 0.32 * verdiepingen + 0.12 + (hoog - laag),
      draai,
      muur: Math.floor(rnd() * MUURKLEUREN.length),
      dak: Math.floor(rnd() * DAKKLEUREN.length),
    });
  };

  // 1. Rijen huizen aan weerskanten van de straat, met de gevel naar het pad
  for (let i = 0; i < pad.x.length - 1; i += 2) {
    const dx = pad.x[i + 1] - pad.x[i];
    const dz = pad.z[i + 1] - pad.z[i];
    const l = Math.hypot(dx, dz);
    const nx = -dz / l;
    const nz = dx / l;
    for (const kant of [-1, 1]) {
      const breed = 0.6 + rnd() * 0.4;
      const diep = 0.65 + rnd() * 0.3;
      const opzij = 1.0 + diep / 2 + rnd() * 0.12;
      // de voorgevel kijkt naar het pad (terug naar de straat)
      probeer(pad.x[i] + nx * opzij * kant, pad.z[i] + nz * opzij * kant, Math.atan2(-nx * kant, -nz * kant), breed, diep);
    }
  }
  // 2. Huizen in de achterstraatjes, met de gevel naar beneden (richting zee)
  for (let poging = 0; poging < 14000 && huizen.length < 460; poging++) {
    const hoek = rnd() * Math.PI * 2;
    const r = S.pleinStraal + 0.5 + Math.sqrt(rnd()) * 11.5;
    const x = Math.cos(hoek) * r;
    const z = Math.sin(hoek) * r;
    if (rnd() > 0.85) continue;
    probeer(x, z, Math.atan2(x, z) + (rnd() - 0.5) * 0.4, 0.6 + rnd() * 0.45, 0.6 + rnd() * 0.3);
  }

  huizen.push(...paalHuizen()); // en de huizen op palen boven het water
  huizenOpslag = huizen;
  return huizen;
}

// Staat er een gebouw op deze plek? (zodat er geen boom door een huis groeit)
export function bijStadsgebouw(x: number, z: number, marge: number) {
  if (Math.hypot(x, z) < S.pleinStraal + marge) return true;
  return stadje().some((h) => Math.hypot(h.x - x, h.z - z) < Math.max(h.breed, h.diep) * 0.6 + marge);
}

// ---------- Huizen op palen (zoals in Venetië) ----------
// Hier en daar staat een rijtje huizen over de rand van de kade, boven het water,
// op een houten vlonder met palen die tot in de zeebodem gaan.
let paalOpslag: Huis[] | null = null;
export function paalHuizen(): Huis[] {
  if (paalOpslag) return paalOpslag;
  const rnd = willekeurig(13);
  const lijst: Huis[] = [];
  for (let groep = 0; groep < 7; groep++) {
    let a = (groep / 7) * Math.PI * 2 + 0.3 + rnd() * 0.4;
    let verschil = a - S.padHoek;
    verschil -= Math.round(verschil / (Math.PI * 2)) * Math.PI * 2;
    if (Math.abs(verschil) < 0.4) continue; // het begin van het pad vrijhouden
    const aantal = 2 + Math.floor(rnd() * 3); // 2 tot 4 huizen naast elkaar
    for (let k = 0; k < aantal; k++) {
      const breed = 0.65 + rnd() * 0.3;
      const diep = 0.7 + rnd() * 0.25;
      const r = kust(a) - 0.2 + diep / 2; // half boven de kaderand, half boven het water
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      a += (breed + 0.04) / r; // het volgende huis ernaast
      if (kanaalAfstand(x, z) < KANAAL_BREED + 1.0) continue;
      const verdiepingen = 2 + Math.floor(rnd() * 2);
      lijst.push({
        x,
        z,
        y: KADE_Y,
        breed,
        diep,
        hoog: 0.32 * verdiepingen + 0.12,
        draai: Math.atan2(Math.cos(a), Math.sin(a)), // voorgevel naar het water
        muur: Math.floor(rnd() * MUURKLEUREN.length),
        dak: Math.floor(rnd() * DAKKLEUREN.length),
      });
    }
  }
  paalOpslag = lijst;
  return lijst;
}
