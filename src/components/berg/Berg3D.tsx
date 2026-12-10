"use client";
// De 3D-berg zelf. "use client" betekent: dit stuk draait in de browser van de gebruiker
// (3D tekenen kan alleen daar, niet op de server).

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, OrbitControls, RoundedBox, Sky } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EILAND, HAVEN, HAVEN_DWARS, HAVEN_KADE, HAVEN_RICHTING, MEER, MEER_MIDDEN, MEER_RICHTING, eiland, lagenRuis, meerAfstand, vakjesPad, willekeurig, zacht, type Eiland, type Vakje } from "./terrein";
import { DAKKLEUREN, MUURKLEUREN, bijGebouw, dorp, type Huis, type Kerk } from "./dorp";
import { MARKT_Y, bijStadsgebouw, bruggen, gondels, kanaalAfstand, meerpalen, opsEiland, paalHuizen, stadje } from "./ops-terrein";

// Eén kleur per hoofdstuk (laag)
export const LAAGKLEUREN = ["#c9a227", "#d9822b", "#c4553f", "#9b4f8f", "#5a6fbf", "#2f8f9d", "#4f9a5b"];

// ---------- Sfeer: zomerse middag (gekozen door Rik, 9-12-2026) ----------
const SFEER = {
  zon: [22, 32, 14] as [number, number, number],
  troebel: 3.5, // hoe wazig de lucht is
  rayleigh: 1.0, // hoe blauw de lucht kleurt
  licht: 1.9,
  lichtKleur: "#fff3e0",
  lucht: ["#dcecff", "#55663f", 0.15] as [string, string, number], // licht van boven, van onder, sterkte
  mist: "#c7dbe6",
  omgeving: 0.5, // hoeveel licht de lucht zelf geeft
};

type Props = {
  vragenPerLaag: number[];
  gehaald: boolean[]; // per vakje: al goed beantwoord?
  beklommen: boolean[]; // per hoofdstuk: beklommen (op meerdere dagen goed)?
  pionIndex: number; // op welk vakje de pion staat
  gekozenLaag: number | "top" | null; // welke laag oplicht
  onKiesVakje: (index: number) => void;
  onKiesTop: () => void;
  vakCode?: string; // welk eiland: "ops" = het stadje, anders de KWA-berg
};

export function Berg3D(props: Props) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [30, 21, 30], fov: 38, far: 900 }}>
      <BergScene {...props} />
    </Canvas>
  );
}

function BergScene({ vragenPerLaag, gehaald, beklommen, pionIndex, gekozenLaag, onKiesVakje, onKiesTop, vakCode }: Props) {
  // Welk eiland? OPS = heuvel met een stadje, anders de KWA-berg
  const ops = vakCode === "ops";
  const e = ops ? opsEiland() : eiland();
  const vakjes = useMemo(() => vakjesPad(vragenPerLaag, ops ? opsEiland() : eiland()), [vragenPerLaag, ops]);
  const gebouwen = useMemo(() => (ops ? { huizen: stadje(), kerk: null } : dorp()), [ops]);

  return (
    <>
      {/* Lucht, mist en licht. Environment maakt van de lucht een lichtbron: water en grond weerkaatsen hem */}
      <Sky sunPosition={SFEER.zon} turbidity={SFEER.troebel} rayleigh={SFEER.rayleigh} distance={600} />
      <Environment resolution={256} frames={1} environmentIntensity={SFEER.omgeving}>
        <Sky sunPosition={SFEER.zon} turbidity={SFEER.troebel} rayleigh={SFEER.rayleigh} distance={400} />
      </Environment>
      <fog attach="fog" args={[SFEER.mist, 70, 220]} />
      <hemisphereLight args={SFEER.lucht} />
      <directionalLight
        position={SFEER.zon}
        color={SFEER.lichtKleur}
        intensity={SFEER.licht}
        castShadow
        shadow-mapSize={[3072, 3072]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-far={120}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
      />

      <Terrein e={e} kade={ops} />
      {ops && <Venetie />}
      <Water e={e} />
      <Dorp huizen={gebouwen.huizen} kerk={gebouwen.kerk} />
      {!ops && (
        <>
          <Meer />
          <Haven />
          <Wegwijzers vakjes={vakjes} />
        </>
      )}
      <Bomen e={e} ops={ops} />
      <Pad vakjes={vakjes} gehaald={gehaald} beklommen={beklommen} pionIndex={pionIndex} gekozenLaag={gekozenLaag} onKiesVakje={onKiesVakje} />
      {ops ? <Stadhuis gekozen={gekozenLaag === "top"} onKies={onKiesTop} /> : <Vuurtoren gekozen={gekozenLaag === "top"} onKies={onKiesTop} />}

      <CameraAfstand />
      <SchaduwEenKeer opnieuw={`${pionIndex}-${gekozenLaag}`} />

      {/* Met de muis of vinger draaien en zoomen */}
      <OrbitControls
        target={[0, 3.5, 0]}
        enablePan={false}
        minDistance={12}
        maxDistance={75}
        maxPolarAngle={1.32}
        autoRotate={gekozenLaag === null}
        autoRotateSpeed={0.3}
      />
    </>
  );
}

// Schaduwen hoeven niet elk beeld opnieuw: zon en berg staan stil. We rekenen ze alleen
// opnieuw uit als er iets verandert (de pion verplaatst of je kiest een hoofdstuk).
function SchaduwEenKeer({ opnieuw }: { opnieuw: string }) {
  const haal = useThree((s) => s.get);
  useEffect(() => {
    const schaduw = haal().gl.shadowMap;
    schaduw.autoUpdate = false;
    schaduw.needsUpdate = true;
  }, [haal, opnieuw]);
  return null;
}

// Op een smal scherm (telefoon) zetten we de camera verder weg, zodat het hele eiland past
function CameraAfstand() {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  useEffect(() => {
    const verhouding = width / height;
    const afstand = verhouding < 0.8 ? 66 : verhouding < 1.2 ? 54 : 46;
    camera.position.setLength(afstand);
  }, [camera, width, height]);
  return null;
}

// ---------- Ruis in de videokaart (GLSL), voor korrels in gras, rots, zand en water ----------
const GLSL_RUIS = /* glsl */ `
float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vruis(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
}
float fbm(vec2 p) {
  float s = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vruis(p); p = p * 2.03 + vec2(17.3, -9.1); a *= 0.5; }
  return s;
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
`;

// ---------- De grond van het eiland ----------
// De kleur wordt per pixel uitgerekend in de videokaart: gras, bos, rots (waar het steil is),
// zand (laag bij het water) en het wandelpad. Kleine bobbels in het licht maken het "ruw".
const TERREIN_FUNCTIE = /* glsl */ `
varying float vPad;
varying vec3 vWPos;
varying vec3 vWNormal;
${GLSL_RUIS}
float bobbel(vec2 p) { return vruis(p * 6.0) * 0.5 + vruis(p * 14.0) * 0.3 + vruis(p * 31.0) * 0.2; }
// Ruis vanuit drie richtingen (triplanar), zodat korrels op steile wanden niet uitrekken
float drieKant(vec3 q, vec3 w, float s) { return vruis(q.zy * s) * w.x + vruis(q.xz * s) * w.y + vruis(q.xy * s) * w.z; }
// Verticale strepen op wanden (sporen van regenwater)
float strepen(vec3 q, vec3 w) { return vruis(vec2(q.z * 4.0, q.y * 0.45)) * w.x + vruis(q.xz * 2.0) * w.y + vruis(vec2(q.x * 4.0, q.y * 0.45)) * w.z; }
// Licht laten "hobbelen" met een hoogte die per pixel verschilt (zoals three.js bump mapping)
vec3 hobbel(vec3 plek, vec3 n, vec2 dHdxy) {
  vec3 sx = normalize(dFdx(plek));
  vec3 sy = normalize(dFdy(plek));
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
  return normalize(abs(det) * n - grad);
}
float tRotsBobbel;
float tRotsMasker;
float tGrasBobbel;
void terrein(out vec3 kleur, out float ruw, out vec3 nW) {
  vec2 p = vWPos.xz;
  float h = vWPos.y;
  vec3 N = normalize(vWNormal);
  float helling = 1.0 - N.y;
  float n1 = fbm(p * 0.35);
  float n2 = fbm(p * 2.3 + 5.0);
  float n3 = vruis(p * 11.0) * 0.6 + vruis(p * 27.0) * 0.4;

  // gras en bos
  vec3 gras = mix(lin(vec3(0.22, 0.36, 0.13)), lin(vec3(0.40, 0.50, 0.22)), smoothstep(-0.35, 0.45, n1));
  float bosvloer = smoothstep(0.0, 0.45, fbm(p * 0.16 + 3.7));
  gras = mix(gras, lin(vec3(0.17, 0.27, 0.12)), bosvloer * 0.7);
  gras = mix(gras, lin(vec3(0.52, 0.53, 0.34)), smoothstep(7.5, 10.5, h + n1 * 1.5));
  gras *= 0.82 + 0.36 * (n3 * 0.5 + 0.5);

  // rots met laagjes (zoals kalksteen). Alleen uitrekenen waar echt rots is: dat scheelt veel rekenwerk.
  float rotsMasker = smoothstep(0.36, 0.5, helling + n2 * 0.14);
  tRotsMasker = rotsMasker * (1.0 - smoothstep(0.2, 0.6, vPad));
  vec3 rots = vec3(0.0);
  tRotsBobbel = 0.0;
  if (rotsMasker > 0.001) {
    float laagjes = sin(h * 6.0 + n1 * 4.0 + n2 * 1.5) * 0.5 + 0.5;
    vec3 w = pow(abs(N), vec3(4.0));
    w /= (w.x + w.y + w.z);
    float r2 = drieKant(vWPos, w, 2.3) * 0.6 + drieKant(vWPos, w, 5.1) * 0.4;
    float r3 = drieKant(vWPos, w, 11.0) * 0.6 + drieKant(vWPos, w, 27.0) * 0.4;
    rots = mix(lin(vec3(0.36, 0.34, 0.31)), lin(vec3(0.62, 0.60, 0.55)), clamp(smoothstep(-0.3, 0.5, r2) * 0.7 + laagjes * 0.3, 0.0, 1.0));
    rots *= 0.78 + 0.44 * (r3 * 0.5 + 0.5);
    // scheuren: smalle lijnen waar de ruis door nul gaat
    float scheur = clamp(1.0 - abs(drieKant(vWPos + 3.1, w, 2.5)) * 14.0, 0.0, 1.0) * smoothstep(0.0, 0.4, drieKant(vWPos + 11.0, w, 0.8));
    float streep = smoothstep(0.1, 0.7, strepen(vWPos, w));
    rots *= (1.0 - 0.4 * scheur) * (1.0 - 0.3 * streep);
    tRotsBobbel = r3 * 0.35 + r2 * 0.3 - scheur * 0.3 + laagjes * 0.2 - streep * 0.15;
  }

  // zand: nat en donker bij het water, droog en licht hoger op het strand
  vec3 zand = mix(lin(vec3(0.55, 0.48, 0.36)), lin(vec3(0.80, 0.73, 0.58)), smoothstep(0.3, 0.75, h + n2 * 0.08));
  zand *= 0.92 + 0.16 * (n3 * 0.5 + 0.5);
  float zandMasker = 1.0 - smoothstep(0.8, 1.05, h + n1 * 0.25);
#ifdef KADE
  // Venetië: geen strand maar een kade en pleintjes van geelachtige zandsteen
  vec2 tegel = fract(p * vec2(2.4, 2.4) + vec2(floor(p.y * 2.4) * 0.5, 0.0));
  float voeg = smoothstep(0.0, 0.06, min(min(tegel.x, 1.0 - tegel.x), min(tegel.y, 1.0 - tegel.y)));
  zand = mix(lin(vec3(0.78, 0.67, 0.45)), lin(vec3(0.88, 0.79, 0.57)), smoothstep(-0.3, 0.4, n2)) * (0.9 + 0.12 * (n3 * 0.5 + 0.5)) * mix(0.85, 1.0, voeg);
  zandMasker = 1.0 - smoothstep(0.85, 1.1, h + n1 * 0.12);
#endif

  // wandelpad van aangestampte aarde en grind
  vec3 padKleur = lin(vec3(0.72, 0.64, 0.51)) * (0.85 + 0.3 * (vruis(p * 18.0) * 0.5 + 0.5));
  float padMasker = smoothstep(0.2, 0.6, vPad + n2 * 0.15);

  vec3 k = gras;
  k = mix(k, zand, zandMasker);
  k = mix(k, rots, rotsMasker * (1.0 - zandMasker * 0.7));
  k = mix(k, padKleur, padMasker);
  k *= mix(0.55, 1.0, smoothstep(-2.5, 0.0, h)); // onder water donkerder
  kleur = k;

  ruw = mix(0.95, 0.8, rotsMasker);
  ruw = mix(0.55, ruw, smoothstep(0.15, 0.5, h)); // nat zand glimt een beetje

  // bobbels in het licht
  // (één hoogte per pixel; de videokaart rekent zelf uit hoe die verandert naar de buurpixels)
  float sterkte = 0.35 * (1.0 - rotsMasker) * (1.0 - padMasker * 0.6);
  tGrasBobbel = bobbel(p) * sterkte * 0.08;
  nW = N;
}
`;

function maakTerreinMateriaal(kade: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  if (kade) {
    // OPS: stenen kade in plaats van strand (stukje shader tussen #ifdef KADE)
    m.defines = { KADE: "" };
    m.customProgramCacheKey = () => "terrein-kade";
  }
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float padSterkte;\nvarying float vPad;\nvarying vec3 vWPos;\nvarying vec3 vWNormal;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvPad = padSterkte;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNormal = normalize(mat3(modelMatrix) * objectNormal);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + TERREIN_FUNCTIE)
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 tKleur; float tRuw; vec3 tNormaal;\nterrein(tKleur, tRuw, tNormaal);\ndiffuseColor.rgb = tKleur;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = tRuw;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(tNormaal, 0.0)).xyz);\nnormal = hobbel(-vViewPosition, normal, vec2(dFdx(tRotsBobbel * 2.2 * tRotsMasker + tGrasBobbel), dFdy(tRotsBobbel * 2.2 * tRotsMasker + tGrasBobbel)));");
  };
  return m;
}

