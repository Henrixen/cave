# Cave – ryddigere vinsøk og hele flaskebilder

## Installering
Pakk ut ZIP-filen og last opp innholdet til roten av det eksisterende Cave-repoet.
Behold mappestrukturen app/, lib/ og tests/. Erstatt filene med samme navn.
Commit og la Vercel bygge på nytt. Ingen nye pakker, miljøvariabler eller SQL.
Dette er en samlet erstatning for den forrige Automatic Wine Images-pakken og
tar også med hjemskjerm/overganger fra den forrige kombinerte flytoppdateringen.
Krever eksisterende Cave-app, Supabase-oppsett og API-nøkler.

## Endringer
- Flaskebildene får fast bildeflate og contain-skalering i treff og vinprofil.
  Bildet vises i sin helhet; det beskjæres ikke til flasketoppen.
- Mindre luft mellom treffene. Navn, oppgitt årgang, type/opprinnelse og en liten
  kildeangivelse. Rating vises bare når den faktisk er levert av kilden.
- Fjernet Detaljer/Kilder, antall-treff-overskriften, Hent bilder-knappen og
  gjentatte tekster om manglende rating fra søkesiden. Synlige treff henter fortsatt
  bilder automatisk med eksisterende kvotebegrensning og brukeravgrenset cache.
- Like navneprofiler vises samlet, med kilde/årgang/produkt-ID tilgjengelig ved
  åpning. Alle variantene beholdes; ulik cuvée, farge og kjent opprinnelse holdes
  adskilt. Treff må passe alle søkeordene, ikke bare halvparten.
- Vinprofilen vises som eget trinn. Søkeverktøyene skjules til du går tilbake.
  Én årgangsvelger og én Bruk vin-knapp erstatter to separate bekreftelser.
  Knappen viser valgt årgang eller at vinen brukes uten årgang.
- Tilbake fra historikk gjenbruker den monterte trefflisten og gjenoppretter
  scrollposisjon. Tilbake fra vinprofil gjør det samme uten ny søkeforespørsel.
  Et aktivt valg av en historikkpost starter fortsatt et nytt, eksplisitt søk.
- Historikkfeltet har ikon og tekst på samme linje. Dobbel overskrift og lang
  undertekst fjernet. Kameraet stoppes når historikken åpnes.
- Etikettbildet har større forhåndsvisning og kan fortsatt åpnes i full størrelse.
- Bilder kan lånes fra et entydig Vinmonopolet-treff i det samme søkeresultatet.
  Samsvar krever samme normaliserte produsent/vinnavn og ingen konflikt i kjent
  årgang, størrelse, type eller land. Flere mulige Vinmonopolet-produkter gir ingen
  automatisk kobling. Rating/profil slås aldri sammen på tvers av leverandør-ID.
- Årgang og volum kan leses fra eksplisitt produkttekst når API-feltene mangler.
  Ingen årgang, pris, produsent eller rating fra referansebildene er hardkodet.
- Beholder Inn/Ut/Ønsker, etikett-, strekkode-, meny- og kvitteringsskann,
  private bilder, hjemskjerm, mørkt tema og tidligere overganger.

## Datagrunnlag
En offentlig produktside kan vise mer enn API-svaret. Denne oppdateringen lager
ikke manglende fakta. Vinmonopolet kan returnere et silhuettbilde for produkter
uten foto. Opplysninger vises når de er tilgjengelige; årgang kan alltid velges.
En rating uten oppgitt årgang er ikke bekreftet som rating for valgt årgang.
Vinmonopolets dokumentasjon for bildestørrelse og bevaring av sideforhold:
https://api.vinmonopolet.no/blog/product-images

## Kontroll
Produksjonsbygg og TypeScript bestått. Offline-regresjonstester bestått for
streng/avvist/tvetydig bildematching, separate ratingkilder, bevarte varianter,
årgangsendring, fokusert treffliste og retur uten ny søkeforespørsel.
Eksisterende tester for synlige bilder, cache, brukeravgrensning, maksimalt to
samtidige profiloppslag, kvotestopp og bildelagring bestått med simulerte svar.
Kjør ny test med: node tests/search-flow-smoke.cjs

Ingen produksjonsnøkler eller ekte API-kall ble brukt i testene. Lokal nettleser
kunne ikke startes; visuelt resultat og kamera må kontrolleres på egen enhet.
