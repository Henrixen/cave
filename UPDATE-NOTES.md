# Cave – interaktivt kjellerkart og ny startside

## Installer
Dette er en liten oppdateringspakke med bare nye og endrede filer. Forutsetter
at forrige Bottle Image Search / Vinunivers-versjon er installert. Behold
mappestrukturen og erstatt filer med samme navn i GitHub-repoet. Ta med
package.json og package-lock.json: Vercel installerer da Leaflet ved neste bygg.
Ingen ny SQL, API-nøkkel eller miljøvariabel er nødvendig.

## Interaktivt kart, startside og innlogging
- Nytt Leaflet-kart med panorering, klypezoom, +/−, Europa/verdensutsnitt og
  myk innzooming når et land velges. Regionstatistikk vises ved siden av kartet
  (under kartet på mobil). Regionvalg zoomer til flate eller atlaspunkt.
- Vinlandkartets Frankrike-markering viser europeisk fastland og Korsika.
  Fransk Guyana vises dermed ikke som en separat fransk vinmarkering i Sør-Amerika.
  Landenes øvrige faktiske geografi endres ikke av dette presentasjonsvalget.
- Ingen svart fokusramme rundt SVG-grupper; tastaturfokus vises med regionstrek.
- 22 regionflater, inkludert Piemonte, Bordeaux/Gironde, historisk Bourgogne,
  Sonoma, Napa, Toscana, Veneto og flere provinser/regioner. Administrative
  omriss brukes som geografisk oversikt og merkes med sitt grunnlag i tooltip.
  Dette er ikke offisielle appellasjons-/AVA-grenser. Atlaspunkter brukes ellers.
- Opphav/forenkling/lisenser står i app/maps/README.md. OSM-kartfliser krever
  nettforbindelse, men ingen kartnøkkel. Lokal geometri og statistikk er i pakken.
- Startsiden: to rader med tre snarveier. Først Søk / Legg til / Trekk ut,
  deretter Kjelleren / Kjelleren i verden / Ønskeliste. Inn grønt, ut burgunder.
- Nytt AI-generert inspirasjonsbilde i toppen, uten påstand om konkret geografisk
  sted. 25 nye fotografier til regionatlaset med synlige kilde-/lisenslenker.
  Alle 39 regionkort har bilde; seks delte inspirasjonsbilder er merket med
  landet/området de faktisk viser. Kilder i public/regions/PHOTO-CREDITS.md.
- Små lokale SVG-flagg i stedet for plattformavhengige FR/IT-emojier i samlingen
  og atlaset. Antall flasker er sentrert i tabellkolonnen med et sirkelformet merke.
- PIN: kontokontroll og opprettelse av engangsbevis kjøres parallelt etter gyldig
  PIN. Nullstilling av forsøkstelleren skjer etter svaret med Next after().
  PIN-sammenligning, kontogodkjenning, OTP-utveksling og rategrense beholdes.
- Innloggingsstatus flyttes opp ved PIN-feltet med faktiske steg; forespørselen
  har tidsgrense. Færre serielle nettverksturer, ingen lovnad om bestemt lastetid.
  Produksjonens Supabase/Vercel-responstid er ikke målt her.
- Avhengigheter: Leaflet + TypeScript-typer. Erstatt package.json og package-lock.json
  sammen med filene, så installerer Vercel avhengighetene ved neste bygg.
  Ingen ny SQL, API-nøkkel eller miljøvariabel.
- Kontroll: produksjonsbygg og ni regresjonssuiter. Kartbevegelse og innlogging
  er kontrollert med DOM-/nettverks-fixtures. Visuell kontroll og touch på fysisk
  iPhone gjenstår; nettleserinstallasjonen i testmiljøet ble blokkert av nettverket.

## Finn bedre flaskebilde – denne oppdateringen
- «Oppdater bilde» i vinprofilen åpner et nettsøk direkte i Cave. Ingen Google-
  fane eller innlimt lenke er nødvendig. Nettsøk starter når bildevelgeren åpnes.
