"use client";
// Wie speelt er? Naam + klas + wachtwoord, zonder e-mail.
// Achter de schermen: Supabase geeft deze browser een anonieme sessie, en de database koppelt
// die sessie aan jouw speler als je je aanmeldt of inlogt (zie supabase/klassement.sql).

import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

export type SpelerStatus =
  | { status: "geen-db" } // geen database ingesteld: spelen zonder klassement
  | { status: "laden" }
  | { status: "uit" }
  | { status: "in"; naam: string; klas: string };

const SEINTJE = "studie-eilanden-speler";
let stand: SpelerStatus = supabase ? { status: "laden" } : { status: "geen-db" };
let gestart = false;

function zet(nieuw: SpelerStatus) {
  stand = nieuw;
  window.dispatchEvent(new Event(SEINTJE));
}

// Bij het openen van de site: is deze browser al ingelogd?
async function start() {
  if (gestart || !supabase) return;
  gestart = true;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return zet({ status: "uit" });
  await haalMijzelf();
}

async function haalMijzelf() {
  const { data, error } = await supabase!.rpc("mijn_speler");
  const ik = !error && Array.isArray(data) ? data[0] : null;
  zet(ik ? { status: "in", naam: ik.naam, klas: ik.klas } : { status: "uit" });
}

// Zorg dat deze browser een (anonieme) sessie heeft
async function zorgVoorSessie(): Promise<string | null> {
  const { data } = await supabase!.auth.getSession();
  if (data.session) return null;
  const { error } = await supabase!.auth.signInAnonymously();
  return error ? "Kon geen verbinding maken met de database. Probeer het zo nog eens." : null;
}

const MELDINGEN: Record<string, string> = {
  naam_ongeldig: "Je naam moet 3–20 tekens zijn: letters, cijfers, spatie, - of _.",
  naam_ongepast: "Kies een nette naam.",
  naam_bezet: "Deze naam is al bezet. Ben jij dat? Kies dan 'Inloggen'.",
  klas_ongeldig: "Vul je klas in, bijv. BK3A (2–12 letters/cijfers).",
  wachtwoord_kort: "Je wachtwoord moet minstens 6 tekens zijn.",
  fout: "Naam of wachtwoord klopt niet.",
  geblokkeerd: "Te vaak een fout wachtwoord. Wacht 5 minuten en probeer het opnieuw.",
  geen_sessie: "Kon geen verbinding maken met de database. Probeer het zo nog eens.",
};

// Geeft null terug als het gelukt is, anders een foutmelding voor de speler
export async function aanmelden(naam: string, klas: string, wachtwoord: string): Promise<string | null> {
  if (!supabase) return "Het klassement is nog niet ingesteld.";
  const fout = await zorgVoorSessie();
  if (fout) return fout;
  const { data, error } = await supabase.rpc("maak_speler", { p_naam: naam, p_klas: klas, p_wachtwoord: wachtwoord });
  if (error) return "Er ging iets mis. Probeer het zo nog eens.";
  if (data !== "ok") return MELDINGEN[data] ?? "Er ging iets mis.";
  await haalMijzelf();
  return null;
}

export async function inloggen(naam: string, wachtwoord: string): Promise<string | null> {
  if (!supabase) return "Het klassement is nog niet ingesteld.";
  const fout = await zorgVoorSessie();
  if (fout) return fout;
  const { data, error } = await supabase.rpc("log_in", { p_naam: naam, p_wachtwoord: wachtwoord });
  if (error) return "Er ging iets mis. Probeer het zo nog eens.";
  if (data !== "ok") return MELDINGEN[data] ?? "Er ging iets mis.";
  await haalMijzelf();
  return null;
}

export async function uitloggen() {
  if (!supabase) return;
  await supabase.rpc("log_uit");
  await supabase.auth.signOut();
  // De voortgang van deze speler uit deze browser halen (die staat veilig op de server)
  for (const sleutel of Object.keys(localStorage)) {
    if (sleutel.includes(":speler:") || sleutel.includes(":wacht:")) localStorage.removeItem(sleutel);
  }
  zet({ status: "uit" });
}

function abonneer(bijWijziging: () => void) {
  start();
  window.addEventListener(SEINTJE, bijWijziging);
  return () => window.removeEventListener(SEINTJE, bijWijziging);
}

const opServer: SpelerStatus = { status: "laden" };

export function useSpeler(): SpelerStatus {
  return useSyncExternalStore(abonneer, () => stand, () => opServer);
}
