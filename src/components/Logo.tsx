// Het logo van Studie-eilanden: een berg bij zonsondergang met een pad van vakjes naar de vlag op de top.
// Dezelfde tekening staat ook in src/app/icon.svg (het icoontje in het browsertabblad), daar met iets dikkere lijnen zodat hij ook heel klein leesbaar blijft.
// useId geeft elk logo eigen namen voor de kleurverlopen, zodat twee logo's op één pagina elkaar niet storen.

import { useId } from "react";

export function Logo({ grootte = 40, className = "" }: { grootte?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const u = (naam: string) => `url(#${naam}${id})`;
  return (
    <svg width={grootte} height={grootte} viewBox="0 0 120 120" className={className} role="img" aria-label="Logo Studie-eilanden">
      <defs>
        <clipPath id={`r${id}`}>
          <rect width="120" height="120" rx="26" />
        </clipPath>
        <linearGradient id={`lucht${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c2440" />
          <stop offset=".75" stopColor="#1d4e7a" />
          <stop offset="1" stopColor="#f3b27a" />
        </linearGradient>
        <linearGradient id={`berg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6b7f96" />
          <stop offset="1" stopColor="#2b3b52" />
        </linearGradient>
        <linearGradient id={`bergv${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f5a46" />
          <stop offset="1" stopColor="#1f3a2a" />
        </linearGradient>
        <linearGradient id={`zee${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1590a8" />
          <stop offset="1" stopColor="#062a3f" />
        </linearGradient>
        <radialGradient id={`zon${id}`} cx=".72" cy=".62" r=".35">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity=".9" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={u("r")}>
        {/* lucht en zonnegloed */}
        <rect width="120" height="120" fill={u("lucht")} />
        <rect width="120" height="120" fill={u("zon")} />
        {/* berg met schaduwkant en sneeuw op de top */}
        <path d="M-4 90 L30 58 L44 68 L70 30 L90 52 L100 46 L126 90 Z" fill={u("berg")} />
        <path d="M70 30 L90 52 L100 46 L126 90 L82 90 L76 60 Z" fill="#1c2a3d" opacity=".55" />
        <path d="M62 41 L70 30 L79 42 L74 39 L70 45 L66 40 Z" fill="#f1f5f9" />
        {/* groene heuvels aan de voet */}
        <path d="M-4 90 L24 74 L40 80 L58 70 L80 82 L126 90 Z" fill={u("bergv")} />
        {/* het pad van vakjes naar de vlag */}
        <path
          d="M36 89 C46 86 40 80 50 76 C60 72 54 66 62 60 C68 55 64 48 70 40"
          fill="none"
          stroke="#fde68a"
          strokeWidth="2.6"
          strokeDasharray="3.2 2.4"
          strokeLinecap="round"
        />
        <line x1="70" y1="31" x2="70" y2="20" stroke="#f8fafc" strokeWidth="1.4" />
        <path d="M70 20 L80 23.5 L70 27 Z" fill="#ef4444" />
        {/* zee met golfjes */}
        <rect y="89" width="120" height="31" fill={u("zee")} />
        <path d="M0 97 q8 -2.5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#a5f3fc" strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M8 106 q8 -2.5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#a5f3fc" strokeOpacity=".3" strokeWidth="1.2" />
        <rect y="89" width="120" height="1.2" fill="#fde7c4" opacity=".5" />
      </g>
      <rect x=".5" y=".5" width="119" height="119" rx="25.5" fill="none" stroke="#ffffff" strokeOpacity=".12" />
    </svg>
  );
}