- «Finn bedre flaskebilde» finnes også ved bildet i Rediger vin. Bildet velges
  til redigeringsutkastet; «Lagre vin» beholder hele redigeringen. Fra profilen
  lagrer «Bruk dette bildet» bildevalget direkte.
- Eksisterende OpenAI-servernøkkel brukes med Responses API sitt bildesøk.
  Kun faktiske image_result-elementer med bilde-URL og kilde-URL vises, aldri
  bildeadresser funnet på av språkmodellen. Portrettbilder med hel flaske
  prioriteres. Du kontrollerer etikett og årgang før du velger.
- Nettbilder vises øverst i galleriet. Klikk for å se originalbildet, kilden og
  eventuell årgang. Valgt flaskeårgang endres ikke av en annen årgang på bildet.
- Ett web_search-verktøykall per forespørsel, opptil 10 forslag og 10 nye
  nettsøk per bruker per UTC-dag. Forsøk logges før API-kallet. Prosesscache
  beholder vellykkede resultater i 24 timer og tomme resultater i fem minutter.
  Prosesscache kan forsvinne ved omstart eller ny serverinstans.
- Dette er betalt OpenAI API-bruk, adskilt fra WineVery-/WineAPI-kvotene. Ingen
  nye produksjonsnøkler ble brukt i kontrollene her. Ikke live-testet med din nøkkel.
- Standardmodell: gpt-6.3-astra, som er dokumentert for web_search med bilder.
  OPENAI_IMAGE_SEARCH_MODEL kan overstyre modellen, men må støtte bildesøk.
  OPENAI_API_KEY og eksisterende Supabase-servernøkkel må være satt. Ingen SQL.
- «Bruk dette bildet» lagrer en privat kopi via eksisterende fotolagring.
  Produktbilder får samme bakgrunnsfjerning som andre katalogbilder.
  Automatisk vinoppdatering beholder bildevalget. Lager, historikk og årgang
  forblir uendret. Lenke og opplasting er samlet som sekundære alternativer.
- Nettsøk kan fortsatt finne feil produkt, annen årgang eller en ubrukelig fil.
  Ingen bildebytting skjer uten ditt valg. Bildekilden vises i forhåndsvisningen.
- Test: node tests/web-bottle-images-smoke.cjs. Kontrollerer faktisk resultat-
  parsing, små/ugyldige bilder, kilder, portrettprioritet, API-payload, loggføring,
  dagsgrense, cache og automatisk søk når bildevelgeren åpnes. API-svar simuleres.

## Tidligere inkludert: vinunivers og søkearkiver
- Vinunivers: USA, Portugal, Hellas, Libanon, New Zealand, Argentina, Chile og
  England med distrikter, kartpunkter, druer, stil og lenker til videre lesing.
  Atlaset har nå 39 regionoppføringer. Navn som Cava og Prosecco er stiler /
  opprinnelser, ikke druenavn.
- «Stilkart» viser 18 klikkbare flasker på aksene fruktig–jordlig/urtepreget og
  lett–kraftig. Det er en forenklet læringsmodell, ikke målte analyseverdier.
  Velg flaske, les karakteren og åpne relevant drueprofil.
- Region- og appellasjonssidene viser korte drueprofiler med aroma og videre
  klikk. Appellasjonsspesifikke druer brukes der de finnes; regional reserve
  merkes tydelig. Druevisningen har tilbake til opphavssiden.
- Årgangsguiden erstatter den tidligere 100-poengstabellen med Vinmonopolets
  to oppgitte PDF-er: 30 områder/stiler og 71 årganger, 1955–2025. Alle 1 448
  trykte felt er hentet etter PDF-posisjon; tomme felt beholdes som ukjent.
  Intervaller vises uendret. Ett ufullstendig «6-»-felt rangeres ikke.
- Grønt fra 8, gult fra 6 til under 8, rødt under 6, grått for ukjent. For
  intervaller brukes midtpunktet bare til farge/sortering. Originalskala 1–10.
  Rutenett, rangering, diagram og matrise beholdes. Vis 10, 20 eller alle år.
