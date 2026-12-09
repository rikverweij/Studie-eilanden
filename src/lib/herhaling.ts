// Herhaling ("spaced repetition"): een vraag die je goed had, komt na een tijdje terug.
// Weet je hem dan nog, dan duurt het steeds langer voordat hij weer terugkomt.
// Zo meet de berg wat je echt onthoudt, niet alleen wat je net hebt gelezen.

// Na hoeveel dagen een vraag terugkomt: na de 1e goede dag 1 dag, na de 2e 3 dagen, enz.
export const WACHTDAGEN = [1, 3, 7, 14, 30];

// Een hoofdstuk is "beklommen" als je elke vraag op zoveel verschillende dagen goed had
export const BEKLOMMEN_NA_DAGEN = 2;

// Vandaag als tekst, bijv. "2026-12-09" (in jouw eigen tijdzone)
export function vandaag(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Hoeveel dagen zitten er tussen twee datums?
function dagenTussen(van: string, tot: string): number {
  const ms = Date.parse(`${tot}T12:00:00Z`) - Date.parse(`${van}T12:00:00Z`);
  return Math.round(ms / 86_400_000);
}

// Moet deze vraag vandaag herhaald worden?
// "dagen" = de datums waarop je hem goed had (elke datum maar één keer).
export function moetHerhalen(dagen: string[] | undefined, nu: string): boolean {
  // Vraag gehaald vóórdat we datums bijhielden: gewoon één keer herhalen
  if (!dagen || dagen.length === 0) return true;
  const laatste = dagen[dagen.length - 1];
  const wacht = WACHTDAGEN[Math.min(dagen.length - 1, WACHTDAGEN.length - 1)];
  return dagenTussen(laatste, nu) >= wacht;
}

export function isBeklommen(dagen: string[] | undefined): boolean {
  return (dagen?.length ?? 0) >= BEKLOMMEN_NA_DAGEN;
}