function Terrein({ e, kade = false }: { e: Eiland; kade?: boolean }) {
  const { geometrie, materiaal } = useMemo(() => {
    const n = EILAND.punten;
    const g = new THREE.PlaneGeometry(EILAND.grootte, EILAND.grootte, n - 1, n - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, e.hoogtes[i]);
    g.computeVertexNormals();
    g.setAttribute("padSterkte", new THREE.BufferAttribute(e.padSterkte, 1));
    return { geometrie: g, materiaal: maakTerreinMateriaal(kade) };
  }, [e, kade]);

  return <mesh geometry={geometrie} material={materiaal} receiveShadow castShadow />;
}

// ---------- De zee ----------
// Turquoise waar het ondiep is, donkerblauw waar het diep is, met golven die naar het strand rollen
// en wit schuim aan de kust. De lucht spiegelt in het water.
const WATER_FUNCTIE = /* glsl */ `
uniform float uTijd;
varying float vDiepte;
varying float vZee;
varying vec3 vWPos;
${GLSL_RUIS}
float rimpels(vec2 q) {
  return vruis(q + uTijd * vec2(0.3, 0.2)) * 0.5 + vruis(q * 2.3 - uTijd * vec2(0.25, 0.4)) * 0.3 + vruis(q * 5.1 + uTijd * 0.5) * 0.2;
}
`;

// De klok voor de golven (buiten React, zodat we hem elk beeldje mogen bijwerken)
const WATER_TIJD = { value: 0 };

