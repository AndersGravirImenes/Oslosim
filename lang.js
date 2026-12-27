// Norwegian / English switcher without a build step. Keeps the original English text on each node so switching back is exact.
(()=>{
const $=i=>document.getElementById(i);let lang='en';try{lang=localStorage.getItem('oslo-lang')||'en'}catch(e){}
const PL={'Opera House':'Operaen','the Opera House':'Operaen','the Opera House roof':'Operataket','Royal Palace':'Slottet','the Palace':'Slottet','the Palace Square':'Slottsplassen','City Hall':'Rådhuset','the City Hall Square':'Rådhusplassen','the Monolith':'Monolitten','Frogner Park':'Frognerparken','Botanical Garden':'Botanisk hage','Munch Museum':'Munchmuseet','National Theatre':'Nationaltheatret','Oslo Central Station':'Oslo S','Oslo Cathedral':'Oslo domkirke','Akershus Fortress':'Akershus festning','Holmenkollen ski jump':'Holmenkollbakken'};
const pl=s=>PL[s]||s;
const CASE={'Traffic accident':'Trafikkulykke','Chest pain':'Brystsmerter','Bad fall from a ladder':'Stygt fall fra stige','Unconscious person':'Bevisstløs person','Child who struggles to breathe':'Barn med pustevansker','Newborn with a heart condition':'Nyfødt med hjertefeil','Fever after a transplant':'Feber etter transplantasjon','Severe asthma attack':'Kraftig astmaanfall','Broken hip':'Hoftebrudd','Broken hip after a fall':'Hoftebrudd etter fall','Pneumonia':'Lungebetennelse','Severe stomach pain':'Sterke magesmerter','High fever':'Høy feber','Heart patient who feels unwell':'Hjertepasient som er dårlig','Kidney stone':'Nyrestein','Broken arm':'Brukket arm','Sprained ankle':'Forstuet ankel','Deep cut in the hand':'Dypt kutt i hånda','Broken wrist':'Brukket håndledd','Swollen knee':'Hovent kne','Back pain':'Ryggsmerter','Dizzy and weak':'Svimmel og svak'};
const D={
  'The real Oslo, with its streets, hills and buildings. Walk, cycle, drive or take the tram wherever you like.':'Hele Oslo i riktig målestokk, med gater, bakker og bygg. Gå, sykle, kjør eller ta trikken og båten dit du vil.',
  'Your name':'Navnet ditt','Type your name to begin':'Skriv inn navnet ditt for å starte','Type your name to begin.':'Skriv inn navnet ditt for å starte.',
  'Use at least one letter or number.':'Bruk minst én bokstav eller ett tall.','Cancel':'Avbryt','Change player':'Bytt spiller','Playing as ':'Spiller som ',
  'Shown beside your best results. A new name starts its own results.':'Vises ved dine beste resultater. Et nytt navn starter egne resultater.',
  'Log in with Google':'Logg inn med Google','Log out':'Logg ut','Go to my house':'Gå til huset mitt','Find my house':'Finn huset mitt',
  'Loading the city':'Laster inn byen','Building the streets':'Bygger gatene','Explore freely':'Utforsk fritt','Play a game':'Spill et spill',
  'Race':'Kappløp','Ten legs between landmarks, against the clock':'Ti etapper mellom kjente steder, på tid',
  'Bike courier':'Sykkelbud','A ten minute shift with orders to real addresses':'Et timinutters skift med leveringer til ekte adresser',
  'Paraglider':'Paraglider','Take off from Holmenkollen, find rising air and land on a mark':'Ta av fra Holmenkollen, finn stigende luft og land på merket',
  'Build your home':'Bygg huset ditt','Pick a house in the city and make it your own':'Velg et hus i byen og gjør det til ditt eget',
  'Show me in the city':'Vis meg i byen','Visible in the city: on':'Synlig i byen: på','Start a live race':'Start et direktekappløp',
  'No other players are here right now':'Ingen andre spillere er i byen akkurat nå','Privacy':'Personvern',
  'move':'beveg','sprint':'spurt','brake':'brems','take bike, scooter or car':'ta sykkel, sparkesykkel eller bil','ride from a stop':'reis fra holdeplass','map and waypoints':'kart og veipunkter',
  'Leg':'Etappe','Best':'Beste','Record':'Rekord','All ten, total':'Alle ti samlet','Race this leg on its own':'Kjør denne etappen alene',
  'Fastest over all ten':'Raskest over alle ti','Best courier shifts':'Beste sykkelbud-skift',
  'Names and results are saved in this browser.':'Navn og resultater lagres i denne nettleseren.',
  'Names and results are shared with everyone who can open this page.':'Navn og resultater deles med alle som åpner siden.',
  'Menu':'Meny','Orders':'Oppdrag','Hide orders':'Skjul oppdrag','Day':'Dag','Evening':'Kveld','Night':'Natt','Live sun':'Sol nå',
  'Summer':'Sommer','Winter':'Vinter','Top-down':'Ovenfra','Tilted':'Skrått','Sound':'Lyd','Muted':'Stum','City map':'Bykart','Build':'Bygg',
  'Open the city map':'Åpne bykartet','Show orders':'Vis oppdrag','House builder':'Husbygger',
  'Ride':'Reis','In/out':'Inn/ut','Sprint':'Spurt','Speed':'Fart','Brake':'Brems','Undo':'Angre','Clear':'Tøm','Close':'Lukk','Done':'Ferdig','Back':'Tilbake',
  'Join':'Bli med','No thanks':'Nei takk','Go':'Kjør','Start leg':'Start etappe','Start shift':'Start skift','Take off':'Ta av',
  'Plan route on the map':'Legg rute på kartet','Change route on the map':'Endre rute på kartet','Look at the map':'Se på kartet',
  'Restart leg':'Start etappen på nytt','Change route first':'Endre rute først','Another shift':'Nytt skift','Fly again':'Fly igjen','Walk from here':'Gå videre herfra','Other flights':'Andre flyturer',
  'Click anywhere to go there. Drag and scroll to look around.':'Klikk hvor som helst for å dra dit. Dra og rull for å se deg rundt.',
  'Click anywhere on the map to show the route there.':'Klikk hvor som helst på kartet for å vise veien dit.',
  'Route here':'Vis vei','Route':'Rute','Destination':'Mål','You have arrived':'Du er framme',
  'Explore: E takes a bike, scooter or car, R rides from a stop':'Utforsk: E tar sykkel, sparkesykkel eller bil, R reiser fra en holdeplass eller kai',
  'No stop here. Look for the T, train, tram, bus and ferry signs':'Ingen holdeplass her. Se etter skilt for T-bane, tog, trikk, buss eller båt',
  'No stop here. Look for the T, tram and bus signs':'Ingen holdeplass her. Se etter skilt for T-bane, trikk, buss eller båt',
  'You got off':'Du gikk av',
  'Rising air':'Stigende luft','Shared houses':'Delte hus','City bikes':'Bysykler','E-scooters':'Elsparkesykler','Metro':'T-bane','Tram':'Trikk','Bus':'Buss','Ferry':'Båt','Train':'Tog',
  'Back to me':'Tilbake til meg','You are here':'Du er her','Fly':'Fly','Cycle':'Sykle','Scoot':'Kjør','Drive':'Kjør','Get off':'Gå av','Get off first, and then try again':'Gå av først, og prøv igjen','Hold Up to take off':'Hold Opp inne for å ta av','Hold Space to take off. E gets out':'Hold mellomrom inne for å ta av. E går ut',
  'Fly the helicopter':'Fly helikopteret','Helicopter':'Helikopter','Get out':'Gå ut','Up':'Opp','Down':'Ned','Helipad':'Helikopterplass','Land first':'Land først','The rotor is speeding up':'Rotoren kommer opp i fart',
  'Hold Space to take off. W and S fly, A and D turn, Shift goes down':'Hold mellomrom for å ta av. W og S flyr, A og D svinger, Shift går ned','The stick flies and turns. Down lands':'Spaken flyr og svinger. Ned lander',
  'You cannot land on water':'Du kan ikke lande på vann','It is too steep or uneven to land here':'Det er for bratt eller ujevnt til å lande her','There is traffic here. Land in a park, on a square or on a flat roof':'Her er det trafikk. Land i en park, på en plass eller på et flatt tak','There are trees in the way here':'Her står det trær i veien',
  'This is the edge of the map':'Her slutter kartet','Go higher! Something is in the way':'Gå høyere! Noe står i veien','Go higher before you fly on':'Gå høyere før du flyr videre','There is no way down from this roof. Fly on to the ground, or home':'Det går ingen vei ned fra dette taket. Fly videre til bakken, eller hjem',
  'You flew into a building. The helicopter is back home, and you go on from here':'Du fløy inn i et bygg. Helikopteret er hjemme igjen, og du går videre herfra','You flew into the hillside. The helicopter is back home, and you go on from here':'Du fløy inn i åsen. Helikopteret er hjemme igjen, og du går videre herfra',
  'Get the app':'Last ned appen','Download for Android (64 MB)':'Last ned for Android (64 MB)','Open the file when it has arrived. The first time, the phone asks you to allow installing from the browser.':'Åpne filen når den er lastet ned. Første gang må du tillate installering fra nettleseren.','Open oslosim.no on the phone to install it there.':'Åpne oslosim.no på telefonen for å installere den der.','iPhone and iPad: open oslosim.no in Safari, tap Share, and then “Add to Home Screen”.':'iPhone og iPad: Åpne oslosim.no i Safari, trykk på Del, og så «Legg til på Hjem-skjerm».','Only put it on the home screen':'Bare legg på hjemskjermen','Tap Share in the browser, and then “Add to Home Screen”.':'Trykk på Del i nettleseren, og så «Legg til på Hjem-skjerm».','No network. The parts of the city you have been to still work':'Ingen nettforbindelse. Delene av byen du har vært i, virker fortsatt',
  'Take a bike':'Ta en bysykkel','Take the e-scooter':'Ta elsparkesykkelen','Take the car':'Ta bilen','Car-free area: slow going by car':'Bilfritt område: lav fart med bil',
  'Next stop':'Neste stopp','You get off at':'Du går av på','Stops':'Stopp','Hide':'Skjul','Skip':'Spol','Choose where to get off':'Velg hvor du vil av','Tap the stop where you want to get off':'Trykk på stoppet der du vil av',
  'Skip ahead':'Spol frem','Skipping ahead':'Spoler frem','Boarding now':'Stiger om bord','Choose a departure. R closes this.':'Velg en avgang. R lukker panelet.',
  'Pick where to get off, or press E for the next stop.':'Velg hvor du vil av, eller trykk E for neste stopp.',
  'Hold Space to skip ahead. The race clock runs on.':'Hold Space for å spole frem. Løpsklokka går videre.',
  'Choose an order':'Velg et oppdrag','Your orders':'Dine oppdrag','Open orders':'Ledige oppdrag','Open orders (your box is full)':'Ledige oppdrag (kassa er full)','Hide':'Skjul','Drop':'Dropp',
  'A ten minute shift':'Et timinutters skift','Earn as much as you can.':'Tjen så mye du klarer.','Shift over':'Skiftet er over',
  'Choose a flight':'Velg en flytur','Fly to a mark, against the clock':'Fly til et mål, på tid','Precision landing':'Presisjonslanding','As far as you can':'Så langt du kommer','Free flight':'Friflyging',
  'Your house':'Huset ditt','Shared house':'Delt hus','Write your address':'Skriv inn adressen din','Use my location':'Bruk posisjonen min','Your houses':'Husene dine',
  'Or click any house on the map. Drag to move, scroll to zoom.':'Eller klikk på et hus i byen. Dra for å flytte, rull for å zoome.',
  'This is your house.':'Dette er huset ditt.','Welcome! Somebody built this house.':'Velkommen! Noen har bygget dette huset.',
  'Walk around':'Gå rundt','Next house':'Neste hus','Build my own':'Bygg mitt eget','Show it to everyone':'Vis det til alle','Move in':'Flytt inn',
  'Claim this house':'Gjør krav på huset','Claim with Google':'Gjør krav med Google','Claim with Facebook':'Gjør krav med Facebook',
  'This house is saved in your browser. Log in to claim it and show it to everyone. We keep no name or e-mail.':'Huset er lagret i nettleseren din. Logg inn for å gjøre krav på det og vise det til alle. Vi lagrer verken navn eller e-post.',
  'Claude and other AI agents can build for you. Claim the house above first, and you get an address to give them.':'Claude og andre AI-agenter kan bygge for deg. Gjør krav på huset over først, så får du en adresse du kan gi dem.',
  'Welcome home! Everyone sees your house now.':'Velkommen hjem! Nå ser alle huset ditt.',
  'Share my house':'Del huset mitt','Share this house':'Del dette huset','Link copied. Send it to anyone':'Lenken er kopiert. Send den til hvem du vil','Could not copy. Mark the text and copy it yourself':'Fikk ikke kopiert. Merk teksten og kopier den selv','Copy the link':'Kopier lenke','Stop showing it':'Slutt å vise det','Up to date':'Oppdatert','Show my changes':'Vis endringene mine',
  'Style':'Stil','Floors':'Etasjer','Wall height':'Vegghøyde','Width':'Bredde','Depth':'Dybde','Sideways':'Sideveis','From the street':'Fra gata',
  'Walls':'Vegger','Roof':'Tak','Roof colour':'Takfarge','On the roof':'På taket','Trim and lights':'Listverk og lys','Fence':'Gjerde','Garden':'Hage',
  'Put in the garden':'Sett i hagen','Turn':'Snu','Remove':'Fjern','Bring back the old house':'Tilbake til det gamle huset','Another house':'Et annet hus',
  'Front to another side':'Forside mot en annen kant','Seen at an angle':'Sett på skrå','Seen from above':'Sett ovenfra',
  'Visit your house':'Besøk huset ditt',
  'Play games':'Spill','Co-create':'Bygg byen sammen','Under development':'Under utvikling','Only needed to build a home':'Trengs bare for å bygge hus',
  'Build your own house in Oslo, visit what others have built, or help improve the streets, lines and landmarks.':'Bygg ditt eget hus i Oslo, besøk det andre har laget, eller hjelp til med gater, linjer og landemerker.',
  'Pick a house in the city, shape it, or let an AI build it from photos':'Velg et hus i byen, form det selv, eller la en AI bygge det fra bilder',
  'Walk around the houses that other players have built':'Gå rundt ved husene som andre spillere har bygget',
  'Report a mistake':'Meld en feil','Wrong stop, stuck bus or bad street? Tell us in a short form':'Feil stopp, buss som står fast eller rar gate? Meld fra i et kort skjema',
  'Pick your title':'Velg din tittel','Take care of a part of Oslo, draw a building or fix a small task':'Ta ansvar for en del av Oslo, tegn et bygg eller løs en liten oppgave',
  'Build in the browser or with an AI':'Bygg i nettleseren eller med en AI',
  'Pick and rebuild any house right away without logging in. When you want to claim one free house and show it to everyone, log in with Google – or connect an AI agent over MCP to build from photos.':'Velg og bygg om hvilket som helst hus med én gang uten å logge inn. Når du vil gjøre krav på ett ledig hus og vise det til alle, logger du inn med Google – eller kobler til en AI-agent via MCP for å bygge fra bilder.',
  'Fix the map without code':'Rett kartet uten kode',
  'Stops, bike lanes and streets come from ':'Stopp, sykkelfelt og gater kommer fra ','. Fix a mistake there, or report what looks wrong in the game.':'. Rett en feil der, eller meld fra om det som ser feil ut i spillet.',
  'Contribute on GitHub':'Bidra på GitHub',
  'The game is plain HTML, CSS and JavaScript with no build step. Pick a ':'Spillet er ren HTML, CSS og JavaScript uten byggesteg. Velg en ','good first issue':'liten startoppgave',' or read ':' eller les ','how to help':'hvordan du kan bidra',
  'Log in with Google to build. You can do everything else in the game without it.':'Logg inn med Google for å bygge. Alt annet i spillet kan du gjøre uten.',
  'We keep no name or e-mail. ':'Vi lagrer verken navn eller e-post. ',
  'Ambulance':'Ambulanse','Ten minutes to bring patients to the city\'s five hospitals':'Ti minutter til å få pasienter til byens fem sykehus','Best ambulance shifts':'Beste ambulanseskift',
  'Calls':'Utrykninger','Hide calls':'Skjul liste','Your patient':'Pasienten din','Waiting':'Venter','Late':'For sent','Reverse':'Rygg','Stop here':'Stopp her','ambulance':'ambulanse',
  ': best':': passer best',': suits your patient best':': passer pasienten din best',
  'H  Ullevål hospital':'H  Ullevål sykehus','H  Aker hospital and Legevakten':'H  Aker sykehus og Legevakten','H  Lovisenberg hospital':'H  Lovisenberg sykehus','H  Diakonhjemmet hospital':'H  Diakonhjemmet sykehus',
  'You hit a pedestrian':'Du kjørte på en fotgjenger','You hit a pedestrian.':'Du kjørte på en fotgjenger.',
  'The ambulance drove into deep water and sank':'Ambulansen kjørte i dypt vann og sank','The ambulance drove into deep water and sank.':'Ambulansen kjørte i dypt vann og sank.',
  'Bring as many patients as you can to hospital in time.':'Få så mange pasienter som mulig til sykehus i tide.',
  'You start in the ambulance at Ullevål hospital. The calls are marked on the city map. Stop at the door, wait for the patient to get in, and drive to any of the five hospitals. One patient at a time.':'Du starter i ambulansen ved Ullevål sykehus. Utrykningene er merket på bykartet. Stopp ved døra, vent til pasienten er om bord, og kjør til et av de fem sykehusene. Én pasient om gangen.',
  'Serious cases and time to spare give more points, and the hospital that suits the patient gives 50 extra. The siren is on: traffic pulls over, and you may drive through red lights.':'Alvorlige tilfeller og god tid gir flere poeng, og sykehuset som passer pasienten, gir 50 ekstra. Sirenen er på: Trafikken viker, og du kan kjøre på rødt lys.',
  'Every knock hurts the patient and the ambulance. A wrecked ambulance ends the shift, and so does hitting a pedestrian.':'Hvert støt skader pasienten og ambulansen. Skiftet er over hvis ambulansen blir vrak, eller hvis du kjører på en fotgjenger.',
  'You stay at the wheel. Stop at the door, and the patient gets in':'Du blir sittende bak rattet. Stopp ved døra, så kommer pasienten inn','Loading the addresses':'Laster inn adressene','The addresses did not load. Try again':'Adressene ble ikke lastet inn. Prøv igjen',
  'One minute left of the shift':'Ett minutt igjen av skiftet','The shift ended early':'Skiftet sluttet for tidlig','Too late for full points, but the patient still needs a hospital':'For sent til full pott, men pasienten må fortsatt til sykehus',
  'Stick up to drive, to the sides to steer, down to brake':'Spaken opp for å kjøre, til sidene for å styre, ned for å bremse',
  'The clock is running. Numbers: patients. H: hospitals. Click to set your own waypoints.':'Klokka går. Tall: pasienter, H: sykehus. Klikk for å sette egne veipunkter.',
  // a photo of a building (photo.js)
  'Photo':'Bilde',
  'Photo of a building':'Bilde av et bygg',
  'Take a photo':'Ta et bilde',
  'Pick a photo':'Velg et bilde',
  'Another photo':'Et annet bilde',
  'Your photo':'Bildet ditt',
  'This is the one':'Dette er riktig bygg',
  'Stop':'Stopp',
  'Take it back':'Trekk tilbake',
  'Take a photo of a building in Oslo, and it gets the same colour and front in the game.':'Ta bilde av et bygg i Oslo, så får det samme farge og fasade i spillet.',
  'Log in first, so that nobody can fill the city with nonsense. We keep no name or e-mail.':'Logg inn først, så ingen kan fylle byen med tull. Vi lagrer verken navn eller e-post.',
  'Stand across the street, so that the whole front is in the photo. Daylight without strong shadow works best.':'Stå på andre siden av gata, så hele fasaden kommer med. Dagslys uten sterk skygge er best.',
  'Is the marked building the one in the photo? If not, click the right one.':'Er det merkede bygget det som er på bildet? Hvis ikke, klikk på det riktige.',
  'Click the building in the photo.':'Klikk på bygget som er på bildet.',
  'Click on a building':'Klikk på et bygg',
  'An AI on our own computer reads the photo, and then it is deleted. Where and when it was taken is kept with the building. Other players see neither. ':'En AI på vår egen datamaskin leser bildet, og så slettes det. Hvor og når det ble tatt, lagres sammen med bygget. Andre spillere ser ingen av delene. ',
  'Reading the photo …':'Leser bildet …',
  'Still waiting for the photo to be read. You can keep this open, or try again later.':'Venter fortsatt på at bildet skal bli lest. La dette stå åpent, eller prøv igjen senere.',
  'This is how the building looks now. Is it right?':'Slik ser bygget ut nå. Stemmer det?',
  'Wall colour from the photo':'Veggfarge fra bildet',
  'Front':'Fasade',
  'Timber':'Trehus',
  'Brick or plaster':'Mur eller puss',
  'Shops below':'Butikker nederst',
  'Office':'Kontorbygg',
  'This is how it looked before.':'Slik så det ut før.',
  'Show the old one':'Vis det gamle',
  'Show the new one':'Vis det nye',
  'Use it for everyone':'Bruk det for alle',
  'Do not use it':'Ikke bruk det',
  'Thank you! Everyone sees it like this now.':'Takk! Nå ser alle det slik.',
  'It is as it was before.':'Det er som det var før.',
  'This photo could not be opened. Try another one':'Bildet lot seg ikke åpne. Prøv et annet',
  'This photo could not be used':'Bildet kunne ikke brukes',
  'This photo could not be read':'Bildet kunne ikke leses',
  'There are too many buildings in the photo. Take one of the front alone':'Det er for mange bygg på bildet. Ta et av bare fasaden',
  'There is no building in this photo':'Det er ikke noe bygg på bildet',
  'This photo is taken indoors':'Bildet er tatt innendørs',
  'It is too dark in the photo to see the colour':'Bildet er for mørkt til å se fargen',
  'Nobody was there to read the photo. Try again later':'Ingen var der for å lese bildet. Prøv igjen senere',
  'Replaced by a newer photo':'Erstattet av et nyere bilde',
  'That is enough photos for today':'Det er nok bilder for i dag',
  'Many photos are waiting. Try again later':'Mange bilder venter. Prøv igjen senere',
  'That photo is gone':'Bildet er borte',
  ...CASE
};
const WHAT={'a wall':'en vegg','the tunnel wall':'tunnelveggen','the railing':'rekkverket','a bus':'en buss','a tram':'en trikk','a train':'et tog','a lorry':'en lastebil','a car':'en bil','a bike':'en sykkel','a scooter':'en sparkesykkel'};
const ptsNb=s=>s.replace(/([\d,]+) points?/,(_,n)=>`${n.replace(/,/g,' ')} poeng`);
const P=[
  [/^(\d+) patients? delivered$/,(_,n)=>n==='1'?'1 pasient levert':`${n} pasienter levert`],
  [/^([\d,]+) points?$/,(_,n)=>`${n.replace(/,/g,' ')} poeng`],
  [/^([\d,]+) points? · ambulance (\d+) %(?: · patient (\d+) %)?$/,(_,n,a,p)=>`${n.replace(/,/g,' ')} poeng · ambulanse ${a} %${p?` · pasient ${p} %`:''}`],
  [/^(?:Your best shift ([\d,]+ points?|\d+ kr))?(?: · )?(?:record ([\d,]+ points?|\d+ kr) by (.+))?$/,(all,b,r,w)=>b||r?[b?`Ditt beste skift ${ptsNb(b)}`:'',r?`rekord ${ptsNb(r)} av ${w==='you'?'deg':w}`:''].filter(Boolean).join(' · '):all],
  [/^(Critical|Urgent|Stable)(?:, in hospital within ([\d:.]+)|, too late for full points)(?:\. (\d+) % condition)?$/,(_,s,t,c)=>({Critical:'Kritisk',Urgent:'Haster',Stable:'Stabil'}[s])+(t?`, på sykehus innen ${t}`:', for sent til full pott')+(c?`. Tilstand ${c} %`:'')],
  [/^On board\nBest at (.+): \+(\d+)$/,(_,h,n)=>`Om bord\nBest på ${h}: +${n}`],
  [/^(.+\))\nBest at (.+): \+(\d+)$/,(_,a,h,n)=>`${a}\nBest på ${h}: +${n}`],
  [/^(Too late for full points\. )?\+([\d,]+) points?(, right hospital)?$/,(_,l,n,r)=>(l?'For sent til full pott. ':'')+`+${n.replace(/,/g,' ')} poeng`+(r?', riktig sykehus':'')],
  [/^Best at (.+)$/,(_,h)=>`Best på ${h}`],
  [/^(.+) on board\. Best at (.+)$/,(_,c,h)=>`${CASE[c]||c} om bord. Best på ${h}`],
  [/^(Handing over the patient|The patient is getting in) (●+)$/,(_,s,o)=>(s[0]==='H'?'Overleverer pasienten ':'Pasienten kommer om bord ')+o],
  [/^Another ambulance took the patient in (.+)$/,(_,s)=>`En annen ambulanse tok pasienten i ${s}`],
  [/^(Hard crash|You hit (.+)): (\d+) % damage(, and the patient felt it)?$/,(_,h,w,d,p)=>(w?`Du traff ${WHAT[w]||w}`:'Kraftig krasj')+`: ${d} % skade`+(p?', og pasienten merket det':'')],
  [/^The ambulance is wrecked after a crash into ([^.]+)(\.?)$/,(_,w,dot)=>`Ambulansen ble vrak etter krasj i ${WHAT[w]||w}${dot}`],
  [/^(\d+) patients? brought to hospital(?:, (\d+) of them too late for full points)?\.(?: (New record!))?(?: (Your first shift with points\.|The same as your best\.|([\d,]+ points?) (better than|behind) your best\.))?(?: (Not a scratch on the ambulance\.|The ambulance is (\d+) % damaged\.))?$/,(_,n,late,rec,cmp,pts,dir,dmg,pct)=>(n==='1'?'1 pasient':`${n} pasienter`)+' kjørt til sykehus'+(late?`, ${late} av dem for sent til full pott`:'')+'.'+(rec?' Ny rekord!':'')+(cmp?cmp[0]==='Y'?' Ditt første skift med poeng.':cmp[0]==='T'?' Det samme som bestenoteringen din.':` ${ptsNb(pts)} ${dir==='better than'?'bedre enn':'bak'} bestenoteringen din.`:'')+(dmg?pct?` Ambulansen fikk ${pct} % skade.`:' Ikke en skramme på ambulansen.':'')],
  [/^(.+), ([^,]+), to (.+)$/,(all,c,a,h)=>CASE[c]?`${CASE[c]}, ${a}, til ${h}`:all],
  [/^Visit a shared house \((\d+)\)$/,(_,n)=>`Besøk et delt hus (${n})`],
  [/^Visit a shared house$/,()=>'Besøk et delt hus'],
  [/^Your house: (.+)$/,(_,a)=>`Ditt hus: ${a}`],
  [/^Shared house$/,()=>'Delt hus'],
  [/^(\d+) other players? (?:is|are) in the city now$/,(_,n)=>n==='1'?'1 annen spiller er i byen nå':`${n} andre spillere er i byen nå`],
  [/^Continue race from leg (\d+)$/,(_,n)=>`Fortsett løpet fra etappe ${n}`],
  [/^Leg (\d+) of 10$/,(_,n)=>`Etappe ${n} av 10`],
  [/^Leg (\d+), single race$/,(_,n)=>`Etappe ${n}, enkeltløp`],
  [/^Leg (\d+) complete$/,(_,n)=>`Etappe ${n} fullført`],
  [/^All ten legs complete$/,()=>'Alle ti etapper fullført'],
  [/^Leg (\d+)( of 10)? to (.+)$/,(_,n,all,b)=>`Etappe ${n}${all?' av 10':''} til ${pl(b)}`],
  [/^Next leg: (.+)$/,(_,b)=>`Neste etappe: ${pl(b)}`],
  [/^Finish: (.+)$/,(_,b)=>`Mål: ${pl(b)}`],
  [/^Start: (.+)$/,(_,a)=>`Start: ${pl(a)}`],
  [/^Land here: (.+)$/,(_,b)=>`Land her: ${pl(b)}`],
  [/^To (.+)$/,(_,b)=>`Til ${pl(b)}`],
  // before the next one, which takes everything with "at"
  [/^Up the stairs at (.+)$/,(_,a)=>`Opp trappa på ${a}`],
  [/^Out of the station at (.+)$/,(_,a)=>`Ut fra stasjonen på ${a}`],
  [/^Train  (.+)$/,(_,a)=>`Tog  ${a}`],
  [/^(.+) at (.+)$/,(all,m,st)=>/^(Metro|Train|Tram|Bus|Ferry)( and (Metro|Train|Tram|Bus|Ferry))*$/.test(m)?m.replace(/Metro/g,'T-bane').replace(/Train/g,'Tog').replace(/Tram/g,'Trikk').replace(/Bus/g,'Buss').replace(/Ferry/g,'Båt').replace(/ and /g,' og ')+` på ${st}`:all],
  [/^Leaves in (.+)$/,(_,t)=>`Går om ${t}`],
  [/^Leaves (.+) in (.+)$/,(_,a,t)=>`Går fra ${a} om ${t}`],
  [/^km\/h · (.+)$/,(_,m)=>'km/t · '+m.replace('on foot','til fots').replace('city bike','bysykkel').replace('e-scooter','elsparkesykkel').replace('city bus','buss').replace('bus','buss').replace('tram','trikk').replace('train','tog').replace('metro','T-bane').replace('ferry','båt').replace('ambulance','ambulanse').replace('paraglider','paraglider').replace('helicopter','helikopter').replace('sedan','bil').replace('suv','SUV').replace('van','varebil').replace('taxi','drosje').replace('lorry','lastebil')],
  [/^(\d+) deliver(?:y|ies)(\. )?(.*)$/,(_,n,dot,rest)=>(n==='1'?'1 levering':`${n} leveringer`)+(dot||'')+(rest||'')],
  [/^(.+) earned · (\d+) of 3 in the box$/,(_,kr,n)=>`${kr} tjent · ${n} av 3 i kassa`],
  [/^(.+) (m|km) from its own pad$/,(_,n,e)=>`${n.replace('.',',')} ${e} fra egen plass`],
  [/^(\d+) m up$/,(_,m)=>`${m} m opp`],
  [/^No waypoints set\.$/,()=>'Ingen veipunkter satt.'],
  [/^(\d+) waypoints? set\.$/,(_,n)=>n==='1'?'1 veipunkt satt.':`${n} veipunkter satt.`],
  [/^Route · (.+)$/,(_,d)=>`Rute · ${d}`],
  [/^Destination · (.+)$/,(_,d)=>`Mål · ${d}`],
  [/^(.+) · (\d+(?:\.\d+)? (?:m|km))$/,(all,n,d)=>`${pl(n)} · ${d}`],
  [/^Light: (day|evening|night|now)$/,(_,l)=>'Lys: '+({day:'dag',evening:'kveld',night:'natt',now:'nå'}[l]||l)],
  [/^Live sun in Oslo: (\d\d:\d\d) \((-?\d+)°\)$/,(_,t,a)=>`Sol nå i Oslo: ${t} (${a}°)`],
  [/^(.+) to (.+)$/,(all,a,b)=>/^(Holmenkollen|Grefsenkollen|Stortinget|The |the |Frogner|Aker|Oslo|Majorstuen|Nydalen|Ullevaal|Tøyen|Jernbanetorget|Youngstorget|Carl|Alexander|Grønland|Solli|Bislett|St\.|Olaf|Botanical|Ekeberg|Munch|Opera|Royal|City Hall|National)/.test(a)?`${pl(a)} til ${pl(b)}`:all],
];
function trNb(s){
  if(typeof s!=='string'||!s)return s;
  if(D[s])return D[s];const tr=s.trim();if(tr&&D[tr])return s.replace(tr,D[tr]);
  for(const[re,fn]of P)if(re.test(tr))return s.replace(tr,tr.replace(re,fn));
  return s}
const t=s=>lang==='nb'?trNb(s):s;

let busy=false;
const skip=el=>!el||el.tagName==='SCRIPT'||el.tagName==='STYLE'||el.tagName==='KBD'||el.id==='nameNow'||el.id==='street'||el.classList?.contains('bai');
function walk(root){
  if(!root)return;
  if(root.nodeType===3){const p=root.parentElement;if(!p||skip(p))return;const cur=root.nodeValue;
    if(lang==='nb'){const base=root._en!==undefined&&trNb(root._en)===cur?root._en:(root._en=cur),nx=trNb(base);if(nx!==cur)root.nodeValue=nx}
    else if(root._en!==undefined&&cur===trNb(root._en)&&cur!==root._en){root.nodeValue=root._en}return}
  if(root.nodeType!==1||skip(root))return;
  for(const a of['placeholder','aria-label','title'])if(root.hasAttribute(a)){const cur=root.getAttribute(a),k='_en_'+a;
    if(lang==='nb'){const base=root[k]!==undefined&&trNb(root[k])===cur?root[k]:(root[k]=cur),nx=trNb(base);if(nx!==cur)root.setAttribute(a,nx)}
    else if(root[k]!==undefined&&cur!==root[k])root.setAttribute(a,root[k])}
  for(let c=root.firstChild;c;c=c.nextSibling)walk(c)}

function apply(){
  busy=true;document.documentElement.lang=lang==='nb'?'nb':'en';
  const b=$('bLang');if(b)b.textContent=lang==='nb'?'English':'Norsk';
  walk(document.body);if(typeof Sound!=='undefined')Sound.ui();busy=false}

function set(l){lang=l==='nb'?'nb':'en';try{localStorage.setItem('oslo-lang',lang)}catch(e){}apply();if(self.OSLO?.st?.map)self.OSLO.mapDraw()}
const toggle=()=>set(lang==='nb'?'en':'nb');
if($('bLang'))$('bLang').onclick=toggle;
new MutationObserver(M=>{if(busy||lang!=='nb')return;busy=true;for(const m of M){if(m.type==='characterData')walk(m.target);else for(const n of m.addedNodes)walk(n)}busy=false}).observe(document.body,{subtree:true,childList:true,characterData:true});
self.OSLO_LANG={get lang(){return lang},set,toggle,t};
apply()})();
