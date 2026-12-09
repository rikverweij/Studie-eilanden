"use client";
// De 3D-berg zelf. "use client" betekent: dit stuk draait in de browser van de gebruiker
// (3D tekenen kan alleen daar, niet op de server).

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Sky } from "@react-three/drei";
import * as THREE from "three";
import { BERG, hoogte, vakjesPad, willekeurig, type Vakje } from "./terrein";

// Eén kleur per hoofdstuk (laag)
export const LAAGKLEUREN = ["#c9a227", "#d9822b", "#c4553f", "#9b4f8f", "#5a6fbf", "#2f8f9d", "#4f9a5b"];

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
    <Canvas shadows dpr={[1, 2]} camera={{ position: [26, 19, 26], fov: 38 }}>
      <BergScene {...props} />
    </Canvas>
  );
}

function BergScene({ vragenPerLaag, gehaald, beklommen, pionIndex, gekozenLaag, onKiesVakje, onKiesTop }: Props) {
  const aantalLagen = vragenPerLaag.length;
  const vakjes = useMemo(() => vakjesPad(vragenPerLaag), [vragenPerLaag]);
  const zon: [number, number, number] = [18, 26, 10];

  return (
    <>
      {/* Lucht, mist en licht */}
      <Sky sunPosition={zon} turbidity={6} rayleigh={1.2} />
      <fog attach="fog" args={["#cfe3ec", 55, 120]} />
      <hemisphereLight args={["#e3f1ff", "#4b5a3c", 0.7]} />
      <directionalLight
        position={zon}
        intensity={1.7}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0004}
      />

      <Terrein aantalLagen={aantalLagen} />
      <Water />
      <Bomen aantalLagen={aantalLagen} vakjes={vakjes} />
      <Pad vakjes={vakjes} gehaald={gehaald} beklommen={beklommen} pionIndex={pionIndex} gekozenLaag={gekozenLaag} onKiesVakje={onKiesVakje} />
      <Verkeerstoren aantalLagen={aantalLagen} gekozen={gekozenLaag === "top"} onKies={onKiesTop} />
      <Containers />

      <CameraAfstand />

      {/* Met de muis of vinger draaien en zoomen */}
      <OrbitControls
        target={[0, 4, 0]}
        enablePan={false}
        minDistance={14}
        maxDistance={62}
        maxPolarAngle={1.32}
        autoRotate={gekozenLaag === null}
        autoRotateSpeed={0.35}
      />
    </>
  );
}

// Op een smal scherm (telefoon) zetten we de camera verder weg, zodat de hele berg past
function CameraAfstand() {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  useEffect(() => {
    const verhouding = width / height;
    const afstand = verhouding < 0.8 ? 58 : verhouding < 1.2 ? 46 : 39;
    camera.position.setLength(afstand);
  }, [camera, width, height]);
  return null;
}

// ---------- De grond van de berg ----------
function Terrein({ aantalLagen }: { aantalLagen: number }) {
  const geometrie = useMemo(() => {
    const g = new THREE.PlaneGeometry(46, 46, 230, 230);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, hoogte(pos.getX(i), pos.getZ(i), aantalLagen));
    }
    g.computeVertexNormals();

    // Kleur per punt: zand, gras of rots (rots waar het steil is)
    const normaal = g.attributes.normal;
    const kleuren: number[] = [];
    const rnd = willekeurig(7);
    const zand = new THREE.Color("#d8c79a");
    const natZand = new THREE.Color("#b9a878");
    const rots1 = new THREE.Color("#7d7466");
    const rots2 = new THREE.Color("#9a907e");
    const gras1 = new THREE.Color("#4c7533");
    const gras2 = new THREE.Color("#6d9147");
    const droog = new THREE.Color("#8a9a5b");
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const steil = normaal.getY(i) < 0.82;
      if (y < 0.15) c.copy(natZand);
      else if (y < 0.75) c.copy(zand).lerp(natZand, rnd() * 0.3);
      else if (steil) c.copy(rots1).lerp(rots2, rnd());
      else c.copy(gras1).lerp(gras2, rnd() * 0.7).lerp(droog, Math.min(0.6, y / 18));
      kleuren.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(kleuren, 3));
    return g;
  }, [aantalLagen]);

  return (
    <mesh geometry={geometrie} receiveShadow castShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  );
}

