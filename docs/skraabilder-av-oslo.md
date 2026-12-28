# Skråbilder av Oslo: kan vi få bruke dem i Oslo Simulator?

Til Aksel, 28. desember 2026

## Kort fortalt

Oslo kommune har flybilder som viser husene skrått fra siden, i fire retninger. Med dem kan vi gi langt flere bygg i spillet riktig farge og fasade.

Bildene kan ses gratis på nett, men vi har ikke fått lov til å bruke dem. **Vi trenger et ja fra Plan- og bygningsetaten i Oslo kommune**, og sannsynligvis en egen tilgang til tjenesten bildene ligger i.

## Hvorfor vi trenger dem

Farger og fasader i spillet er i dag stort sett tilfeldig valgt. Vi har begynt å rette dem ved å la en KI på Anders' PC lese åpne gatebilder:

| | Antall bygg |
|---|---|
| Bygg i kartet over 4,5 meter | ca. 92 000 |
| Bygg som har fått farge og fasade fra åpne bilder | 864 |

Gatebilder dekker mest sentrum og hovedveier. Skråbilder tas fra fly og kan derfor også vise villastrøk og bakgårder.

## Hva bildene er

- **Innhold:** fargebilder tatt skrått fra fly, mot nord, øst, sør og vest. Bygg kan dermed ses fra flere sider.
- **Kvalitet:** svært god. På Rådhuset ser man mursteinsfargen og hvert enkelt vindu.
- **Plassering:** bildene er knyttet til kartet, så det går an å finne bildet av et bestemt bygg.
- **Merking:** «©Oslo PBE», som er Plan- og bygningsetaten.
- **Teknisk leverandør:** bildene leveres gjennom Mapspace, en tjeneste fra kartselskapet Field.

**Se dem selv:**

1. Åpne [Hva gjelder for eiendommen](https://od2.pbe.oslo.kommune.no/vd.hva_gjelder/).
2. Velg «Skråfoto» til venstre, og deretter en retning.
3. Zoom inn på et bygg.

## Hva vi vil bruke dem til

En KI leser av noen få opplysninger om hvert bygg:

- farge på veggen
- materiale, som tre, mur eller glass
- type fasade, som trehus, murgård eller kontorbygg
- antall etasjer

**Bildene skal ikke vises i spillet.** Bare opplysningene lagres der. Spillet er gratis, og vi oppgir gjerne Oslo kommune som kilde.

## Hva vi må få svar på

**Fra Plan- og bygningsetaten:**

1. Kan vi bruke skråbildene til å lese av opplysninger om byggene automatisk?
2. Kan opplysningene ligge i et gratis spill med åpen kildekode?
3. Hvordan får vi tilgang: som filer, eller med en egen nøkkel til Mapspace?
4. Hva koster det, og hvilke vilkår gjelder?
5. Hvilket år er bildene fra, og dekker de hele kommunen?
6. Kan vi beholde bildene lokalt mens vi arbeider, eller må de slettes?

**Fra Field, hvis kommunen viser videre til dem:**

1. Hva koster en egen nøkkel til skråbildene av Oslo?
2. Tillater avtalen at vi leser av opplysninger automatisk og lagrer resultatet?

Be om å få svarene skriftlig. Lov til å se på bildene gir ikke nødvendigvis lov til å hente opplysninger ut av dem.

## Hvem du kan kontakte

- **Plan- og bygningsetaten, Oslo kommune.** Start her, siden bildene er merket med deres navn. Kontaktinformasjon finnes på [etatens side](https://www.oslo.kommune.no/etater-foretak-og-ombud/plan-og-bygningsetaten/).
- **Field.** De driver Mapspace. Se [siden om Mapspace](https://fieldgeo.com/service/mapspace/).

## Forslag til e-post

> **Emne:** Bruk av skråbilder i Oslo Simulator
>
> Hei!
>
> Jeg er med på å lage Oslo Simulator (oslosim.no), et gratis spill med et kart over hele Oslo. Vi ønsker å gi byggene riktig farge og fasade.
>
> Dere har svært gode skråbilder i «Hva gjelder for eiendommen». Kan vi få bruke dem til å lese av farge, materiale, fasadetype og antall etasjer automatisk? Bildene skal ikke vises i spillet. Vi lagrer bare opplysningene, og oppgir gjerne Oslo kommune som kilde.
>
> Vi vil ikke belaste karttjenesten deres. Er det mulig å få bildene som filer, eller en egen nøkkel til Mapspace? Eller bør vi avtale det direkte med Field?
>
> Vi vil også gjerne vite hvilket år bildene er fra, om de dekker hele kommunen, hva det koster, og hvilke vilkår som gjelder.
>
> Vennlig hilsen
> Aksel

## Dette vet vi ikke ennå

- Hvilket år bildene er fra.
- Om hele kommunen er dekket. Vi har bare sett nøye på Rådhuset.
- Pris og vilkår.
- Hvor godt KI-en leser skråbilder. Butikker i første etasje kan bli vanskelige, fordi bildene er tatt ovenfra. Det må prøves på noen bygg først.

Vi søkte også i Geonorge og data.norge.no. Der fant vi ingen nyere skråbilder av Oslo som åpne data.

## Viktig mens vi venter

**Ikke last ned bildene fra kommunens kart.** Vi fant ingen lisens som gir lov til gjenbruk, og tjenesten er laget for å se på kartet.

## Når vi får ja

Send Anders svaret og vilkårene, og avtal med ham hvordan en eventuell nøkkel overføres. Den bør ikke ligge i en e-posttråd eller i kildekoden. Vi starter med rundt 100 bygg der vi vet svaret, og sammenligner med gatebildene. Virker det godt, tar vi resten av byen.
