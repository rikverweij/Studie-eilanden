import { VakKiezer } from "@/components/berg/VakKiezer";
import { vakken } from "@/data/vakken";
import type { Boek } from "@/data/vakken/types";
import kwaSamenvatting from "@/data/vakken/kwa-samenvatting.json";

// Boeksamenvattingen per vak (voor het open-boekpaneel); OPS heeft er nog geen
const boeken: Record<string, Boek> = { kwa: kwaSamenvatting as Boek };

export default function Home() {
  return (
    <main className="flex h-dvh flex-col bg-slate-900">
      {/* Bovenin kies je het vak (KWA, OPS, ...); daaronder de berg van dat vak */}
      <VakKiezer vakken={vakken} boeken={boeken} />
    </main>
  );
}