function maakWaterMateriaal() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0, transparent: true });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTijd = WATER_TIJD;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float diepte;\nattribute float zee;\nvarying float vZee;\nuniform float uTijd;\nvarying float vDiepte;\nvarying vec3 vWPos;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vDiepte = diepte;
        vZee = zee;
        float branding = zee * smoothstep(0.05, 0.35, diepte) * (1.0 - smoothstep(0.8, 2.2, diepte));
        transformed.y += 0.05 * sin(diepte * 7.0 + uTijd * 1.5) * branding;
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + WATER_FUNCTIE)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float d = vDiepte;
        vec2 p = vWPos.xz;
        float n = fbm(p * 0.6 + uTijd * 0.03);
        vec3 wk = mix(lin(vec3(0.30, 0.82, 0.78)), lin(vec3(0.05, 0.50, 0.58)), smoothstep(0.0, 1.2, d + n * 0.2));
        wk = mix(wk, lin(vec3(0.02, 0.19, 0.30)), smoothstep(1.2, 3.5, d));
        float schuimRuis = vruis(p * 7.0 + vec2(uTijd * 0.3, 0.0)) * 0.5 + 0.5;
        float kustSchuim = 1.0 - smoothstep(0.0, 0.08 + 0.1 * schuimRuis, d);
        float golf = vZee * smoothstep(0.78, 0.98, sin(d * 7.0 + uTijd * 1.5 + n * 1.2)) * smoothstep(0.08, 0.3, d) * (1.0 - smoothstep(0.7, 1.8, d));
        float schuim = max(kustSchuim, golf * smoothstep(0.35, 0.75, schuimRuis + 0.2));
        diffuseColor.rgb = mix(wk, vec3(0.9), schuim);
        diffuseColor.a = max(mix(0.5, 0.97, smoothstep(0.0, 1.5, d)), schuim);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.06, 0.8, schuim);")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec2 q = p * 0.9;
        float w0 = rimpels(q);
        float rimpelSterkte = 0.9 * (1.0 - smoothstep(25.0, 110.0, length(vViewPosition)));
        vec3 nw = normalize(vec3(-(rimpels(q + vec2(0.05, 0.0)) - w0) * rimpelSterkte, 1.0, -(rimpels(q + vec2(0.0, 0.05)) - w0) * rimpelSterkte));
        normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);`,
      );
  };
  return m;
}

// Eén watermateriaal voor zee én meer
const WATER_MATERIAAL = maakWaterMateriaal();

function Water({ e }: { e: Eiland }) {
  const { binnen, buiten, materiaal } = useMemo(() => {
    const n = EILAND.punten;
    // Het stuk rond het eiland: elk tweede meetpunt van de grond (water hoeft minder fijn), zodat we de diepte weten
    const w = (n - 1) / 2 + 1;
    const binnen = new THREE.PlaneGeometry(EILAND.grootte, EILAND.grootte, w - 1, w - 1);
    binnen.rotateX(-Math.PI / 2);
    const diepte = new Float32Array(w * w);
    for (let rij = 0; rij < w; rij++) for (let kol = 0; kol < w; kol++) diepte[rij * w + kol] = -e.hoogtes[rij * 2 * n + kol * 2];
    binnen.setAttribute("diepte", new THREE.BufferAttribute(diepte, 1));
    binnen.setAttribute("zee", new THREE.BufferAttribute(new Float32Array(w * w).fill(1), 1));

    // De open zee eromheen: een groot vlak met een gat waar het eiland ligt
    const h = EILAND.grootte / 2;
    const vorm = new THREE.Shape();
    vorm.moveTo(-500, -500).lineTo(500, -500).lineTo(500, 500).lineTo(-500, 500).closePath();
    const gat = new THREE.Path();
    gat.moveTo(-h, -h).lineTo(-h, h).lineTo(h, h).lineTo(h, -h).closePath();
    vorm.holes.push(gat);
    const buiten = new THREE.ShapeGeometry(vorm);
    buiten.rotateX(-Math.PI / 2);
    buiten.setAttribute("diepte", new THREE.BufferAttribute(new Float32Array(buiten.attributes.position.count).fill(6), 1));
    buiten.setAttribute("zee", new THREE.BufferAttribute(new Float32Array(buiten.attributes.position.count).fill(1), 1));
    return { binnen, buiten, materiaal: WATER_MATERIAAL };
  }, [e]);

  useFrame(({ clock }) => {
    WATER_TIJD.value = clock.elapsedTime;
  });

  return (
    <group>
      <mesh geometry={binnen} material={materiaal} receiveShadow />
      <mesh geometry={buiten} material={materiaal} />
    </group>
  );
}

// ---------- Het meer, het beekje en de waterval ----------
// Stromend water: witte strepen die met de stroom mee bewegen. "stroom" geeft per punt:
// x = plek over de breedte (0 tot 1), y = afstand langs de stroom, z = hoeveel het water valt (0 = beekje, 1 = waterval).
function maakStroomMateriaal(schuim: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.35, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  // eigen naam, anders denkt Three.js dat waterval en schuim hetzelfde programma zijn
  m.customProgramCacheKey = () => (schuim ? "schuim" : "waterval");
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTijd = WATER_TIJD;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 stroom;\nvarying vec3 vStroom;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvStroom = stroom;");
    const kleur = schuim
      ? `vec2 q = vStroom.xy * 2.0 - 1.0;
        float r = length(q);
        float n1 = vruis(q * 5.0 + uTijd * 0.7) * 0.5 + 0.5;
        float n2 = vruis(q * 14.0 - uTijd * 1.3) * 0.5 + 0.5;
        diffuseColor.rgb = vec3(0.93);
        diffuseColor.a = (1.0 - smoothstep(0.25, 1.0, r + n1 * 0.35)) * smoothstep(0.35, 0.7, n1 * 0.5 + n2 * 0.5 + (1.0 - r) * 0.35);`
      : `float a1 = vruis(vec2(vStroom.x * 9.0, vStroom.y * 2.5 - uTijd * (1.2 + vStroom.z * 2.5))) * 0.5 + 0.5;
        float a2 = vruis(vec2(vStroom.x * 23.0, vStroom.y * 5.0 - uTijd * (2.0 + vStroom.z * 3.5))) * 0.5 + 0.5;
        float wit = smoothstep(0.35, 0.8, a1 * 0.6 + a2 * 0.4 + vStroom.z * 0.35);
        float rand = smoothstep(0.0, 0.2, vStroom.x) * (1.0 - smoothstep(0.8, 1.0, vStroom.x));
        diffuseColor.rgb = mix(lin(vec3(0.33, 0.70, 0.72)), vec3(0.95), wit);
        diffuseColor.a = rand * mix(0.7, 0.95, wit);`;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTijd;\nvarying vec3 vStroom;\n" + GLSL_RUIS)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + kleur);
  };
  return m;
}

function Meer() {
  const delen = useMemo(() => {
    const e = eiland();
    const d = MEER_RICHTING;
    const dwars = { x: -d.z, z: d.x };

    // 1. Water in het meer (zelfde water als de zee, maar zonder branding)
    const meerGeo = new THREE.PlaneGeometry(5, 5, 64, 64);
    meerGeo.rotateX(-Math.PI / 2);
    meerGeo.translate(MEER_MIDDEN.x, MEER.waterY, MEER_MIDDEN.z);
    const pos = meerGeo.attributes.position;
    const diepte = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) diepte[i] = (MEER.waterY - e.hoogte(pos.getX(i), pos.getZ(i))) * 3;
    meerGeo.setAttribute("diepte", new THREE.BufferAttribute(diepte, 1));
    meerGeo.setAttribute("zee", new THREE.BufferAttribute(new Float32Array(pos.count), 1));
    // Alleen de driehoekjes in de kom houden (anders steekt het water naast het plateau uit)
    const oud = meerGeo.index!;
    const binnenKom: number[] = [];
    for (let i = 0; i < oud.count; i += 3) {
      const hoeken = [oud.getX(i), oud.getX(i + 1), oud.getX(i + 2)];
      if (hoeken.every((h) => Math.hypot(pos.getX(h) - MEER_MIDDEN.x, pos.getZ(h) - MEER_MIDDEN.z) < 2.3)) binnenKom.push(...hoeken);
    }
    meerGeo.setIndex(binnenKom);

    // 2. Waar houdt het plateau op? Daar begint de waterval.
    let rand = MEER.meerStraal;
    while (rand < MEER.plateauStraal + 1 && e.hoogte(MEER_MIDDEN.x + d.x * rand, MEER_MIDDEN.z + d.z * rand) > MEER.waterY - 0.35) rand += 0.05;
    const punt = (s: number) => ({ x: MEER_MIDDEN.x + d.x * s, z: MEER_MIDDEN.z + d.z * s });

    // 3. Een lint van water: eerst het beekje over het plateau, dan de val naar beneden
    const lijn: { x: number; y: number; z: number; breed: number; val: number }[] = [];
    const beekY = MEER.waterY - 0.08;
    for (let s = MEER.meerStraal - 0.3; s < rand; s += 0.15) lijn.push({ ...punt(s), y: beekY, breed: 0.5, val: 0 });
    const top = punt(rand);
    const bodem = Math.max(e.hoogte(punt(rand + 1.2).x, punt(rand + 1.2).z), 0) - 0.05;
    let uit = 0;
    for (let k = 0; k <= 24; k++) {
      const v = k / 24;
      const y = beekY - (beekY - bodem) * Math.pow(v, 1.15);
      uit = Math.max(uit, 0.9 * Math.sqrt(v));
      // niet door de rotswand heen: schuif naar buiten tot het water vrij hangt
      while (e.hoogte(top.x + d.x * uit, top.z + d.z * uit) > y - 0.08 && uit < 3) uit += 0.04;
      lijn.push({ x: top.x + d.x * uit, y, z: top.z + d.z * uit, breed: 0.55 + v * 0.35, val: Math.min(1, v * 4) });
    }
    const posities: number[] = [];
    const stroom: number[] = [];
    const index: number[] = [];
    let lengte = 0;
    lijn.forEach((p, i) => {
      if (i > 0) lengte += Math.hypot(p.x - lijn[i - 1].x, p.y - lijn[i - 1].y, p.z - lijn[i - 1].z);
      posities.push(p.x - dwars.x * p.breed / 2, p.y, p.z - dwars.z * p.breed / 2, p.x + dwars.x * p.breed / 2, p.y, p.z + dwars.z * p.breed / 2);
      stroom.push(0, lengte, p.val, 1, lengte, p.val);
      if (i > 0) {
        const a = (i - 1) * 2;
        index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    });
    const lint = new THREE.BufferGeometry();
    lint.setAttribute("position", new THREE.Float32BufferAttribute(posities, 3));
    lint.setAttribute("stroom", new THREE.Float32BufferAttribute(stroom, 3));
    lint.setIndex(index);
    lint.computeVertexNormals();

    // 4. Schuim waar het water neerkomt
    const eind = lijn[lijn.length - 1];
    const schuimGeo = new THREE.PlaneGeometry(2.6, 2.6, 1, 1);
    schuimGeo.rotateX(-Math.PI / 2);
    schuimGeo.translate(eind.x + d.x * 0.3, Math.max(eind.y, 0) + 0.04, eind.z + d.z * 0.3);
    const uv = schuimGeo.attributes.uv;
    const schuimStroom = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) schuimStroom.set([uv.getX(i), uv.getY(i), 0], i * 3);
    schuimGeo.setAttribute("stroom", new THREE.BufferAttribute(schuimStroom, 3));

    return { meerGeo, lint, schuimGeo, val: maakStroomMateriaal(false), schuim: maakStroomMateriaal(true) };
  }, []);

  return (
    <group>
      <mesh geometry={delen.meerGeo} material={WATER_MATERIAAL} receiveShadow />
      <mesh geometry={delen.lint} material={delen.val} />
      <mesh geometry={delen.schuimGeo} material={delen.schuim} />
    </group>
  );
}

// ---------- Het dorp ----------
// Muren: de shader tekent zelf ramen met groene luiken, passend bij de echte maat van elk huis.
const MUUR_FUNCTIE = /* glsl */ `
varying vec3 vLokaal;
varying vec3 vLokaalNormaal;
varying vec3 vSchaal;
varying float vSoort;
${GLSL_RUIS}
`;

function maakMuurMateriaal() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  m.customProgramCacheKey = () => "muur";
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float soort;\nvarying float vSoort;\nvarying vec3 vLokaal;\nvarying vec3 vLokaalNormaal;\nvarying vec3 vSchaal;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSchaal = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vLokaal = position * vSchaal;
        vLokaalNormaal = normal;
        vSoort = soort;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + MUUR_FUNCTIE)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        bool zij = abs(vLokaalNormaal.x) > 0.5;
        float u = zij ? vLokaal.z : vLokaal.x;
        float breedte = zij ? vSchaal.z : vSchaal.x;
        float v = vLokaal.y;
        float muurVlak = 1.0 - step(0.5, abs(vLokaalNormaal.y));
        float raam = 0.0;
        float luik = 0.0;
        if (vSoort < 0.5) {
          // woonhuis: per verdieping ramen met groene luiken
          float kolommen = max(1.0, floor(breedte / 0.36));
          float fu = fract((u / breedte + 0.5) * kolommen);
          float fv = fract((v - 0.1) / 0.32);
          float hoogteOk = step(0.12, v) * step(v, vSchaal.y - 0.1) * muurVlak;
          float rij = step(0.3, fv) * step(fv, 0.72);
          raam = step(0.4, fu) * step(fu, 0.6) * rij * hoogteOk;
          luik = (step(0.29, fu) * step(fu, 0.39) + step(0.61, fu) * step(fu, 0.71)) * rij * hoogteOk;
        } else if (vSoort < 1.5) {
          // kerk: hoge smalle ramen
          float kolommen = max(1.0, floor(breedte / 0.42));
          float fu = fract((u / breedte + 0.5) * kolommen);
          raam = step(0.43, fu) * step(fu, 0.57) * step(0.32, v) * step(v, vSchaal.y - 0.22) * muurVlak;
        } else {
          // klokkentoren: één klein raampje halverwege
          raam = step(abs(u), 0.04) * step(abs(v - vSchaal.y * 0.55), 0.09) * muurVlak;
        }
        vec3 k = diffuseColor.rgb * (0.9 + 0.14 * (vruis(vLokaal.xy * 18.0 + vLokaal.z * 7.0) * 0.5 + 0.5));
        k = mix(k, lin(vec3(0.30, 0.40, 0.28)), luik);
        k = mix(k, lin(vec3(0.09, 0.10, 0.11)), raam);
        k *= mix(1.0, 0.62, 1.0 - step(0.1, v)); // plint
        diffuseColor.rgb = k;
        float tGlas = raam;`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.9, 0.2, tGlas);");
  };
  return m;
}

