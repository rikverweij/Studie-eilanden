// Tekent één eiland als SVG (een tekening gemaakt van vormen en lijnen).
// Het midden van het eiland ligt op punt (0, 0); de kaart schuift het naar de goede plek.

import type { Eiland, Thema } from "@/data/eilanden";

// De vorm van het eiland: een ronde "klodder"
const VORM =
  "M -80 5 C -78 -30, -40 -48, 0 -46 C 45 -48, 82 -28, 80 4 C 78 34, 40 48, 0 46 C -42 48, -82 36, -80 5 Z";

export function EilandTekening({ eiland }: { eiland: Eiland }) {
  return (
    <g>
      {/* Ondiep water rondom het eiland */}
      <path d={VORM} transform="scale(1.3)" fill="#c8f0f5" opacity={0.7} />
      {/* Zandrand */}
      <path d={VORM} transform="scale(1.08)" fill="#f2dca2" />
      {/* Gras */}
      <path d={VORM} transform="translate(0 -4) scale(0.96)" fill={eiland.grond} />
      {/* Tekening die bij het vak past */}
      <Versiering thema={eiland.thema} />
    </g>
  );
}

function Versiering({ thema }: { thema: Thema }) {
  switch (thema) {
    case "markt":
      return <Markt />;
    case "vuurtoren":
      return <Vuurtoren />;
    case "haven":
      return <Haven />;
    case "vakwerk":
      return <Vakwerk />;
    case "handelspost":
      return <Handelspost />;
    case "fabriek":
      return <Fabriek />;
  }
}

// ---------- De tekeningen per thema ----------

function Palm({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M 0 0 Q 2 -12 -1 -22" stroke="#8b5e34" strokeWidth={3} fill="none" />
      <path d="M -1 -22 q -10 -4 -16 3 M -1 -22 q 10 -5 16 2 M -1 -22 q -4 -9 -12 -10 M -1 -22 q 5 -9 13 -9" stroke="#3f8f46" strokeWidth={3.5} fill="none" strokeLinecap="round" />
    </g>
  );
}

// Economie: marktkraampjes en heuvels in de vorm van een staafdiagram
function Markt() {
  return (
    <g>
      {/* Staafdiagram-heuvels */}
      <rect x={20} y={-22} width={10} height={18} rx={2} fill="#6aa84f" />
      <rect x={33} y={-32} width={10} height={28} rx={2} fill="#5b9a43" />
      <rect x={46} y={-42} width={10} height={38} rx={2} fill="#4e8a38" />
      {/* Kraampje 1 */}
      <rect x={-48} y={-14} width={26} height={16} fill="#f7f1e3" />
      <path d="M -52 -14 L -18 -14 L -22 -24 L -48 -24 Z" fill="#e8574b" />
      <path d="M -44 -24 L -42 -14 M -35 -24 L -35 -14 M -26 -24 L -28 -14" stroke="#fff" strokeWidth={3} />
      {/* Kraampje 2 */}
      <rect x={-14} y={2} width={24} height={14} fill="#f7f1e3" />
      <path d="M -18 2 L 14 2 L 10 -7 L -14 -7 Z" fill="#f2b632" />
      <path d="M -6 -7 L -6 2 M 2 -7 L 2 2" stroke="#fff" strokeWidth={3} />
      {/* Muntje */}
      <circle cx={-50} cy={20} r={6} fill="#f5c542" stroke="#c99a1a" strokeWidth={1.5} />
    </g>
  );
}

// Kwaliteit en veiligheid: vuurtoren en een waarschuwingsbord
function Vuurtoren() {
  return (
    <g>
      <path d="M -8 18 L 8 18 L 5 -30 L -5 -30 Z" fill="#fff" />
      <path d="M -7.2 8 L 7.2 8 L 6.6 -2 L -6.6 -2 Z M -6 -12 L 6 -12 L 5.6 -21 L -5.6 -21 Z" fill="#e04b3f" />
      <rect x={-7} y={-38} width={14} height={8} fill="#ffd54f" />
      <path d="M -9 -38 L 9 -38 L 0 -47 Z" fill="#c0392b" />
      {/* Lichtstraal */}
      <path d="M 7 -35 L 40 -45 L 40 -28 Z" fill="#fff6b0" opacity={0.7} />
      {/* Waarschuwingsbord */}
      <g transform="translate(-42 4)">
        <rect x={-1.5} y={0} width={3} height={14} fill="#6d4c41" />
        <path d="M 0 -14 L 11 4 L -11 4 Z" fill="#ffcc00" stroke="#333" strokeWidth={1.5} />
        <rect x={-1} y={-8} width={2} height={6} fill="#333" />
        <circle cx={0} cy={0.5} r={1.2} fill="#333" />
      </g>
      {/* Vinkje in een rondje (keurmerk) */}
      <circle cx={40} cy={10} r={9} fill="#2e7d32" />
      <path d="M 35 10 L 39 14 L 45 6" stroke="#fff" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </g>
  );
}

