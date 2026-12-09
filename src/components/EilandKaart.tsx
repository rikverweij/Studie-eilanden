// De zeekaart met alle eilanden en de vaarroute ertussen.
// "breed" = indeling voor computer, "smal" = indeling voor telefoon.

import { eilanden } from "@/data/eilanden";
import { EilandTekening } from "./EilandTekening";

type Indeling = "breed" | "smal";

const AFMETING = {
  breed: { breedte: 1000, hoogte: 600 },
  smal: { breedte: 400, hoogte: 1140 },
};

export function EilandKaart({ indeling }: { indeling: Indeling }) {
  const { breedte, hoogte } = AFMETING[indeling];
  const punten = eilanden.map((e) => e[indeling]);

  // Maak een kronkelende vaarroute van eiland naar eiland
  let route = `M ${punten[0].x} ${punten[0].y}`;
  for (let i = 1; i < punten.length; i++) {
    const a = punten[i - 1];
    const b = punten[i];
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    route += ` Q ${midX + (b.y - a.y) * 0.25} ${midY - (b.x - a.x) * 0.25} ${b.x} ${b.y}`;
  }

  return (
    <svg
      viewBox={`0 0 ${breedte} ${hoogte}`}
      className="w-full h-auto rounded-3xl shadow-lg"
      role="img"
      aria-label="Zeekaart met eilanden. Elk eiland is een vak."
    >
      <defs>
        <linearGradient id={`zee-${indeling}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9ee3f0" />
          <stop offset="100%" stopColor="#4fb3d9" />
        </linearGradient>
      </defs>

      {/* De zee */}
      <rect width={breedte} height={hoogte} fill={`url(#zee-${indeling})`} />

      {/* Golfjes */}
      {golven(breedte, hoogte).map((g, i) => (
        <path
          key={i}
          d={`M ${g.x} ${g.y} q 6 -6 12 0 q 6 6 12 0`}
          stroke="#ffffff"
          strokeWidth={2}
          fill="none"
          opacity={0.45}
          strokeLinecap="round"
        />
      ))}

      {/* Vaarroute */}
      <path
        d={route}
        stroke="#ffffff"
        strokeWidth={4}
        strokeDasharray="2 12"
        strokeLinecap="round"
        fill="none"
        opacity={0.9}
      />

      {/* De eilanden */}
      {eilanden.map((eiland) => {
        const { x, y } = eiland[indeling];
        return (
          <g key={eiland.id} transform={`translate(${x} ${y})`}>
            <g className="eiland" role="img" aria-label={`${eiland.naam}: ${eiland.vak}`}>
              <EilandTekening eiland={eiland} />
              {/* Naambordje */}
              <g transform="translate(0 74)">
                <rect x={-95} y={-16} width={190} height={44} rx={12} fill="#ffffff" opacity={0.95} />
                <text textAnchor="middle" y={2} fontSize={15} fontWeight={700} fill="#1f3b57">
                  {eiland.naam}
                </text>
                <text textAnchor="middle" y={20} fontSize={12} fill="#4a6a85">
                  {eiland.vak} · ☆☆☆
                </text>
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// Vaste "willekeurige" plekken voor de golfjes (elke keer hetzelfde)
function golven(breedte: number, hoogte: number) {
  const lijst = [];
  for (let i = 0; i < 28; i++) {
    lijst.push({
      x: ((i * 397) % (breedte - 40)) + 10,
      y: ((i * 263) % (hoogte - 30)) + 15,
    });
  }
  return lijst;
}