- Piemonte er én regional vurdering i Vinmonopolets kilde, ikke separate
  oppdiktede Barolo-/Barbaresco-poeng. Côte d’Or-poeng påføres ikke Chablis.
- X-Wines: hele katalogen på 100 646 poster brukes i det progressive søket.
  Kaggle Wine Tasting: 119 737 poster av 129 971 originalrader etter eksakt
  dublettfjerning. /100-kritikerpoeng holdes adskilt fra 5-stjerners rating og
  fra andre årganger. Ingen fulltekstanmeldelser eller gamle priser importeres.
- Begge søkearkiver ligger komprimert på serveren og krever ingen API-kreditter.
  Filene er historiske (2022 / 2021); de er ikke nye live-databaser og gir ikke
  komplette flaskebilder. Første søk kan bruke tid på innlasting; videre søk
  bruker prosesscache. Andre kilder viser treff fortløpende mens arkivene laster.
- Alle fem datakilder vises i samme liste i Innstillinger. Vinmonopolets test og
  indeksadministrasjon ligger under sin rad. Eksisterende nøkler beholdes.
- Behold `data/wine-archives/` og `next.config.ts`; de sørger for at arkivfilene
  følger med serverfunksjonen ved Vercel-bygg. Ingen ny SQL eller npm-pakke.
- Ny kontroll: `node tests/atlas-and-archives-smoke.cjs`. Bygg og de seks
  eksisterende regresjonssuitene er også kontrollert. Full visuell testing i
  mobilnettleser og på fysisk iPhone gjenstår; Chromium-binæren mangler her.

## Aktiv Vinmonopolet-kobling
- Dette er en generell integrasjon for alle viner med et sikkert produkttreff,
  ikke bare de konkrete Roagna-/Promis-forbedringene fra forrige pakke.
- I nye kombinerte profiler prioriteres tilgjengelige Vinmonopolet-fakta for
  kompatibel årgang: produsent, opprinnelse, druer, beskrivelse, duft, smak, farge,
  matforslag, alkohol, produksjon og stilverdier. Ratingens kilde beholdes separat.
- Når en lagret vinprofil åpnes, hentes Vinmonopolet-informasjon automatisk dersom
  den ikke nettopp er hentet. Et kjent produktnummer slås opp direkte. Uten kjent
  nummer søkes det etter samme vin; et flertydig treff blir ikke valgt automatisk.
- Et treff fra vanlig Vinmonopolet-søk inneholder allerede details-normal-data og
  trenger ikke et identisk detaljkall. Profilresultater caches per konto og vin;
  en egen Oppdater vininfo-knapp kan oppdatere dem på nytt ved behov.
- Manglende opplysninger i gamle profiler fylles. Tidligere automatisk utfylte
  Vinmonopolet-felt kan oppdateres når de fortsatt har den uendrede kildeverdien.
  Eksisterende utfylte felt uten kildehistorikk beholdes. Nye egne endringer markeres
  og beskyttes. Kjent navn, årgang, kjøpspris, drikkevindu, beholdning og egne
  vurderinger/notater endres ikke ved et kildeoppslag.
- Duft, smak, farge, alkohol og vinifikasjon får egne plasser i profilen når API-et
  leverer dem. En liten Vinmonopolet-rad viser oppdateringsdato, status og lenke til
  produktet. Det er ingen kildevelger eller ekstra bekreftelsesdialog.
- Dersom produktet nå gjelder en annen årgang, overføres ikke druer, smaksdata,
  beskrivelse, alkohol eller produksjonsinformasjon som om de gjaldt din årgang.
  Bare manglende generell identitets-/opprinnelsesinformasjon kan fylles, og
  årgangsforskjellen vises tydelig. Årgangen din beholdes alltid.
- Integrasjonen bruker eksisterende VINMONOPOLET_API_KEY, kontotilgang, API-rute og
  privat JSON-lagring. Ingen ny SQL eller ekstra nøkkel. Datakilden kan fremdeles
  mangle enkelte felt eller ikke ha den aktuelle vinen/årgangen.

