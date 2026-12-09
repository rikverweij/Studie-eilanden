"use client";
// De 3D-berg zelf. "use client" betekent: dit stuk draait in de browser van de gebruiker
// (3D tekenen kan alleen daar, niet op de server).

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, OrbitControls, RoundedBox, Sky } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EILAND, eiland, lagenRuis, vakjesPad, willekeurig, zacht, type Vakje } from "./terrein";

// Eén kleur per hoofdstuk (laag)
export const LAAGKLEUREN = ["#c9a227", "#d9822b", "#c4553f", "#9b4f8f", "#5a6fbf", "#2f8f9d", "#4f9a5b"];

// ---------- Sfeer: lucht, zon en mist ----------
// Probeer in de adresbalk ?sfeer=goud of ?sfeer=meer om de andere varianten te zien.
type Sfeer = {
  zon: [number, number, number];
  troebel: number; // hoe wazig de lucht is
  rayleigh: number; // hoe blauw/rood de lucht kleurt
  licht: number;
  lichtKleur: string;
  lucht: [string, string, number]; // licht van boven, licht van onder, sterkte
  mist: string;
  omgeving: number; // hoeveel licht de lucht zelf geeft
  bergenRondom: boolean;
};

const SFEREN: Record<string, Sfeer> = {
  zomer: {
    zon: [22, 32, 14],
    troebel: 3.5,
    rayleigh: 1.0,
    licht: 1.9,
    lichtKleur: "#fff3e0",
    lucht: ["#dcecff", "#55663f", 0.15],
    mist: "#c7dbe6",
    omgeving: 0.5,
    bergenRondom: false,
  },
  goud: {
    zon: [34, 8, -12],
    troebel: 7,
    rayleigh: 2.4,
    licht: 1.9,
    lichtKleur: "#ffc58f",
    lucht: ["#ffdcb8", "#4a4636", 0.22],
    mist: "#d9c1a6",
    omgeving: 0.45,
    bergenRondom: false,
  },
};
SFEREN.meer = { ...SFEREN.zomer, bergenRondom: true, mist: "#c3d6df" };

type Props = {
  vragenPerLaag: number[];
  gehaald: boolean[]; // per vakje: al goed beantwoord?
  beklommen: boolean[]; // per hoofdstuk: beklommen (op meerdere dagen goed)?
  pionIndex: number; // op welk vakje de pion staat
  gekozenLaag: number | "top" | null; // welke laag oplicht
  onKiesVakje: (index: number) => void;
  onKiesTop: () => void;
};

export function Berg3D(props: Props) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [30, 21, 30], fov: 38, far: 900 }}>
      <BergScene {...props} />
    </Canvas>
  );
}