// Dak met pannen: rijen die je ziet als lichte en donkere strepen
function maakDakMateriaal() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  m.customProgramCacheKey = () => "dak";
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;\n" + GLSL_RUIS)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float rij = smoothstep(0.0, 0.3, fract(vWPos.y * 26.0));
        float pan = vruis(vWPos.xz * 14.0 + floor(vWPos.y * 26.0) * 3.1) * 0.5 + 0.5;
        diffuseColor.rgb *= (0.72 + 0.28 * rij) * (0.85 + 0.3 * pan);`,
      );
  };
  return m;
}

// Schilddak: loopt aan alle vier de kanten schuin af (vorm van 1x1, hoogte 1)
function maakSchilddak() {
  const A = [-0.5, 0, -0.5];
  const B = [0.5, 0, -0.5];
  const C = [0.5, 0, 0.5];
  const D = [-0.5, 0, 0.5];
  const R1 = [-0.25, 1, 0];
  const R2 = [0.25, 1, 0];
  const driehoeken = [D, C, R2, D, R2, R1, B, A, R1, B, R1, R2, C, B, R2, A, D, R1];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(driehoeken.flat(), 3));
  g.computeVertexNormals();
  return g;
}

function Dorp({ huizen, kerk }: { huizen: Huis[]; kerk: Kerk | null }) {
  const delen = useMemo(() => {
    const muurGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    type Blok = { x: number; y: number; z: number; breed: number; hoog: number; diep: number; draai: number; muur: string; dak?: string; dakHoog?: number; soort: number };
    const blokken: Blok[] = huizen.map((h) => ({
      ...h,
      muur: MUURKLEUREN[h.muur],
      dak: DAKKLEUREN[h.dak],
      dakHoog: 0.26 + h.diep * 0.08,
      soort: 0,
    }));

    // De kerk: een schip en een klokkentoren
    let toren: { x: number; y: number; z: number; draai: number } | null = null;
    if (kerk) {
      blokken.push({ x: kerk.x, y: kerk.y, z: kerk.z, breed: 0.95, diep: 1.7, hoog: 1.0, draai: kerk.draai, muur: "#efe6d2", dak: "#9a4c2e", dakHoog: 0.45, soort: 1 });
      const c = Math.cos(kerk.draai);
      const s = Math.sin(kerk.draai);
      const lx = 0.72;
      const lz = -0.55;
      toren = { x: kerk.x + lx * c + lz * s, y: kerk.y, z: kerk.z - lx * s + lz * c, draai: kerk.draai };
      blokken.push({ ...toren, breed: 0.42, diep: 0.42, hoog: 2.1, muur: "#e9dcc0", soort: 2 });
    }

    muurGeo.setAttribute("soort", new THREE.InstancedBufferAttribute(new Float32Array(blokken.map((b) => b.soort)), 1));
    const muren = new THREE.InstancedMesh(muurGeo, maakMuurMateriaal(), blokken.length);
    const metDak = blokken.filter((b) => b.dak);
    const daken = new THREE.InstancedMesh(maakSchilddak(), maakDakMateriaal(), metDak.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const as = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    blokken.forEach((b, i) => {
      q.setFromAxisAngle(as, b.draai);
      m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.breed, b.hoog, b.diep));
      muren.setMatrixAt(i, m);
      muren.setColorAt(i, c.set(b.muur));
    });
    metDak.forEach((b, i) => {
      q.setFromAxisAngle(as, b.draai);
      // dak iets groter dan het huis (dakrand) en met de lange kant langs de breedte
      m.compose(new THREE.Vector3(b.x, b.y + b.hoog, b.z), q, new THREE.Vector3(b.breed * 1.14, b.dakHoog!, b.diep * 1.18));
      daken.setMatrixAt(i, m);
      daken.setColorAt(i, c.set(b.dak!));
    });
    for (const mesh of [muren, daken]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    return { muren, daken, toren };
  }, [huizen, kerk]);

  const t = delen.toren;
  return (
    <group>
      <primitive object={delen.muren} />
      <primitive object={delen.daken} />
      {t && (
        <group position={[t.x, t.y + 2.1, t.z]} rotation-y={t.draai}>
          {/* open klokkenkamer: donker binnenin, met vier hoekpijlers */}
          <mesh position-y={0.2}>
            <boxGeometry args={[0.36, 0.4, 0.36]} />
            <meshStandardMaterial color="#2a2622" roughness={1} />
          </mesh>
          {[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([a, b], i) => (
            <mesh key={i} position={[a * 0.17, 0.2, b * 0.17]} castShadow>
              <boxGeometry args={[0.09, 0.4, 0.09]} />
              <meshStandardMaterial color="#e9dcc0" roughness={0.9} />
            </mesh>
          ))}
          <mesh position-y={0.43}>
            <boxGeometry args={[0.48, 0.06, 0.48]} />
            <meshStandardMaterial color="#d8cbb0" roughness={0.9} />
          </mesh>
          <mesh position-y={0.71} rotation-y={Math.PI / 4} castShadow>
            <coneGeometry args={[0.33, 0.5, 4]} />
            <meshStandardMaterial color="#8e4a2d" roughness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// ---------- De haven: kademuur, steiger en bootjes ----------
// Romp van een boot: doorsnedes van achter (spiegel) naar voor (punt), als een V met bolle zijkanten.
function maakRomp(lengte: number, breedte: number, hoogte: number) {
  const secties = 16;
  const profiel: [number, number][] = [
    [1, 1],
    [0.97, 0.6],
    [0.7, 0.18],
    [0, 0],
    [-0.7, 0.18],
    [-0.97, 0.6],
    [-1, 1],
  ];
  const posities: number[] = [];
  const dek: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= secties; i++) {
    const t = i / secties; // 0 = achter, 1 = voor
    const x = (t - 0.5) * lengte;
    const voor = Math.max(0, t - 0.45) / 0.55;
    const halfBreed = (breedte / 2) * Math.sqrt(Math.max(0, 1 - voor * voor)) * (1 - 0.12 * (1 - t) ** 3);
    const kiel = hoogte * 0.55 * voor ** 2.5; // de kiel loopt voorin omhoog
    const rand = hoogte * (1 + 0.18 * voor * voor); // de boeg staat iets hoger
    for (const [b, h] of profiel) posities.push(x, kiel + (rand - kiel) * h, b * halfBreed);
    dek.push(x, rand * 0.97, halfBreed * 0.96, x, rand * 0.97, -halfBreed * 0.96);
  }
  const n = profiel.length;
  for (let i = 0; i < secties; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      const b = a + n;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  // achterkant (spiegel) dichtmaken
  for (let j = 1; j < n - 1; j++) index.push(0, j + 1, j);
  const romp = new THREE.BufferGeometry();
  romp.setAttribute("position", new THREE.Float32BufferAttribute(posities, 3));
  romp.setIndex(index);
  romp.computeVertexNormals();

  const dekIndex: number[] = [];
  for (let i = 0; i < secties; i++) {
    const a = i * 2;
    dekIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const dekGeo = new THREE.BufferGeometry();
  dekGeo.setAttribute("position", new THREE.Float32BufferAttribute(dek, 3));
  dekGeo.setIndex(dekIndex);
  dekGeo.computeVertexNormals();
  return { romp, dek: dekGeo };
}

type BootSoort = "motor" | "zeil" | "roei";
type Boot = { soort: BootSoort; x: number; z: number; richting: number; romp: string; fase: number; opStrand?: number };

// lengte, breedte, hoogte per soort boot
const BOOTMAAT: Record<BootSoort, [number, number, number]> = { zeil: [1.9, 0.6, 0.3], motor: [1.55, 0.55, 0.3], roei: [0.95, 0.38, 0.17] };

function BootModel({ soort, romp: rompKleur }: { soort: BootSoort; romp: string }) {
  const [lengte, breedte, hoogte] = BOOTMAAT[soort];
  const geo = useMemo(() => maakRomp(lengte, breedte, hoogte), [lengte, breedte, hoogte]);
  return (
    <group>
      <mesh geometry={geo.romp} castShadow receiveShadow>
        <meshStandardMaterial color={rompKleur} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.dek} receiveShadow>
        <meshStandardMaterial color={soort === "roei" ? "#8a6a48" : "#b08a5f"} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {soort === "motor" && (
        <group position={[-lengte * 0.12, hoogte, 0]}>
          {/* kajuit met donkere ramen */}
          <mesh position-y={0.11} castShadow>
            <boxGeometry args={[lengte * 0.32, 0.22, breedte * 0.62]} />
            <meshStandardMaterial color="#f2f2ef" roughness={0.4} />
          </mesh>
          <mesh position={[lengte * 0.165, 0.13, 0]} rotation-z={0.5}>
            <boxGeometry args={[0.02, 0.13, breedte * 0.56]} />
            <meshStandardMaterial color="#1f2a33" roughness={0.1} metalness={0.4} />
          </mesh>
          <mesh position-y={0.23}>
            <boxGeometry args={[lengte * 0.34, 0.025, breedte * 0.66]} />
            <meshStandardMaterial color="#d9d9d4" roughness={0.5} />
          </mesh>
        </group>
      )}
      {soort === "zeil" && (
        <group position={[lengte * 0.08, hoogte, 0]}>
          <mesh position-y={1.15} castShadow>
            <cylinderGeometry args={[0.018, 0.025, 2.3, 8]} />
            <meshStandardMaterial color="#d8d8d8" metalness={0.5} roughness={0.3} />
          </mesh>
          {/* giek en opgerold zeil (de boot ligt voor anker) */}
          <mesh position={[-0.42, 0.28, 0]} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.85, 8]} />
            <meshStandardMaterial color="#1e3a5f" roughness={0.8} />
          </mesh>
          <mesh position={[-0.12, 0.12, 0]}>
            <boxGeometry args={[0.4, 0.18, 0.3]} />
            <meshStandardMaterial color="#f2f2ef" roughness={0.4} />
          </mesh>
        </group>
      )}
      {soort === "roei" && (
        <mesh position-y={hoogte * 0.85}>
          <boxGeometry args={[0.08, 0.025, breedte * 0.85]} />
          <meshStandardMaterial color="#6e5236" roughness={0.8} />
        </mesh>
      )}
    </group>
  );
}

function Haven() {
  const e = eiland();
  const u = HAVEN_RICHTING;
  const p = HAVEN_DWARS;
  const kadeY = HAVEN.kadeHoogte;
  const draai = Math.atan2(-u.z, u.x); // draai waarbij "vooruit" (x) de zee in wijst
  const op = (uit: number, langs: number) => ({ x: HAVEN_KADE.x + u.x * uit + p.x * langs, z: HAVEN_KADE.z + u.z * uit + p.z * langs });

  const steigerLang = 4.6;
  const steigerLangs = -0.9; // steiger iets opzij van het midden
  const boten: Boot[] = useMemo(
    () => [
      { soort: "motor", ...op(1.2, steigerLangs + 0.75), richting: 0, romp: "#f4f4f1", fase: 0 },
      { soort: "motor", ...op(3.0, steigerLangs + 0.75), richting: Math.PI, romp: "#1f3b5a", fase: 1.7 },
      { soort: "roei", ...op(1.4, steigerLangs - 0.6), richting: 0.1, romp: "#b8432f", fase: 3.1 },
      { soort: "motor", ...op(3.4, steigerLangs - 0.75), richting: 0, romp: "#e9e4d8", fase: 4.2 },
      { soort: "zeil", ...op(6.2, 2.0), richting: 0.6, romp: "#f4f4f1", fase: 2.4 },
      { soort: "roei", ...op(-0.7, -2.5), richting: 2.2, romp: "#2f5f7a", fase: 0, opStrand: 1 },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    boten.forEach((b, i) => {
      const g = refs.current[i];
      if (!g || b.opStrand) return;
      g.position.y = -0.1 + Math.sin(t * 1.1 + b.fase) * 0.025;
      g.rotation.x = Math.sin(t * 0.9 + b.fase) * 0.035;
      g.rotation.z = Math.sin(t * 0.7 + b.fase * 2) * 0.02;
    });
  });

  // steiger: planken met kiertjes, en palen in het water
  const planken = Math.floor(steigerLang / 0.14);
  const palen: [number, number][] = [];
  for (let s = 0.6; s <= steigerLang; s += 1.0) palen.push([s, -0.32], [s, 0.32]);

  return (
    <group>
      {/* kademuur van natuursteen */}
      <group position={[HAVEN_KADE.x, 0, HAVEN_KADE.z]} rotation-y={draai}>
        <mesh position={[-0.15, (kadeY - 1.6) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, kadeY + 1.6, HAVEN.kadeHalfLang * 2 - 0.4]} />
          <meshStandardMaterial color="#b3a998" roughness={0.95} />
        </mesh>
        <mesh position={[-0.6, kadeY + 0.02, 0]} receiveShadow>
          <boxGeometry args={[1.7, 0.06, HAVEN.kadeHalfLang * 2 - 0.4]} />
          <meshStandardMaterial color="#a39886" roughness={0.9} />
        </mesh>
        {/* meerpalen */}
        {[-2.2, -1.2, 0.6, 1.6, 2.4].map((l, i) => (
          <mesh key={i} position={[0.0, kadeY + 0.12, l]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.2, 10]} />
            <meshStandardMaterial color="#2d2d2d" roughness={0.6} metalness={0.3} />
          </mesh>
        ))}
        {/* houten steiger */}
        <group position={[0, kadeY - 0.06, steigerLangs]}>
          {Array.from({ length: planken }, (_, i) => (
            <mesh key={i} position={[0.1 + i * 0.14, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.12, 0.05, 0.78]} />
              <meshStandardMaterial color={i % 3 === 0 ? "#86664a" : i % 3 === 1 ? "#7a5b3f" : "#8f6f50"} roughness={0.85} />
            </mesh>
          ))}
          {palen.map(([s, l], i) => (
            <mesh key={i} position={[s, -0.75, l * 1.25]} castShadow>
              <cylinderGeometry args={[0.055, 0.06, 1.7, 8]} />
              <meshStandardMaterial color="#4e3b2a" roughness={0.9} />
            </mesh>
          ))}
        </group>
      </group>

      {/* bootjes */}
      {boten.map((b, i) => {
        const grondY = b.opStrand ? e.hoogte(b.x, b.z) - 0.02 : -0.1;
        return (
          <group
            key={i}
            ref={(g) => {
              refs.current[i] = g;
            }}
            position={[b.x, grondY, b.z]}
            rotation={[0, draai + b.richting, b.opStrand ? 0.12 : 0]}
          >
            <BootModel soort={b.soort} romp={b.romp} />
          </group>
        );
      })}
    </group>
  );
}

// ---------- Wegwijzers: houten paal met een pijlbordje ----------
function maakBordTextuur(tekst: string, kleur: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#7a5a3c";
  ctx.fillRect(0, 0, 256, 64);
  // houtnerf
  const rnd = willekeurig(tekst.length * 31 + 7);
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = `rgba(40, 25, 12, ${0.15 + rnd() * 0.2})`;
    ctx.lineWidth = 1 + rnd() * 2;
    ctx.beginPath();
    const y = rnd() * 64;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y + (rnd() - 0.5) * 8, 170, y + (rnd() - 0.5) * 8, 256, y + (rnd() - 0.5) * 6);
    ctx.stroke();
  }
  ctx.fillStyle = kleur;
  ctx.fillRect(10, 10, 14, 44);
  ctx.fillStyle = "#f6efe2";
  ctx.font = `600 ${tekst.length > 6 ? 26 : 36}px Arial, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText(tekst, 36, 34);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Wegwijzer({ x, z, richting, tekst, kleur, breed = 0.62 }: { x: number; z: number; richting: number; tekst: string; kleur: string; breed?: number }) {
  const y = eiland().hoogte(x, z);
  const textuur = useMemo(() => maakBordTextuur(tekst, kleur), [tekst, kleur]);
  return (
    <group position={[x, y - 0.05, z]} rotation-y={-richting} scale={1.5}>
      <mesh position-y={0.48} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.96, 8]} />
        <meshStandardMaterial color="#5a4330" roughness={0.9} />
      </mesh>
      {/* bordje, met de punt in de looprichting */}
      <group position={[breed / 2 - 0.05, 0.78, 0]}>
        <mesh castShadow>
          <boxGeometry args={[breed, 0.16, 0.03]} />
          <meshStandardMaterial map={textuur} roughness={0.85} />
        </mesh>
        <mesh position-x={breed / 2 + 0.055} rotation={[Math.PI / 2, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.093, 0.093, 0.03, 3]} />
          <meshStandardMaterial color="#7a5a3c" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function Wegwijzers({ vakjes }: { vakjes: Vakje[] }) {
  const borden = vakjes
    .filter((v) => v.nummer === 0)
    .map((v) => {
      // iets voor het eerste vakje, links naast het pad
      const terug = 0.8;
      const opzij = 0.95;
      const x = v.x - Math.cos(v.hoek) * terug - Math.sin(v.hoek) * opzij;
      const z = v.z - Math.sin(v.hoek) * terug + Math.cos(v.hoek) * opzij;
      return { x, z, richting: v.hoek, tekst: `H${v.laag + 1}`, kleur: LAAGKLEUREN[v.laag % LAAGKLEUREN.length] };
    });
  // bord op de kade: naar het pad
  const eerste = vakjes[0];
  const kadeX = HAVEN_KADE.x - HAVEN_RICHTING.x * 0.6 - HAVEN_DWARS.x * 2.0;
  const kadeZ = HAVEN_KADE.z - HAVEN_RICHTING.z * 0.6 - HAVEN_DWARS.z * 2.0;
  const naarPad = eerste ? Math.atan2(eerste.z - kadeZ, eerste.x - kadeX) : 0;
  return (
    <group>
      {borden.map((b, i) => (
        <Wegwijzer key={i} {...b} />
      ))}
      <Wegwijzer x={kadeX} z={kadeZ} richting={naarPad} tekst="Pad naar de top" kleur={LAAGKLEUREN[0]} breed={0.95} />
    </group>
  );
}