// ---------- De zee ----------
function Water() {
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.opacity = 0.86 + Math.sin(clock.elapsedTime * 0.8) * 0.03;
  });
  return (
    <group>
      {/* zeebodem, zodat het water diepte krijgt */}
      <mesh rotation-x={-Math.PI / 2} position-y={-1.6}>
        <circleGeometry args={[120, 64]} />
        <meshStandardMaterial color="#185d7a" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <circleGeometry args={[120, 64]} />
        <meshStandardMaterial ref={ref} color="#2386ad" transparent opacity={0.86} roughness={0.12} metalness={0.15} />
      </mesh>
      {/* lichter, ondiep water rond het strand */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <ringGeometry args={[BERG.straal + 0.2, BERG.straal + 4, 96]} />
        <meshBasicMaterial color="#6fd0d4" transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

// ---------- Het pad met vakjes ----------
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
            <mesh
              position-y={0.05}
              castShadow
              receiveShadow
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                onKiesVakje(i);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHover(i);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                setHover(null);
                document.body.style.cursor = "auto";
              }}
            >
              <boxGeometry args={[0.95, 0.14, 0.95]} />
              <meshStandardMaterial color={kleur} roughness={0.6} />
            </mesh>
            {/* stenen bovenkant (gekleurd als je hem gehaald hebt) */}
            <mesh position-y={0.13} receiveShadow>
              <boxGeometry args={[0.75, 0.04, 0.75]} />
              <meshStandardMaterial color={gehaald ? kleur : "#ede7da"} roughness={0.8} />
            </mesh>
            {/* label "H1", "H2", ... bij het eerste vakje van elke laag */}
            {v.nummer === 0 && (
              <Label tekst={`H${v.laag + 1}${beklommen[v.laag] ? " ✓" : ""}`} kleur={kleur} hoogte={1.0} />
            )}
          </group>
        );
      })}
      {huidig && <Pion x={huidig.x} y={huidig.y + 0.2} z={huidig.z} />}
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

// ---------- Bomen (veel tegelijk, daarom "instanced": snel voor de computer) ----------
function Bomen({ aantalLagen, vakjes }: { aantalLagen: number; vakjes: Vakje[] }) {
  const stammen = useRef<THREE.InstancedMesh>(null);
  const kruinen = useRef<THREE.InstancedMesh>(null);

  const plekken = useMemo(() => {
    const rnd = willekeurig(42);
    const lijst: { x: number; y: number; z: number; s: number }[] = [];
    for (let poging = 0; poging < 4000 && lijst.length < 260; poging++) {
      const hoek = rnd() * Math.PI * 2;
      const r = 1.8 + rnd() * (BERG.straal - 1.6);
      const x = Math.cos(hoek) * r;
      const z = Math.sin(hoek) * r;
      const y = hoogte(x, z, aantalLagen);
      // niet op steile rotsen, niet op het strand en niet op het pad
      const eps = 0.25;
      const helling = Math.abs(hoogte(x + eps, z, aantalLagen) - y) + Math.abs(hoogte(x, z + eps, aantalLagen) - y);
      if (y < 0.9 || helling > 0.12) continue;
      if (vakjes.some((v) => (v.x - x) ** 2 + (v.z - z) ** 2 < 1.3)) continue;
      if (x * x + z * z < 2.6 ** 2) continue; // top vrijhouden voor de toren
      lijst.push({ x, y, z, s: 0.6 + rnd() * 0.6 });
    }
    return lijst;
  }, [aantalLagen, vakjes]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    plekken.forEach((p, i) => {
      m.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y + 0.2 * p.s, p.z);
      stammen.current?.setMatrixAt(i, m);
      m.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y + 0.85 * p.s, p.z);
      kruinen.current?.setMatrixAt(i, m);
    });
    if (stammen.current) stammen.current.instanceMatrix.needsUpdate = true;
    if (kruinen.current) kruinen.current.instanceMatrix.needsUpdate = true;
  }, [plekken]);

  return (
    <group>
      <instancedMesh ref={stammen} args={[undefined, undefined, plekken.length]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 0.45, 6]} />
        <meshStandardMaterial color="#5a4330" />
      </instancedMesh>
      <instancedMesh ref={kruinen} args={[undefined, undefined, plekken.length]} castShadow receiveShadow>
        <coneGeometry args={[0.42, 1.15, 8]} />
        <meshStandardMaterial color="#2e5424" roughness={0.9} />
      </instancedMesh>
    </group>
  );
}