## Færre steg ved registrering
- Normal flyt er nå bilde eller søk → velg treff → kontroller årgang og antall →
  Legg i kjelleren. Plassering og årgang ligger i samme visning som lagringsknappen.
- Treffet åpner en kompakt oppsummering, ikke først en full produktprofil og så
  enda et registreringsskjema. Etter lagring lukkes skanneren uten et ekstra
  bekreftelsesvindu eller automatisk åpning av vinprofilen.
- Antall kan endres med +/−. Inn i kjelleren er forhåndsvalgt; Ønskeliste er et
  alternativ. Uttak beholder smaksnotat-/vurderingsvisningen fra tidligere pakker.
- En allerede registrert vin og årgang får økt antall, uten ny vinprofil. En annen
  årgang får egen profil. Årgang hentes fra tilgjengelig lesing/kilde og kan alltid
  korrigeres i oppsummeringen; manglende årgang forblir ukjent/NV.
- Etikettbildet blir et lite miniatyrbilde når søket har startet. Søkeresultatene
  får plassen. Usikker, men lesbar OCR starter også søk; velg og kontroller treffet.
- Meldingen om at en skanning er lagret vises ikke lenger midt over skjemaet.
- Manuell nyregistrering er fortsatt tilgjengelig hvis ingen database finner vinen.

## Raskere søk og flaskebilder
- De konfigurerte databasene søkes parallelt. Treff vises fortløpende, uten å
  vente på den tregeste datakilden. Delvis tilgjengelige treff kan åpnes med en gang.
- Kildene er fortsatt samlet i én treffliste. Ingen ny databasevelger er lagt til.
- En profil som allerede har produsent, land, region og druer utløser ikke nye
  detaljeroppslag ved åpning. Ved manglende opplysninger brukes inntil to passende
  kildeposter og eksisterende cache/kø. Reell lesing/oppslag kan fortsatt ta tid.
- WineVerys faktiske numeriske vin-ID brukes for den offentlige flaskebildeadressen.
  Det koster ikke et nytt betalt API-oppslag bare å vise disse bildene. Søke- og
  eventuelle detaljkall bruker fortsatt de vanlige provider-kredittene.
- Chasse-Spleen-bildet ble kontrollert i forrige pakke. Promis har nå også en
  kontrollert, uttrykkelig kobling til den tilsvarende WineVery-profilen.
- Gaja/Ca’ Marcanda-navnevariantene for samme cuvée behandles som aliaser.
  Promis, Magari og andre cuvéer holdes atskilt. Promis-søk fra en lang etikettlesing
  forenkles, men andre produsenters «Promised Land» godtas ikke som Gaja Promis.
- Eksakte bildetreff og manglende fakta kan også oppdateres på lagrede profiler.
  Dette endrer ikke kjent årgang, navn, personlige notater, beholdning eller historikk.
- Hvis et treff kommer etter at registreringsvinduet lukkes, kan det fortsatt fylle
  manglende fakta hos samme innloggede bruker. Et utlogget/avsluttet appvindu lærer
  ikke videre i bakgrunnen. Ulike kjente årganger blandes ikke.
- Et fotografi tatt som etikett-referanse kan senere få et katalogbilde som primær
  visning. Et eget, eksplisitt opplastet profilfoto overskrives ikke.
- Ikke alle databaser eller produkter har bilder. Manglende bilder vises som
  plassholdere; det lages ikke tilfeldige bildeadresser fra vinnavn.

## Roagna og vinopplysninger
- Selezione di Luca Roagna Barbera d’Asti er en bestemt serie og blandes ikke med
  Roagnas øvrige viner. Manglende produsent, land, region, appellasjon og drue for
  dette eksakte treffet fylles fra importørens publiserte produktopplysninger.
- Den generelle teksten er nyformulert. Den er merket som generell og er ikke en
  årgangsvurdering. Kildelenke vises i vinprofilen. Ingen rating, drikkevindu eller
  smaksakse er funnet på. Allerede utfylte brukerfelt erstattes ikke.