// ---------- Het pad met vakjes (stenen tegels) ----------
function Pad({
  vakjes,
  gehaald: gehaaldLijst,
  beklommen,
  pionIndex,
  gekozenLaag,
  onKiesVakje,
}: {
  vakjes: Vakje[];
  gehaald: boolean[];
  beklommen: boolean[];
  pionIndex: number;
  gekozenLaag: number | "top" | null;
  onKiesVakje: (index: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const huidig = vakjes[Math.min(pionIndex, vakjes.length - 1)];

  return (
    <group>
      {vakjes.map((v, i) => {
        const kleur = LAAGKLEUREN[v.laag % LAAGKLEUREN.length];
        const gehaald = gehaaldLijst[i] ?? false;
        const opgelicht = hover === i || gekozenLaag === v.laag;
        return (
          <group key={i} position={[v.x, v.y + (opgelicht ? 0.12 : 0), v.z]} rotation-y={-v.hoek}>
            {/* gekleurde rand */}
            <RoundedBox
              args={[0.98, 0.12, 0.98]}
              radius={0.04}
              smoothness={2}
              position-y={0.02}
              castShadow
              receiveShadow
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                onKiesVakje(i);
              }}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                setHover(i);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                setHover(null);
                document.body.style.cursor = "auto";
              }}
            >
              <meshStandardMaterial color={kleur} roughness={0.7} />
            </RoundedBox>
            {/* stenen tegel (gekleurd als je hem gehaald hebt) */}
            <RoundedBox args={[0.8, 0.08, 0.8]} radius={0.03} smoothness={2} position-y={0.08} receiveShadow castShadow>
              <meshStandardMaterial color={gehaald ? kleur : "#d9d2c3"} roughness={0.85} />
            </RoundedBox>
            {/* label "H1", "H2", ... bij het eerste vakje van elke laag */}
            {v.nummer === 0 && (
              <Label tekst={`H${v.laag + 1}${beklommen[v.laag] ? " ✓" : ""}`} kleur={kleur} hoogte={1.0} />
            )}
          </group>
        );
      })}
      {huidig && <Pion x={huidig.x} y={huidig.y + 0.12} z={huidig.z} />}
    </group>
  );
}