// Internationaal: containers, een kraan en vlaggetjes
function Haven() {
  return (
    <g>
      <rect x={-50} y={0} width={22} height={11} fill="#d9534f" />
      <rect x={-27} y={0} width={22} height={11} fill="#2f6fb3" />
      <rect x={-40} y={-11} width={22} height={11} fill="#f0ad4e" />
      <rect x={-17} y={-11} width={22} height={11} fill="#4caf50" />
      {/* Kraan */}
      <path d="M 25 18 L 25 -36 M 25 -36 L 58 -36 M 25 -36 L 14 -36 M 50 -36 L 50 -18" stroke="#f5a623" strokeWidth={3.5} fill="none" />
      <rect x={45} y={-18} width={10} height={6} fill="#2f6fb3" />
      {/* Vlaggetjes */}
      <path d="M -60 -12 L -60 -34" stroke="#555" strokeWidth={1.5} />
      <rect x={-60} y={-34} width={12} height={8} fill="#1565c0" />
      <path d="M 66 2 L 66 -18" stroke="#555" strokeWidth={1.5} />
      <rect x={66} y={-18} width={12} height={8} fill="#c62828" />
    </g>
  );
}

// Duits: vakwerkhuisjes en een kasteeltorentje
function Huis({ x, y, dak }: { x: number; y: number; dak: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-10} y={-14} width={20} height={18} fill="#fdf6e3" stroke="#5d4037" strokeWidth={1.5} />
      <path d="M -10 -14 L 10 4 M 10 -14 L -10 4 M -10 -5 L 10 -5" stroke="#5d4037" strokeWidth={1.5} />
      <path d="M -13 -14 L 0 -27 L 13 -14 Z" fill={dak} />
    </g>
  );
}

function Vakwerk() {
  return (
    <g>
      <Huis x={-38} y={4} dak="#b23a2e" />
      <Huis x={-12} y={14} dak="#8e3a2a" />
      {/* Kasteeltoren */}
      <rect x={22} y={-34} width={18} height={44} fill="#b0a99f" />
      <path d="M 22 -34 h 4 v -6 h 4 v 6 h 2 v -6 h 4 v 6 h 4 v -6 h -18 z" fill="#b0a99f" />
      <path d="M 28 10 v -10 a 3 3 0 0 1 6 0 v 10 z" fill="#5d4037" />
      <path d="M 31 -40 L 31 -52" stroke="#555" strokeWidth={1.5} />
      <path d="M 31 -52 L 41 -49 L 31 -46 Z" fill="#f2b632" />
    </g>
  );
}

// Verkoop: een handelspost met kratten en een praatwolkje
function Handelspost() {
  return (
    <g>
      <rect x={-34} y={-16} width={36} height={24} fill="#a1724e" />
      <path d="M -40 -16 L -16 -34 L 8 -16 Z" fill="#7b4f32" />
      <rect x={-20} y={-6} width={10} height={14} fill="#5a3a24" />
      {/* Kratten */}
      <rect x={14} y={-2} width={13} height={12} fill="#c8935f" stroke="#8a5a33" strokeWidth={1.5} />
      <rect x={28} y={-2} width={13} height={12} fill="#c8935f" stroke="#8a5a33" strokeWidth={1.5} />
      <rect x={21} y={-14} width={13} height={12} fill="#d9a56f" stroke="#8a5a33" strokeWidth={1.5} />
      {/* Praatwolkje */}
      <g transform="translate(40 -32)">
        <rect x={-14} y={-9} width={28} height={16} rx={7} fill="#fff" />
        <path d="M -6 7 L -10 13 L 0 7 Z" fill="#fff" />
        <circle cx={-6} cy={-1} r={2} fill="#666" />
        <circle cx={0} cy={-1} r={2} fill="#666" />
        <circle cx={6} cy={-1} r={2} fill="#666" />
      </g>
    </g>
  );
}

// Operations: een fabriekje met schoorsteen en een tandwiel
function Fabriek() {
  return (
    <g>
      <path d="M -46 12 L -46 -10 L -32 -20 L -32 -10 L -18 -20 L -18 -10 L -4 -20 L -4 12 Z" fill="#90a4ae" />
      <rect x={-12} y={-40} width={7} height={22} fill="#78909c" />
      <circle cx={-6} cy={-46} r={5} fill="#eceff1" />
      <circle cx={2} cy={-52} r={6} fill="#eceff1" />
      <rect x={-40} y={-4} width={6} height={6} fill="#ffe082" />
      <rect x={-28} y={-4} width={6} height={6} fill="#ffe082" />
      {/* Tandwiel */}
      <g transform="translate(30 -6)">
        <circle r={13} fill="#607d8b" />
        {[0, 45, 90, 135].map((hoek) => (
          <rect key={hoek} x={-3.5} y={-18} width={7} height={36} fill="#607d8b" transform={`rotate(${hoek})`} />
        ))}
        <circle r={5} fill="#cfd8dc" />
      </g>
      <Palm x={58} y={24} />
    </g>
  );
}