- Referanse: https://unico.no/produkter/unico-barbera-dasti-selezione-l-75-cl
- Promis-referanse:
  https://www.winevery.com/wines/gaja-ca-marcanda-promis-toscana-1736416
- Nye referansefakta kan også fylle mangler i eksisterende lagrede profiler.
- Vinprofil og kort har en kortere tittel, produsent separat, årgang og opprinnelse.
  Fullstendige, merkede fakta og direkte redigering beholdes lenger ned.

## Statistikk: kjelleren i verden
- Ny Statistikk-seksjon i menyen og snarvei fra Hjem.
- Verdenskart med 177 landflater. Fargestyrken viser antall flasker eller viner
  per land. Dette er samlingens fordeling, ikke en fysisk tetthet per km².
- Velg Verden eller Europa, og trykk på et land for å se regionfordelingen.
- Stolpediagrammer viser land og regioner. Flasker summerer antall; Viner teller
  vinprofiler/årganger med minst én flaske. Grafene bruker samme grunnlag som kartet.
- Bare beholdning over null telles. Ønskeliste, historikk og tomme profiler er ute.
  Uoppgitt land/region telles i diagrammene og totalen, med tydelig tekst om hva
  som ikke kan tegnes på kartet.
- Landnavn som Italia/Italy og Frankrike/France samles. «Se vinene fra …» åpner
  riktig landfilter i Kjelleren også når det opprinnelige navnet er på engelsk.
- Kartet bruker lokale Natural Earth-data i public domain. Opphav og bearbeiding
  er dokumentert i app/maps/README.md. Ingen kartnøkkel eller ekstern kart-API
  brukes til samlingsoversikten. Eksisterende OSM-kart i vinprofiler beholdes.

## Tidligere funksjoner
- Full flaskevisning, bildeutvidelse, bakgrunnsfjerning for støttede katalogbilder,
  mørkt tema, fire smakssektorer, egne uttaksnotater og Tidligere viner beholdes.
- Kameraet holder seg i sitt felt, stoppes ved appbytte og startes igjen manuelt.
  Én utløser åpner kameraet og tar bilde. Manuell skriving skjuler kamerafeltet.
- Høyresveip går tilbake i visninger; venstresveip mellom hovedseksjoner beholdes.
- Type-, årgangs- og appellasjonsfiltre, Cave/Web, kildeavgrensede ratinger,
  strekkode, vinliste og kvitteringslesing beholdes.
- Behold public/regions/ med åtte inspirasjonsbilder og PHOTO-CREDITS.md.

## Kontroll og begrensninger
Produksjonsbygg og TypeScript er kontrollert. Offline-regresjoner:
  node tests/search-flow-smoke.cjs
  node tests/cellar-ux-smoke.cjs
  node tests/camera-navigation-smoke.cjs
  node tests/intake-and-statistics-smoke.cjs
  node tests/vinmonopolet-profile-smoke.cjs

Kontrollene bruker simulerte provider-/database-svar, DOM, mediestrømmer og
serverrendering. De dekker blant annet progressive treff, konservative aliaser,
årgangsbevaring, én lagringshandling, gjentatt innregistrering, egen ønskeliste,
avvisning av ugyldige uttak, historikk, bilder, landaliaser og at kart-/diagram-
totalene samsvarer med faktisk beholdning, inkludert ukjent opprinnelse.
Ingen produksjonsnøkler eller betalte live-provider-kall ble brukt i testene.
Full visuell kontroll av den publiserte appen, kamera og tastatur på fysisk iPhone
må fortsatt gjøres. Eksterne kilder kan fortsatt ha ufullstendige opplysninger.

De nye Vinmonopolet-testene dekker feltprioritet, parsing av duft/smak/produksjon/
alkohol, direkte produktnummer, søk uten kjent nummer, tvetydige treff, caching,
manuell oppdatering, egenredigerte felt og vern mot data fra feil årgang. Dette er
offline-fixtures; API-et er ikke testet med brukerens produksjonsnøkkel her.