// ---------- Een bordje met tekst dat altijd naar de camera kijkt ----------
function Label({ tekst, kleur, hoogte: y }: { tekst: string; kleur: string; hoogte: number }) {
  const textuur = useMemo(() => {
    const canvas = document.createElement("canvas");
    const breed = tekst.length > 2;
    canvas.width = breed ? 192 : 128;
    canvas.height = 72;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = kleur;
    ctx.beginPath();
    ctx.roundRect(4, 4, canvas.width - 8, 64, 14);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 40px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tekst, canvas.width / 2, 38);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [tekst, kleur]);

  return (
    <sprite position-y={y} scale={[tekst.length > 2 ? 2.1 : 1.4, 0.79, 1]}>
      <spriteMaterial map={textuur} depthWrite={false} />
    </sprite>
  );
}

// ---------- De pion: laat zien waar je bent ----------
function Pion({ x, y, z }: { x: number; y: number; z: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = y + Math.abs(Math.sin(clock.elapsedTime * 2.4)) * 0.35;
  });
  return (
    <group ref={ref} position={[x, y, z]}>
      <mesh position-y={1.05} castShadow>
        <sphereGeometry args={[0.3, 24, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <mesh position-y={0.62} rotation-x={Math.PI} castShadow>
        <coneGeometry args={[0.22, 0.65, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <mesh position-y={1.05}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#1f3b57" />
      </mesh>
    </group>
  );
}

// ---------- Bomen ----------
// Twee soorten: dennen (hoger op de berg) en loofbomen (lager). Elke boom is een beetje anders
// van grootte, kleur en stand. "Instanced" betekent: de computer tekent duizenden bomen in één keer.
function kleurGeometrie(g: THREE.BufferGeometry, kleur: (y: number) => THREE.Color) {
  const pos = g.attributes.position;
  const kleuren = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = kleur(pos.getY(i));
    kleuren.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(kleuren, 3));
  return g;
}

function bobbelVorm(g: THREE.BufferGeometry, midden: THREE.Vector3, sterkte: number, zaad: number) {
  // Punten een beetje verschuiven en de "normaal" (richting van het licht) van het midden af laten wijzen:
  // dan oogt een bladerdak zacht en rond in plaats van hoekig.
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = lagenRuis(v.x * 5 + zaad, v.y * 5 + v.z * 3, 2);
    const richting = v.clone().sub(midden).normalize();
    v.addScaledVector(richting, r * sterkte);
    pos.setXYZ(i, v.x, v.y, v.z);
    const n = richting.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
}

function maakDen() {
  const bruin = new THREE.Color("#4a3626");
  const stam = kleurGeometrie(new THREE.CylinderGeometry(0.03, 0.055, 0.5, 6).translate(0, 0.25, 0), () => bruin);
  const delen: THREE.BufferGeometry[] = [stam];
  const donker = new THREE.Color("#1c3320");
  const licht = new THREE.Color("#3b5c35");
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const r = 0.42 * (1 - t * 0.75);
    const h = 0.55 * (1 - t * 0.3);
    const y0 = 0.3 + i * 0.27;
    const kegel = new THREE.ConeGeometry(r, h, 8, 1).translate(0, y0 + h / 2, 0);
    bobbelVorm(kegel, new THREE.Vector3(0, y0 + h * 0.2, 0), 0.05, i * 3.1);
    delen.push(kleurGeometrie(kegel, (y) => donker.clone().lerp(licht, Math.min(1, Math.max(0, (y - y0) / h)) * 0.7 + t * 0.3)));
  }
  return mergeGeometries(delen)!;
}

function maakLoofboom() {
  const bruin = new THREE.Color("#5a4330");
  const stam = kleurGeometrie(new THREE.CylinderGeometry(0.04, 0.07, 0.6, 6).translate(0, 0.3, 0), () => bruin).toNonIndexed();
  const delen: THREE.BufferGeometry[] = [stam];
  const donker = new THREE.Color("#2c4a1f");
  const licht = new THREE.Color("#5f8136");
  const bollen: [number, number, number, number][] = [
    [0, 0.85, 0, 0.42],
    [0.22, 0.72, 0.1, 0.3],
    [-0.2, 0.75, -0.12, 0.32],
    [0.05, 1.08, -0.05, 0.3],
    [-0.05, 0.7, 0.24, 0.28],
  ];
  bollen.forEach(([x, y, z, r], i) => {
    // alleen de grote middelste bol fijn, de kleine bollen grof (scheelt veel rekenwerk; van een afstand zie je het niet)
    const bol = new THREE.IcosahedronGeometry(r, i === 0 ? 1 : 0).translate(x, y, z);
    bobbelVorm(bol, new THREE.Vector3(x, y, z), 0.06, i * 7.7);
    delen.push(kleurGeometrie(bol, (yy) => donker.clone().lerp(licht, Math.min(1, Math.max(0, (yy - 0.5) / 0.75)))));
  });
  return mergeGeometries(delen)!;
}

type Boom = { x: number; y: number; z: number; s: number; draai: number; den: boolean; tint: number };

function Bomen({ e, ops }: { e: Eiland; ops: boolean }) {
  const meshes = useMemo(() => {
    const rnd = willekeurig(42);
    const dennen: Boom[] = [];
    const loof: Boom[] = [];
    if (ops) {
      // OPS: loofbomen in tuintjes tussen de huizen en een groene rand rond het stadje
      for (let poging = 0; poging < 30000 && dennen.length + loof.length < 900; poging++) {
        const hoek = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd()) * 16;
        const x = Math.cos(hoek) * r;
        const z = Math.sin(hoek) * r;
        const y = e.hoogte(x, z);
        if (y < 1.05) continue; // niet op het strand
        if (e.afstandTotPad(x, z) < 1.1) continue; // niet op de straat
        if (bijStadsgebouw(x, z, 0.3) || kanaalAfstand(x, z) < 1.1) continue; // geen boom door een huis of in een kanaal
        if (rnd() > 0.15 + 0.85 * zacht(-0.2, 0.35, lagenRuis(x * 0.15 + 4, z * 0.15, 3))) continue;
        const den = rnd() < 0.45; // bij OPS zijn de "dennen" cipressen (zoals aan het Comomeer)
        (den ? dennen : loof).push({ x, y, z, s: 0.5 + rnd() * 0.45, draai: rnd() * Math.PI * 2, den, tint: rnd() });
      }
    }
    for (let poging = 0; !ops && poging < 40000 && dennen.length + loof.length < 2400; poging++) {
      const hoek = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 17;
      const x = Math.cos(hoek) * r;
      const z = Math.sin(hoek) * r;
      const y = e.hoogte(x, z);
      if (y < 1.05) continue; // niet op het strand
      if (r < 2.9) continue; // top vrijhouden voor het gebouw
      if (y > 9.2 + rnd() * 1.2) continue; // boomgrens
      const st = 0.3;
      const helling = Math.hypot(e.hoogte(x + st, z) - e.hoogte(x - st, z), e.hoogte(x, z + st) - e.hoogte(x, z - st)) / (2 * st);
      if (helling > 0.75) continue; // niet op steile rots
      if (e.afstandTotPad(x, z) < 1.0) continue; // niet op het pad
      if (meerAfstand(x, z) < MEER.meerStraal + 0.6) continue; // niet in het meer
      if (bijGebouw(x, z, 0.45)) continue; // geen boom door een huis
      const dicht = zacht(-0.25, 0.3, lagenRuis(x * 0.13, z * 0.13, 3)); // bos of open weide
      if (rnd() > 0.12 + 0.88 * dicht) continue;
      const den = rnd() < 0.1 + 0.8 * zacht(2, 7, y);
      const boom = { x, y, z, s: 0.65 + rnd() * 0.65, draai: rnd() * Math.PI * 2, den, tint: rnd() };
      (den ? dennen : loof).push(boom);
    }

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const maak = (geometrie: THREE.BufferGeometry, lijst: Boom[], ruwheid: number) => {
      const mesh = new THREE.InstancedMesh(geometrie, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: ruwheid }), lijst.length);
      lijst.forEach((b, i) => {
        q.setFromEuler(new THREE.Euler((b.tint - 0.5) * 0.08, b.draai, (b.s - 1) * 0.1));
        const hoogteSchaal = b.den ? b.s * (0.9 + b.tint * 0.4) : b.s;
        m.compose(new THREE.Vector3(b.x, b.y - 0.05, b.z), q, new THREE.Vector3(b.s, hoogteSchaal, b.s));
        mesh.setMatrixAt(i, m);
        // kleine kleurverschillen: sommige bomen donkerder, andere wat geler
        c.setRGB(1, 1, 1).multiplyScalar(0.72 + b.tint * 0.3);
        if (!b.den && b.tint > 0.85) c.setRGB(0.98, 0.92, 0.62);
        mesh.setColorAt(i, c);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };
    return [maak(ops ? maakCipres() : maakDen(), dennen, 0.9), maak(maakLoofboom(), loof, 0.85)];
  }, [e, ops]);

  return (
    <group>
      {meshes.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </group>
  );
}

// ---------- De top: vuurtoren (KWA) ----------
// Rood-witte toren met omloop, glazen lantaarnkamer, draaiende lichtbundel en een wachtershuisje.
function Vuurtoren({ gekozen, onKies }: { gekozen: boolean; onKies: () => void }) {
  const y = eiland().hoogte(0, 0);
  const bundel = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (bundel.current) bundel.current.rotation.y += delta * 0.8;
  });

  // toren in banden: van onder (breed) naar boven (smal)
  const banden = 7;
  const torenHoog = 3.6;
  const onder = 0.62;
  const boven = 0.42;
  const straalOp = (h: number) => onder + (boven - onder) * (h / torenHoog);
  const top = 0.3 + torenHoog;

  return (
    <group
      position={[0, y - 0.05, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onKies();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => (document.body.style.cursor = "auto")}
    >
      {/* stenen voet */}
      <mesh position-y={0.15} castShadow receiveShadow>
        <cylinderGeometry args={[1.0, 1.15, 0.3, 32]} />
        <meshStandardMaterial color="#a89f90" roughness={0.95} />
      </mesh>
      {/* toren met banden */}
      {Array.from({ length: banden }, (_, i) => {
        const h0 = (i / banden) * torenHoog;
        const h1 = ((i + 1) / banden) * torenHoog;
        return (
          <mesh key={i} position-y={0.3 + (h0 + h1) / 2} castShadow receiveShadow>
            <cylinderGeometry args={[straalOp(h1), straalOp(h0), h1 - h0, 40]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#f1eee8" : "#b3302a"} roughness={0.6} />
          </mesh>
        );
      })}
      {/* kleine raampjes */}
      {[0.9, 1.9, 2.9].map((h, i) => {
        const r = straalOp(h) + 0.005;
        const hoek = i * 2.1;
        return (
          <mesh key={i} position={[Math.cos(hoek) * r, 0.3 + h, Math.sin(hoek) * r]} rotation-y={-hoek + Math.PI / 2}>
            <boxGeometry args={[0.12, 0.2, 0.02]} />
            <meshStandardMaterial color="#1d242b" roughness={0.2} />
          </mesh>
        );
      })}
      {/* omloop met reling */}
      <mesh position-y={top + 0.04} castShadow>
        <cylinderGeometry args={[0.66, 0.6, 0.1, 40]} />
        <meshStandardMaterial color="#2f3337" roughness={0.6} />
      </mesh>
      <mesh position-y={top + 0.32} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.63, 0.012, 6, 48]} />
        <meshStandardMaterial color="#2f3337" metalness={0.6} roughness={0.4} />
      </mesh>
      {Array.from({ length: 20 }, (_, i) => {
        const hoek = (i / 20) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(hoek) * 0.63, top + 0.2, Math.sin(hoek) * 0.63]}>
            <cylinderGeometry args={[0.008, 0.008, 0.26, 4]} />
            <meshStandardMaterial color="#2f3337" metalness={0.6} roughness={0.4} />
          </mesh>
        );
      })}
      {/* lantaarnkamer: glas met een gloeiende lamp */}
      <mesh position-y={top + 0.38}>
        <cylinderGeometry args={[0.36, 0.36, 0.56, 24, 1, true]} />
        <meshStandardMaterial color={gekozen ? "#cfe9ff" : "#9fc4d8"} transparent opacity={0.35} roughness={0.05} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={top + 0.38}>
        <sphereGeometry args={[0.15, 20, 20]} />
        <meshStandardMaterial color="#fff2c4" emissive="#ffd77a" emissiveIntensity={gekozen ? 6 : 3} />
      </mesh>
      {/* koepel */}
      <mesh position-y={top + 0.66} castShadow>
        <sphereGeometry args={[0.4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3a2d2a" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position-y={top + 1.12}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#3a2d2a" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position-y={top + 1.0}>
        <cylinderGeometry args={[0.02, 0.02, 0.3, 6]} />
        <meshStandardMaterial color="#3a2d2a" />
      </mesh>
      {/* draaiende lichtbundel (licht doorzichtig, je ziet hem vooral als de top gekozen is) */}
      <group ref={bundel} position-y={top + 0.38}>
        {/* raycast uit: klikken gaan door de bundel heen (anders vangt hij klikken op vakjes) */}
        <mesh position-x={2.2} rotation-z={Math.PI / 2} raycast={() => null}>
          <coneGeometry args={[0.55, 4.4, 24, 1, true]} />
          <meshBasicMaterial color="#fff3c9" transparent opacity={gekozen ? 0.1 : 0.03} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* wachtershuisje aan de voet */}
      <group position={[0.95, 0.3, 0.55]} rotation-y={-0.5}>
        <mesh position-y={0.3} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.6, 0.65]} />
          <meshStandardMaterial color="#f1eee8" roughness={0.8} />
        </mesh>
        <mesh position-y={0.75} rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[0.6, 0.32, 4]} />
          <meshStandardMaterial color="#9a3a2c" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.22, 0.33]}>
          <boxGeometry args={[0.16, 0.3, 0.02]} />
          <meshStandardMaterial color="#3b4a3a" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

