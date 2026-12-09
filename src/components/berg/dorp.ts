// Het dorpje rond het meer: waar staan de huizen en de kerk?
// Alleen rekenwerk; het tekenen gebeurt in Berg3D.tsx.

import { MEER, MEER_MIDDEN, MEER_RICHTING, eiland, meerAfstand, willekeurig } from "./terrein";

export type Huis = {
  x: number;
  z: number;
  y: number; // onderkant (iets onder de grond, zodat het huis niet zweeft)
  breed: number;
  diep: number;
  hoog: number; // hoogte van de muren boven de grond
  draai: number; // welke kant de voorgevel op kijkt
  muur: number; // index in de muurkleuren
  dak: number; // index in de dakkleuren
};

export type Kerk = { x: number; z: number; y: number; draai: number };

// Kleuren zoals in de dorpjes aan het Comomeer: oker, geel, roze, crème, met oranje pannendaken
export const MUURKLEUREN = ["#e7b45f", "#dc8f52", "#efdcb0", "#d27d5f", "#eec98a", "#cfa77a", "#e3a58c", "#e9c27c"];
export const DAKKLEUREN = ["#a5502f", "#b4603a", "#94492c", "#bf6b45", "#a85a3a"];

// Afstand tot het beekje (van het meer recht naar buiten)
function afstandTotBeek(x: number, z: number) {
  const px = x - MEER_MIDDEN.x;
  const pz = z - MEER_MIDDEN.z;
  const langs = px * MEER_RICHTING.x + pz * MEER_RICHTING.z;
  if (langs < 0) return Infinity;
  return Math.hypot(px - MEER_RICHTING.x * langs, pz - MEER_RICHTING.z * langs);
}

// Hoogtes onder de vier hoeken van een huis: laagste en hoogste
function hoeken(x: number, z: number, breed: number, diep: number, draai: number) {
  const e = eiland();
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

let opgeslagen: { huizen: Huis[]; kerk: Kerk | null } | null = null;

export function dorp() {
  if (opgeslagen) return opgeslagen;
  const e = eiland();
  const rnd = willekeurig(99);
  const huizen: Huis[] = [];
  let kerk: Kerk | null = null;

  // Plek die naar het meer kijkt (de voorgevel richting het water)
  const naarMeer = (x: number, z: number) => Math.atan2(MEER_MIDDEN.x - x, MEER_MIDDEN.z - z);

  // Eerst de kerk: een vlakke plek vlak bij het meer, aan de bergkant (weg van de waterval)
  for (let poging = 0; poging < 400 && !kerk; poging++) {
    const hoek = Math.atan2(-MEER_RICHTING.z, -MEER_RICHTING.x) + (rnd() - 0.5) * 2.4;
    const r = 2.5 + rnd() * 1.0;
    const x = MEER_MIDDEN.x + Math.cos(hoek) * r;
    const z = MEER_MIDDEN.z + Math.sin(hoek) * r;
    const draai = naarMeer(x, z);
    const { laag, hoog } = hoeken(x, z, 1.9, 1.2, draai);
    if (hoog - laag > 0.25 || meerAfstand(x, z) < MEER.meerStraal + 0.7 || e.afstandTotPad(x, z) < 1.8) continue;
    kerk = { x, z, y: laag - 0.05, draai };
  }

  // Dan de huizen
  for (let poging = 0; poging < 8000 && huizen.length < 45; poging++) {
    const hoek = rnd() * Math.PI * 2;
    const r = MEER.meerStraal + 0.5 + Math.pow(rnd(), 1.4) * 4.5; // vaker dicht bij het meer
    const x = MEER_MIDDEN.x + Math.cos(hoek) * r;
    const z = MEER_MIDDEN.z + Math.sin(hoek) * r;
    const y = e.hoogte(x, z);
    if (y < 0.8 || y > 4.5) continue; // niet op het strand en niet hoog op de berg
    if (meerAfstand(x, z) < MEER.meerStraal + 0.5) continue; // niet in het meer
    if (afstandTotBeek(x, z) < 0.75) continue; // niet in het beekje
    if (e.afstandTotPad(x, z) < 1.4) continue; // niet op het pad

    const breed = 0.7 + rnd() * 0.35;
    const diep = 0.6 + rnd() * 0.25;
    const draai = naarMeer(x, z) + (rnd() - 0.5) * 0.3;
    const { laag, hoog } = hoeken(x, z, breed, diep, draai);
    if (hoog - laag > 0.4) continue; // te steil

    // niet tegen andere huizen of de kerk aan
    const straal = Math.max(breed, diep) * 0.62;
    if (huizen.some((h) => Math.hypot(h.x - x, h.z - z) < straal + Math.max(h.breed, h.diep) * 0.62 + 0.06)) continue;
    if (kerk && Math.hypot(kerk.x - x, kerk.z - z) < straal + 1.3) continue;

    const verdiepingen = rnd() < 0.25 ? 3 : rnd() < 0.5 ? 1 : 2;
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
  }

  opgeslagen = { huizen, kerk };
  return opgeslagen;
}

// Staat er een gebouw op deze plek? (zodat er geen boom door een huis groeit)
export function bijGebouw(x: number, z: number, marge: number) {
  const { huizen, kerk } = dorp();
  if (kerk && Math.hypot(kerk.x - x, kerk.z - z) < 1.3 + marge) return true;
  return huizen.some((h) => Math.hypot(h.x - x, h.z - z) < Math.max(h.breed, h.diep) * 0.6 + marge);
}
