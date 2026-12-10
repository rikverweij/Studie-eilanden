# Studie-eilanden — projectinstructies

@AGENTS.md

## Wat is dit project
Een gratis oefensite waarop studenten (eerst mijn opleiding, later misschien anderen) tegen elkaar strijden door oefenvragen over de lesstof te beantwoorden. Doel: langer geconcentreerd leren voor tentamens.

## Over mij (Rik)
- HBO-student, 3e jaar. Ik heb **geen programmeerervaring**.
- Ik leer graag kort en direct, met tabellen en beknopte uitleg.

## Hoe je met mij werkt
- Praat **Nederlands**.
- Zeg **vóór elke stap** wat je gaat doen en **leg uit waarom**, in gewone taal, zodat ik leer hoe programmeren werkt. Leg nieuwe begrippen kort uit.
- Werk in **kleine stappen** waarvan ik het resultaat kan zien.
- Zeg vóór elke nieuwe stap **welk model en welke effort** ik moet kiezen:
  - Opus 5.5 · medium: opzet, database-ontwerp, lastige fouten, oefenvragen maken/controleren.
  - Sonnet 5.5 · medium: gewoon bouwwerk (pagina's, opmaak, kleine aanpassingen).
  - High effort alleen als iets na een paar pogingen niet lukt, of om vragen op juistheid te controleren.
  - **Wissel niet midden in een lang gesprek** (dan moet het nieuwe model alles opnieuw lezen). Adviseer in plaats daarvan een **nieuw gesprek** met het juiste model, plus een korte startzin.
- Vraag het me als een keuze echt aan mij is; kies anders zelf een verstandige standaard en zeg welke.

## Leerproces (ik wil zelf ook leren programmeren)
- Geef me af en toe een **"🧑‍💻 Jouw beurt"-opdracht**: een klein, haalbaar stukje dat ik zelf doe (eerst heel simpel, zoals een tekst of kleur aanpassen; later moeilijker).
- Zeg precies **welk bestand**, **waar ongeveer** en **wat** ik moet doen, en hoe ik het resultaat zie. Geef niet meteen het hele antwoord; geef een hint als ik vastloop.
- **Controleer daarna mijn werk**, zeg wat goed ging en leg fouten vriendelijk uit.
- Grote of lastige stukken bouw jij, maar **leg kort uit hoe het werkt** zodat ik het kan volgen.
- **Geef niet op als iets niet meteen lukt**, en maak opdrachten niet makkelijker of neem ze niet over alleen omdat ik vastloop. Help me er stap voor stap doorheen (kleinere stapjes, hints, een schermafbeelding vragen, meekijken) tot ik het zelf werkend krijg. Neem het alleen over als ik daar zelf om vraag.
- Houd onderaan dit bestand bij wat ik al geleerd heb (sectie "Wat Rik al kan"), zodat de opdrachten steeds een stapje moeilijker worden.

## Wat Rik al kan
- Een bestand openen, tekst aanpassen in `page.tsx`, opslaan (Ctrl+S) en het resultaat zien via hot reload (9-12-2026).
- Meerdere regels selecteren met Shift + pijltjes, vervangen door eigen tekst, en snappen dat een tag (`<p>`, `<h1>`) een begin en een eind heeft (9-12-2026).
- Een schermafbeelding maken (Win+Shift+S) en in de chat plakken om hulp te vragen.
- Knippen en plakken (Ctrl+X / Ctrl+V) en een blok `{ }` op de goede plek in een JSON-lijst zetten, met komma's ertussen (9-12-2026).
- Zelf een Supabase-project aanmaken, een SQL-script draaien in de SQL Editor, en sleutels (Environment Variables) in Vercel zetten + Redeploy (10-12-2026). Weet: publishable key = openbaar, secret/service_role = nooit delen.
- Zelf PowerShell openen, met `cd` naar de projectmap gaan en een commando draaien (`node scripts/vakjes-sql.mjs | Set-Clipboard`); snapt het verschil tussen terminal (computer) en SQL Editor (database), en dat `>>` betekent dat PowerShell op meer invoer wacht (10-12-2026).
- Met Ctrl+F een plek in de code zoeken en een kleur als RGB-getallen (0–1) in een shader aanpassen: het wandelpad lichter gemaakt in `Berg3D.tsx` (9-12-2026).

## Wat de site moet doen
- **Niet live**: iedereen speelt wanneer hij wil; wedstrijd via scoreborden (per toets, per klas).
- **Officiële toetsen** maak ik samen met Claude, zodat de stof klopt en op niveau is. Andere gebruikers kunnen **geen openbare toetsen** toevoegen.
- Gebruikers kunnen wel een **privétoets** voor zichzelf maken (alleen zij zien die).
- **Meerdere oefenvormen** met dezelfde vragen: snelle quiz, flitskaarten (ook in tabelvorm), koppelen, en een tentamenmodus met casus en tijd.
- **Gratis** te maken en te hosten, en **makkelijk** te spelen: weinig klikken, meteen oefenen. **Laptop eerst** (daar leren studenten); telefoon komt later.
- Zo weinig mogelijk persoonsgegevens (gebruikersnaam is genoeg).

## Thema
- **Berg beklimmen** (gekozen 9-12-2026): elk vak is een **berg-eiland** in **echte 3D** (draaibaar). Een pad van vakjes kronkelt als een bordspel van het strand naar de top. Idee geïnspireerd op bordspel-eilanden, maar **eigen, origineel ontwerp** (geen kopie van Wii Party of een ander spel).
- **Doelgroep 19–23 jaar**: **realistisch en professioneel**, niet kinderachtig (geen cartoon-stijl).
- **Realisme is topprioriteit** (Rik, 9-12-2026): de huidige berg ziet er nog te nep uit (blokkerig, speelgoed-achtig). Doel: zo echt mogelijk, als een mooie 3D-landschapsweergave (echte rots-, gras- en zandstructuren, mooi water, natuurlijk licht, echte bomen, gebouwen met detail). **Neem hiervoor de tijd**, werk in stappen en laat Rik schermafbeeldingen zien om te kiezen.
- **Laptop eerst**: mooi beeld op de laptop gaat vóór snelheid op de telefoon. Telefoon optimaliseren we later pas, als het in de weg staat.
- Lagen van de berg = **hoofdstukken** (elk een eigen kleur); vakje = kort rondje oefenvragen; **top = tentamenmodus**. Pin laat zien waar je bent.
- Startscherm: zee met meerdere bergen (één per vak) waarop je voortgang zichtbaar is.
- **Realistisch thema per vak** op/rond de berg (bijv. FMA = beursgebouw, KWA = vuurtoren, International Business = haven met kranen, Duits = kasteel tussen dennen, Accountmanagement = kantoorgebouw). Een eiland hoeft geen berg te zijn.
- **OPS-eiland** (gekozen 10-12-2026, na het afwijzen van een zinkgat-ontwerp): een **stadje dat Venetië en het Comomeer combineert**. Onderaan een lage stad met een stenen kade, **kanalen**, bruggetjes, gondels en gestreepte meerpalen (Venetië); daarboven kleurige huizen en **cipressen** tegen een heuvel (Comomeer). Het pad loopt als een straat door het stadje omhoog naar het plein; de top = **palazzo met rode bakstenen campanile** (tentamenmodus). Code: `ops-terrein.ts`.
- **Universeel**: geen nautisch thema voor de hele site.
- Scorebord: wie staat het hoogst op de berg.

## Techniek
- Next.js (App Router, TypeScript, Tailwind) — **deze Next.js-versie is nieuwer dan je trainingsdata: lees eerst de docs in `node_modules/next/dist/docs/`**.
- **3D**: Three.js via React Three Fiber (`@react-three/fiber`, `@react-three/drei`). Ontwerp voor de laptop; prestaties op telefoons komen later.
- Later: Supabase (database + accounts, gratis plan) en Vercel (hosting, gratis).
- Windows, PowerShell: gebruik `npx.cmd` en `npm.cmd` (npx.ps1 is geblokkeerd).
- Starten: `npm run dev` → http://localhost:3000

## Obsidian-vault (lesstof)
- Riks lesstof staat in zijn Obsidian-vault: `C:\Users\rikh0\Documents\Studie-vault` (toegang geregeld via `.claude/settings.local.json`).
- Opbouw: `00 Start.md`, één map per vak (`KWA`, `FMA`, `OPS`, `BCM`, `AI in Business`, `Methode en Techniek`, `International Business`), per vak `00 <vak> overzicht.md` en één notitie per hoofdstuk (`H1 ...`), plus notities per tentamenvraag.
- **De vault is de bron van de lesstof; `src/data/vakken/*.json` is de app-versie.** Lees bij het maken of controleren van vragen eerst de vaultnotities van dat vak.
- Maak je nieuwe vragen voor de app, zet ze dan ook als flashcard in de juiste hoofdstuknotitie, onder `## Flashcards`, in het formaat van de plug-in Spaced Repetition: vraag, dan een regel met alleen `?`, dan het antwoord; kaarten gescheiden door een lege regel; tag `#flashcards/<vak>`.
- Werk de sectie `## Eigen aantekeningen` nooit zelf bij en verwijder geen notities: dat is Riks eigen werk. Stel wijzigingen daar voor in de chat.
- Klopt iets in de vault niet met de app (of andersom), meld het en vraag welke versie juist is.

## Vragen en lesstof
De echte vragen komen later, uit mijn eigen materiaal (samenvattingen, ppt's, boeken). Vragen moeten **inhoudelijk kloppen**; bij twijfel aan mij vragen in plaats van gokken.
- **Inhoud en code gescheiden**: elk vak is één JSON-bestand in `src/data/vakken/` (vorm: zie `types.ts`; voorbeeld `kwa.json`). Nieuw vak = nieuw bestand + in `index.ts` zetten.
- `kwa.json` is nu een **proefversie** om te testen of alles werkt; de echte tentameninformatie volgt later.
- Altijd ook **casusvragen met modelantwoord** (mijn tentamens zijn casus-gebaseerd), niet alleen meerkeuze.
- **Niveau: HBO jaar 3.** Elke vraag krijgt `"niveau"`: 1 = basis (wat is het?), 2 = toepassen (herken het in een situatie), 3 = analyseren (hoe en waarom werkt het, adviseer, wees kritisch). Binnen een laag gaat het pad van makkelijk naar moeilijk. Houd basisvragen om feiten in je hoofd te krijgen, maar **elke laag eindigt met minstens één niveau-3-casus**.
- **Maatstaf voor niveau 3 = Riks eigen vragen** (`h3-5` aanrijding magazijn, `h6-6` audit Rederij Noordzee): realistische casus, modelantwoord in stappen, theorie benoemen, kritische conclusie, en `valkuilen` (goed/fout-voorbeelden met waarom). De student moet uitleggen **hoe iets in elkaar zit en waarom**, niet alleen wat het is.
- **Vragen moeten leuk blijven**: veel meerkeuze en speelse vormen (`koppel`, `volgorde`, `meerdere` goed), met hier en daar een open casus. Zet de vormen in een laag door elkaar.
- **Open vragen nooit te open** (anders kun je alles antwoorden). Elke open vraag heeft:
  1. een `casus` met **concrete feiten** (namen, getallen, wat er gebeurde) waar de student iets mee moet doen;
  2. een **duidelijke opdracht**: hoeveel punten, welke theorie, eventueel deelvragen (a), (b), (c);
  3. een `checklist` van 3–6 controleerbare punten + `nodig` (hoeveel je minstens moet hebben). De student vinkt eerlijk aan wat hij had.
- **Zelfcontrole vóór opslaan**: zou ik zelf precies weten wat ik moet antwoorden? Staan alle feiten die nodig zijn in de casus? Past elk checklistpunt bij de opdracht? Zo niet: herschrijven.
- Een laag telt pas als **beklommen** na meerdere sessies goed, en oudere lagen komen af en toe terug (herhaling), zodat de berg geen kortetermijngeheugen meet.