// ---------- De top van OPS: het stadhuis op het marktplein ----------
// Een statig stenen gebouw met hoge ramen, een leien dak en een klokkentoren met een koperen spits.
// De voorkant kijkt naar het eind van het pad, zodat je er vanaf de straat recht op afloopt.
function maakKlokTextuur() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f3efe4";
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#2b2622";
  ctx.lineWidth = 5;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    ctx.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
    ctx.stroke();
  }
  // wijzers: tien over tien
  ctx.lineCap = "round";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64 - 22, 64 - 18);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64 + 30, 64 - 30);
  ctx.stroke();
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Stadhuis({ gekozen, onKies }: { gekozen: boolean; onKies: () => void }) {
  const { pad } = opsEiland();
  const n = pad.x.length - 1;
  const draai = Math.atan2(pad.x[n], pad.z[n]); // voorgevel naar het eind van het pad
  const klok = useMemo(() => maakKlokTextuur(), []);
  const dak = useMemo(() => maakSchilddak(), []);
  const steen = "#ecdccd"; // licht roze-wit, zoals een Venetiaans palazzo
  const breed = 2.6;
  const diep = 1.4;
  const hoog = 1.5;
  const torenHoog = 3.6;
  const baksteen = "#a8563f"; // de toren is van rode baksteen, zoals de campanile van Venetië

  return (
    <group
      position={[0, MARKT_Y, 0]}
      rotation-y={draai}
      onClick={(ev) => {
        ev.stopPropagation();
        onKies();
      }}
      onPointerOver={(ev) => {
        ev.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => (document.body.style.cursor = "auto")}
    >
      {/* marktplein met keien */}
      <mesh position-y={0.01} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[3.05, 64]} />
        <meshStandardMaterial color="#a99d89" roughness={0.95} />
      </mesh>
      {/* hoofdgebouw met sokkel en kroonlijst */}
      <mesh position-y={0.12} castShadow receiveShadow>
        <boxGeometry args={[breed + 0.12, 0.24, diep + 0.12]} />
        <meshStandardMaterial color="#b9ad97" roughness={0.95} />
      </mesh>
      <mesh position-y={hoog / 2 + 0.1} castShadow receiveShadow>
        <boxGeometry args={[breed, hoog, diep]} />
        <meshStandardMaterial color={steen} roughness={0.9} />
      </mesh>
      <mesh position-y={hoog + 0.14} castShadow>
        <boxGeometry args={[breed + 0.1, 0.08, diep + 0.1]} />
        <meshStandardMaterial color="#cfc3ab" roughness={0.9} />
      </mesh>
      {/* hoge ramen op twee verdiepingen, voor en achter */}
      {[-1, 1].flatMap((kant) =>
        [-0.95, -0.55, 0.55, 0.95].flatMap((x) =>
          [0.55, 1.2].map((y) => (
            <mesh key={`${kant}${x}${y}`} position={[x, y, (kant * diep) / 2 + kant * 0.005]}>
              <boxGeometry args={[0.18, 0.4, 0.02]} />
              <meshStandardMaterial color={gekozen ? "#ffd98a" : "#1d2328"} emissive={gekozen ? "#ffb347" : "#000000"} emissiveIntensity={gekozen ? 1.2 : 0} roughness={0.2} />
            </mesh>
          )),
        ),
      )}
      {/* voordeur met trappetje */}
      <mesh position={[0, 0.42, diep / 2 + 0.005]}>
        <boxGeometry args={[0.36, 0.6, 0.02]} />
        <meshStandardMaterial color="#4a3426" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.06, diep / 2 + 0.2]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.12, 0.35]} />
        <meshStandardMaterial color="#b9ad97" roughness={0.95} />
      </mesh>
      {/* leien schilddak */}
      <mesh geometry={dak} position-y={hoog + 0.18} scale={[breed + 0.2, 0.7, diep + 0.22]} castShadow>
        <meshStandardMaterial color="#4f4b4c" roughness={0.75} />
      </mesh>
      {/* klokkentoren midden op het dak */}
      <group position-y={hoog + 0.18}>
        <mesh position-y={torenHoog / 2 - 0.2} castShadow>
          <boxGeometry args={[0.62, torenHoog - 0.4, 0.62]} />
          <meshStandardMaterial color={baksteen} roughness={0.9} />
        </mesh>
        {/* vier klokken */}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation-y={(i * Math.PI) / 2}>
            <mesh position={[0, torenHoog - 1.05, 0.315]}>
              <circleGeometry args={[0.22, 32]} />
              <meshStandardMaterial map={klok} emissive="#ffe2a0" emissiveMap={klok} emissiveIntensity={gekozen ? 0.9 : 0} roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* open klokkenkamer met hoekpijlers */}
        <mesh position-y={torenHoog - 0.4}>
          <boxGeometry args={[0.5, 0.42, 0.5]} />
          <meshStandardMaterial color="#2a2622" roughness={1} />
        </mesh>
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([a, b], i) => (
          <mesh key={i} position={[a * 0.27, torenHoog - 0.4, b * 0.27]} castShadow>
            <boxGeometry args={[0.1, 0.42, 0.1]} />
            <meshStandardMaterial color={steen} roughness={0.9} />
          </mesh>
        ))}
        <mesh position-y={torenHoog - 0.15}>
          <boxGeometry args={[0.72, 0.08, 0.72]} />
          <meshStandardMaterial color="#cfc3ab" roughness={0.9} />
        </mesh>
        {/* koperen spits (groen uitgeslagen) met een windvaantje */}
        <mesh position-y={torenHoog + 0.45} rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[0.46, 1.15, 4]} />
          <meshStandardMaterial color="#5d8c7a" roughness={0.6} metalness={0.2} />
        </mesh>
        <mesh position-y={torenHoog + 1.15}>
          <cylinderGeometry args={[0.015, 0.015, 0.3, 6]} />
          <meshStandardMaterial color="#2f2a26" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