function BergScene({ vragenPerLaag, gehaald, beklommen, pionIndex, gekozenLaag, onKiesVakje, onKiesTop }: Props) {
  const vakjes = useMemo(() => vakjesPad(vragenPerLaag), [vragenPerLaag]);
  const s = useMemo(() => {
    const naam = new URLSearchParams(window.location.search).get("sfeer") ?? "zomer";
    return SFEREN[naam] ?? SFEREN.zomer;
  }, []);

  return (
    <>
      {/* Lucht, mist en licht. Environment maakt van de lucht een lichtbron: water en grond weerkaatsen hem */}
      <Sky sunPosition={s.zon} turbidity={s.troebel} rayleigh={s.rayleigh} distance={600} />
      <Environment resolution={256} frames={1} environmentIntensity={s.omgeving}>
        <Sky sunPosition={s.zon} turbidity={s.troebel} rayleigh={s.rayleigh} distance={400} />
      </Environment>
      <fog attach="fog" args={[s.mist, 70, s.bergenRondom ? 320 : 220]} />
      <hemisphereLight args={s.lucht} />
      <directionalLight
        position={s.zon}
        color={s.lichtKleur}
        intensity={s.licht}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-far={120}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
      />

      <Terrein />
      <Water />
      {s.bergenRondom && <BergenRondom />}
      <Bomen />
      <Pad vakjes={vakjes} gehaald={gehaald} beklommen={beklommen} pionIndex={pionIndex} gekozenLaag={gekozenLaag} onKiesVakje={onKiesVakje} />
      <Verkeerstoren gekozen={gekozenLaag === "top"} onKies={onKiesTop} />

      <CameraAfstand />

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
  for (int i = 0; i < 5; i++) { s += a * vruis(p); p = p * 2.03 + vec2(17.3, -9.1); a *= 0.5; }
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

  // rots met laagjes (zoals kalksteen)
  float laagjes = sin(h * 6.0 + n1 * 4.0 + n2 * 1.5) * 0.5 + 0.5;
  vec3 rots = mix(lin(vec3(0.36, 0.34, 0.31)), lin(vec3(0.62, 0.60, 0.55)), clamp(smoothstep(-0.3, 0.5, n2) * 0.7 + laagjes * 0.3, 0.0, 1.0));
  rots *= 0.8 + 0.4 * (n3 * 0.5 + 0.5);
  float rotsMasker = smoothstep(0.36, 0.5, helling + n2 * 0.14);

  // zand: nat en donker bij het water, droog en licht hoger op het strand
  vec3 zand = mix(lin(vec3(0.55, 0.48, 0.36)), lin(vec3(0.80, 0.73, 0.58)), smoothstep(0.3, 0.75, h + n2 * 0.08));
  zand *= 0.92 + 0.16 * (n3 * 0.5 + 0.5);
  float zandMasker = 1.0 - smoothstep(0.8, 1.05, h + n1 * 0.25);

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
  float sterkte = mix(0.35, 1.3, rotsMasker) * (1.0 - padMasker * 0.6);
  float e = 0.04;
  float b0 = bobbel(p);
  vec3 g = vec3(bobbel(p + vec2(e, 0.0)) - b0, 0.0, bobbel(p + vec2(0.0, e)) - b0) / e;
  nW = normalize(N - g * sterkte * 0.08);
}
`;

function maakTerreinMateriaal() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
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
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(tNormaal, 0.0)).xyz);");
  };
  return m;
}

function Terrein() {
  const { geometrie, materiaal } = useMemo(() => {
    const e = eiland();
    const n = EILAND.punten;
    const g = new THREE.PlaneGeometry(EILAND.grootte, EILAND.grootte, n - 1, n - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, e.hoogtes[i]);
    g.computeVertexNormals();
    g.setAttribute("padSterkte", new THREE.BufferAttribute(e.padSterkte, 1));
    return { geometrie: g, materiaal: maakTerreinMateriaal() };
  }, []);

  return <mesh geometry={geometrie} material={materiaal} receiveShadow castShadow />;
}

// ---------- De zee ----------
// Turquoise waar het ondiep is, donkerblauw waar het diep is, met golven die naar het strand rollen
// en wit schuim aan de kust. De lucht spiegelt in het water.
const WATER_FUNCTIE = /* glsl */ `
uniform float uTijd;
varying float vDiepte;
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
      .replace("#include <common>", "#include <common>\nattribute float diepte;\nuniform float uTijd;\nvarying float vDiepte;\nvarying vec3 vWPos;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vDiepte = diepte;
        float branding = smoothstep(0.05, 0.35, diepte) * (1.0 - smoothstep(0.8, 2.2, diepte));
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
        float golf = smoothstep(0.78, 0.98, sin(d * 7.0 + uTijd * 1.5 + n * 1.2)) * smoothstep(0.08, 0.3, d) * (1.0 - smoothstep(0.7, 1.8, d));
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

function Water() {
  const { binnen, buiten, materiaal } = useMemo(() => {
    const e = eiland();
    const n = EILAND.punten;
    // Het stuk rond het eiland: zelfde meetpunten als de grond, zodat we de diepte weten
    const binnen = new THREE.PlaneGeometry(EILAND.grootte, EILAND.grootte, n - 1, n - 1);
    binnen.rotateX(-Math.PI / 2);
    const diepte = new Float32Array(n * n);
    for (let i = 0; i < diepte.length; i++) diepte[i] = -e.hoogtes[i];
    binnen.setAttribute("diepte", new THREE.BufferAttribute(diepte, 1));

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
    return { binnen, buiten, materiaal: maakWaterMateriaal() };
  }, []);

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

// ---------- Bergen in de verte (variant "meer") ----------
function BergenRondom() {
  const geometrie = useMemo(() => {
    const rondjes = 360;
    const ringen = 10;
    const posities: number[] = [];
    const kleuren: number[] = [];
    const index: number[] = [];
    const bos = new THREE.Color("#3f5a3a");
    const rots = new THREE.Color("#8d8c86");
    const c = new THREE.Color();
    for (let j = 0; j <= ringen; j++) {
      for (let i = 0; i <= rondjes; i++) {
        const hoek = (i / rondjes) * Math.PI * 2;
        const t = j / ringen; // 0 = voet van de bergen, 1 = achterkant
        const r = 130 + t * 90;
        const top = 18 + 26 * (lagenRuis(Math.cos(hoek) * 3, Math.sin(hoek) * 3, 5) + 0.5);
        const vorm = Math.sin(t * Math.PI) ** 0.7;
        const y = -1 + top * vorm * (0.85 + 0.3 * lagenRuis(i * 0.15, j * 0.6, 3));
        posities.push(Math.cos(hoek) * r, y, Math.sin(hoek) * r);
        c.copy(bos).lerp(rots, zacht(14, 30, y));
        kleuren.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < ringen; j++) {
      for (let i = 0; i < rondjes; i++) {
        const a = j * (rondjes + 1) + i;
        const b = a + rondjes + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(posities, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(kleuren, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geometrie}>
      <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
    </mesh>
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
    const kegel = new THREE.ConeGeometry(r, h, 10, 2).translate(0, y0 + h / 2, 0);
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
    const bol = new THREE.IcosahedronGeometry(r, 2).translate(x, y, z);
    bobbelVorm(bol, new THREE.Vector3(x, y, z), 0.06, i * 7.7);
    delen.push(kleurGeometrie(bol, (yy) => donker.clone().lerp(licht, Math.min(1, Math.max(0, (yy - 0.5) / 0.75)))));
  });
  return mergeGeometries(delen)!;
}

type Boom = { x: number; y: number; z: number; s: number; draai: number; den: boolean; tint: number };

function Bomen() {
  const meshes = useMemo(() => {
    const e = eiland();
    const rnd = willekeurig(42);
    const dennen: Boom[] = [];
    const loof: Boom[] = [];
    for (let poging = 0; poging < 40000 && dennen.length + loof.length < 2400; poging++) {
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
    return [maak(maakDen(), dennen, 0.9), maak(maakLoofboom(), loof, 0.85)];
  }, []);

  return (
    <group>
      {meshes.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </group>
  );
}

// ---------- De top: verkeerstoren (wordt later een vuurtoren voor KWA) ----------
function Verkeerstoren({ gekozen, onKies }: { gekozen: boolean; onKies: () => void }) {
  const y = eiland().hoogte(0, 0);
  const beton = <meshStandardMaterial color="#d3cec4" roughness={0.85} />;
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
      <mesh position-y={0.2} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 1.1, 0.4, 32]} />
        {beton}
      </mesh>
      <mesh position-y={2.0} castShadow>
        <cylinderGeometry args={[0.42, 0.55, 3.4, 32]} />
        {beton}
      </mesh>
      <mesh position-y={3.95} castShadow>
        <cylinderGeometry args={[1.15, 0.85, 0.85, 8]} />
        <meshStandardMaterial color={gekozen ? "#9fd8f5" : "#6fa7c8"} metalness={0.6} roughness={0.12} />
      </mesh>
      <mesh position-y={3.5}>
        <cylinderGeometry args={[0.9, 0.9, 0.08, 8]} />
        <meshStandardMaterial color="#3c4650" />
      </mesh>
      <mesh position-y={4.45} castShadow>
        <cylinderGeometry args={[1.25, 1.25, 0.15, 8]} />
        <meshStandardMaterial color="#3c4650" />
      </mesh>
    </group>
  );
}