// ---------- De top: verkeerstoren van een containerterminal ----------
function Verkeerstoren({ aantalLagen, gekozen, onKies }: { aantalLagen: number; gekozen: boolean; onKies: () => void }) {
  const y = hoogte(0, 0, aantalLagen);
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
      {/* voet */}
      <mesh position-y={0.2} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 1.1, 0.4, 32]} />
        {beton}
      </mesh>
      {/* schacht */}
      <mesh position-y={2.0} castShadow>
        <cylinderGeometry args={[0.42, 0.55, 3.4, 32]} />
        {beton}
      </mesh>
      {/* glazen cabine */}
      <mesh position-y={3.95} castShadow>
        <cylinderGeometry args={[1.15, 0.85, 0.85, 8]} />
        <meshStandardMaterial color={gekozen ? "#9fd8f5" : "#6fa7c8"} metalness={0.6} roughness={0.12} />
      </mesh>
      <mesh position-y={3.5}>
        <cylinderGeometry args={[0.9, 0.9, 0.08, 8]} />
        <meshStandardMaterial color="#3c4650" />
      </mesh>
      {/* dak */}
      <mesh position-y={4.45} castShadow>
        <cylinderGeometry args={[1.25, 1.25, 0.15, 8]} />
        <meshStandardMaterial color="#3c4650" />
      </mesh>
      {/* antennes */}
      <mesh position={[0.3, 5.1, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2, 8]} />
        <meshStandardMaterial color="#888" />
      </mesh>
      <mesh position={[-0.4, 4.8, 0.2]}>
        <cylinderGeometry args={[0.03, 0.03, 0.6, 8]} />
        <meshStandardMaterial color="#888" />
      </mesh>
      <mesh position={[0.3, 5.72, 0]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial color="#ff3b30" emissive="#ff3b30" emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

// ---------- Containers en een steiger op het strand ----------
function Containers() {
  const hoek = 4.2; // aan de andere kant dan waar het pad begint
  const r = BERG.straal + 0.6;
  const kleuren = ["#b5452f", "#2f5f9e", "#c98a2b", "#3f7d4a", "#8a8f96"];
  const blokken: { x: number; y: number; z: number; kleur: string }[] = [];
  let k = 0;
  for (let rij = 0; rij < 3; rij++) {
    for (let laag = 0; laag < 2 - (rij === 2 ? 1 : 0); laag++) {
      blokken.push({ x: rij * 0.75, y: 0.45 + laag * 0.62, z: 0, kleur: kleuren[k++ % kleuren.length] });
    }
  }
  return (
    <group position={[Math.cos(hoek) * r, 0, Math.sin(hoek) * r]} rotation-y={-hoek + Math.PI / 2}>
      {blokken.map((b, i) => (
        <mesh key={i} position={[b.x - 0.75, b.y, b.z]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.6, 2.2]} />
          <meshStandardMaterial color={b.kleur} roughness={0.7} />
        </mesh>
      ))}
      {/* steiger */}
      <mesh position={[0, 0.25, 3.2]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.1, 4.5]} />
        <meshStandardMaterial color="#7a5b3d" />
      </mesh>
    </group>
  );
}