// ---------- Cipres: slanke, donkere boom (typisch voor het Comomeer) ----------
function maakCipres() {
  const bruin = new THREE.Color("#4a3626");
  const stam = kleurGeometrie(new THREE.CylinderGeometry(0.025, 0.04, 0.3, 6).translate(0, 0.15, 0), () => bruin).toNonIndexed();
  // het profiel van de kruin: smal onderaan, iets breder, dan een lange punt
  const profiel = [
    [0.0, 0.18],
    [0.13, 0.25],
    [0.17, 0.55],
    [0.15, 1.05],
    [0.09, 1.55],
    [0.0, 1.95],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const kruin = new THREE.LatheGeometry(profiel, 9).toNonIndexed();
  kruin.computeVertexNormals();
  bobbelVorm(kruin, new THREE.Vector3(0, 0.9, 0), 0.03, 4.2);
  const donker = new THREE.Color("#17301c");
  const licht = new THREE.Color("#33542f");
  return mergeGeometries([stam, kleurGeometrie(kruin, (y) => donker.clone().lerp(licht, Math.min(1, y / 2) * 0.6))])!;
}

// ---------- Venetië: bruggetjes over de kanalen, gondels en meerpalen ----------
const PAAL_KLEUREN = ["#2c4d86", "#b03a35", "#eeeae0"];

function Venetie() {
  const lijst = useMemo(() => ({ bruggen: bruggen(), gondels: gondels(), palen: meerpalen(), paalHuizen: paalHuizen() }), []);
  const romp = useMemo(() => maakRomp(2.1, 0.36, 0.17), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = -0.06 + Math.sin(t * 1.2 + i * 1.7) * 0.02;
      g.rotation.x = Math.sin(t * 0.9 + i) * 0.03;
    });
  });
  const steen = "#cfc5b2";

  return (
    <group>
      {/* stenen bruggetjes met een boog eronder en een lage borstwering */}
      {lijst.bruggen.map((b, i) => (
        <group key={i} position={[b.x, b.y, b.z]} rotation-y={-b.hoek}>
          <mesh position-y={-0.1} castShadow receiveShadow>
            <boxGeometry args={[2.7, 0.14, 1.3]} />
            <meshStandardMaterial color={steen} roughness={0.9} />
          </mesh>
          <mesh position-y={-1.08} scale={[1, 1, 5.2]} castShadow>
            <torusGeometry args={[1.0, 0.12, 8, 28, Math.PI]} />
            <meshStandardMaterial color={steen} roughness={0.9} />
          </mesh>
          {[-0.6, 0.6].map((z) => (
            <mesh key={z} position={[0, 0.07, z]} castShadow>
              <boxGeometry args={[2.7, 0.22, 0.1]} />
              <meshStandardMaterial color="#e2d9c6" roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}

      {/* gondels: lang, smal en zwart, met de ijzeren "ferro" op de voorsteven */}
      {lijst.gondels.map((g, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[g.x, -0.06, g.z]}
          rotation-y={g.draai}
        >
          <mesh geometry={romp.romp} castShadow>
            <meshStandardMaterial color="#141414" roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={romp.dek}>
            <meshStandardMaterial color="#5a3b28" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[1.02, 0.3, 0]}>
            <boxGeometry args={[0.03, 0.2, 0.08]} />
            <meshStandardMaterial color="#c9c9c9" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[-0.1, 0.22, 0]}>
            <boxGeometry args={[0.32, 0.08, 0.26]} />
            <meshStandardMaterial color="#7a1f24" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* huizen op palen: een houten vlonder boven het water met palen tot in de bodem */}
      {lijst.paalHuizen.map((h, i) => (
        <group key={`p${i}`} position={[h.x, h.y, h.z]} rotation-y={h.draai}>
          <mesh position-y={-0.07} castShadow receiveShadow>
            <boxGeometry args={[h.breed + 0.14, 0.12, h.diep + 0.16]} />
            <meshStandardMaterial color="#6e5a44" roughness={0.9} />
          </mesh>
          {[-0.5, 0, 0.5].flatMap((a) =>
            [-0.5, 0.5].map((b) => (
              <mesh key={`${a}${b}`} position={[a * h.breed, -1.0, b * h.diep]} castShadow>
                <cylinderGeometry args={[0.055, 0.065, 1.9, 8]} />
                <meshStandardMaterial color="#4b3b2b" roughness={0.95} />
              </mesh>
            )),
          )}
        </group>
      ))}

      {/* meerpalen: houten palen met een geverfde kop */}
      {lijst.palen.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position-y={0.1} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 2.0, 8]} />
            <meshStandardMaterial color="#5a4632" roughness={0.9} />
          </mesh>
          <mesh position-y={0.95}>
            <cylinderGeometry args={[0.052, 0.052, 0.45, 8]} />
            <meshStandardMaterial color={PAAL_KLEUREN[p.kleur]} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
