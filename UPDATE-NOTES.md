# Cave – lagrede viner, smaksinntrykk og roligere søk

## Installer
Bruk denne pakken direkte. Den inneholder også filene fra forrige Unified Search
and Profiles-pakke, inkludert tidligere søke-, bilde- og flytoppgraderinger.
Pakk ut og last opp innholdet til roten i eksisterende GitHub-repo. Behold app/,
lib/ og tests/, og erstatt filene med samme navn. Commit og la Vercel bygge.
Ingen nye pakker, miljøvariabler eller SQL kreves. Eksisterende Cave/Supabase-
oppsett og API-nøkler brukes videre.

## Bilder og lagrede vindetaljer
- Den delte Bottle-komponenten har nå en absolutt plassert bildeflate med contain-
  skalering. Nettleserens intrinsic grid-størrelse kan ikke skyve flaskens nederste
  del utenfor rammen. Gjelder hjemside, kort, tabell, vinprofil og registrer ut.
- Eksisterende lagrede bildeadresser brukes; vinene trenger ikke registreres på
  nytt. Manglende kildefoto kan fortsatt ikke erstattes med et bilde som ikke finnes.
- Om vinen, smaksprofil, druer, kart og mat vises som åpne seksjoner uten pluss/
  minus for å folde ut. Klikk på druer åpner fortsatt drueprofil når den finnes.
- Klikk direkte på pris, drikkevindu, årgang, produsent, land, område eller
  appellasjon for å redigere. Lagre/Avbryt og validering ligger ved feltet.
  Slike endringer registrerer ikke nye flasker eller historikkbevegelser.
- Kart har egne valg for land, område og appellasjon. Kjente områder har kart;
  ukjent vinmark kan bruke et tydelig merket områdekart. Kartlenken søker på hele
  hierarkiet. Kartpunkter er oversikter, ikke nye påstander om eksakt vinmark.
- Smaksprofilen har en grønnblå graf, stiplet linje, punkter og lesbare tekstverdier.
  Ukjente verdier tegnes ikke som om de var målte smaksverdier.

## Registrer ut og tidligere viner
- Ved uttak kan du velge egen fylde, syre, sødme og tannin samt smakstagger,
  stjerner og fritekst. Din profil holdes adskilt fra vinens generelle kildeprofil.
- Smaksinntrykk lagres på kjellerposten og som et eget øyeblikksbilde på uttaket.
  Senere endringer av dine nåværende notater endrer ikke gamle uttaksnotater.
- Når antall blir null, beholdes vinprofil, bilde, tidligere bevegelser og personlige
  smaksinntrykk. De kan fortsatt åpnes via Historikk og Søk/Cave.
- Den tidligere Mine viner/Vinbibliotek-visningen heter nå Tidligere viner og viser
  viner som er tatt ut og ikke lenger har flasker på lager. Delvis uttak finnes i
  Historikk mens resten fortsatt vises i Kjelleren.
- Tidligere viner søker lokalt. Inn-knappen på en gammel profil kan brukes til
  å registrere nye flasker av samme vin igjen.
- Nye smaksfelt ligger i eksisterende private cave_app_state-JSON og følger vanlig
  lagring/sikkerhetskopi. Ingen ny migrering er nødvendig.

## Søk og mobil
- Søkefelt og et mindre kamerafelt blir stående under manuelle søk. Søke-komponenten
  er montert før Enter, så det ikke først blir en tom mellomvisning før Søker.
- Vinduets ytre størrelse holdes stabil. Søker-status har en fast plass. Tidligere
  treff blir stående dempet til et nytt svar er klart, fremfor å fjernes først.
- Bare treff/profilfeltet eller historikken ruller når innholdet er langt. Det
  inaktive kamerafeltet, modusrad og utløser er redusert for vanlige mobilhøyder.
- Den optiske rammen finnes bare mens kameraet faktisk er aktivt. Den ligger ikke
  over teksten i den grønne velkomstflaten. Manuelt søk stopper aktiv kamerastream.
- Treff har raske type-, årgangs- og appellasjonstagger samt produsentvalg. Ved
  mange appellasjoner finnes også en velger. Filtrene gjelder innlastede treff og
  starter ikke ekstra API-søk. Vis flere henter fortsatt flere treff ved behov.
- Årgangsvalget tas med når en filtrert vin åpnes og brukes videre i registrering.
- Kjelleren/Tidligere viner og Søk/Cave får også årgangs- og appellasjonfiltrering.
- Cave/Web, kombinering av sikre kildetreff, Hent bilder, kildeavgrensede ratinger,
  etikett-, strekkode-, vinliste- og kvitteringsskann beholdes fra forrige pakke.

## Mørkt tema
Tabellbeholder, tabellhode, rader, celler, hover, filtre, kontroller, kartvalg og
redigeringsfelt bruker mørke flater og lesbare farger. Selve kildefotografiet kan
fortsatt ha hvit bakgrunn; fotografiet er ikke fargelagt for å simulere mørkt tema.

## Kontroll
Produksjonsbygg og TypeScript bestått.
Kjør offline-regresjoner med:
  node tests/search-flow-smoke.cjs
  node tests/cellar-ux-smoke.cjs
Testene dekker blant annet:
- Kombinering av sikre treff uten å blande cuvéer, årganger eller ratinggrunnlag.
- Filtrering uten nye API-kall og gamle treff som blir stående under nytt søk.
- Årgang videre til profil/registrering, historikk og retur uten nytt søk.
- Full bildeflate i den delte Bottle-komponenten, åpen profil uten accordions,
  karthierarki og kartfallback, og fravær av inaktiv optisk ramme.
- Direkte prisendring uten beholdningsendring og ugyldige verdier som avvises.
- Valg av personlig smak, uttak til null, bevart profil og smaksdata i faktisk
  RPC-payload for eksisterende privat lagring.

Kontrollene bruker simulerte provider-/database-svar, DOM og serverrendering.
Et fungerende lokalt nettleserprogram var ikke tilgjengelig; pikselvisning,
kameratillatelser og tastatur på iPhone må kontrolleres i den publiserte appen.
Ingen produksjonsnøkler eller betalte live-provider-kall ble brukt i testene.
