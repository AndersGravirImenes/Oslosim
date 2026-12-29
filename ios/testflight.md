# TestFlight

Texts to paste into App Store Connect, and what to do in which order. Contact name, phone and e-mail are not kept here: the project is public. Write them straight into App Store Connect.

## Order

1. **Apple login.** Under Certificates, Identifiers & Profiles:
   - App ID `no.oslosim.app`: turn on Sign in with Apple, as primary App ID.
   - Services ID `no.oslosim.login`: turn on Sign in with Apple and press Configure. Primary App ID `no.oslosim.app`, domain `hus.oslosim.no`, return URL `https://hus.oslosim.no/login/apple/svar`.
   - A key with Sign in with Apple for the same App ID. The `.p8` file can be downloaded only once. Keep its name.
   - `SERVER=user@host TEAM=<Team ID> bash server/node/apple-nokler.sh`. The button for Apple shows up in the game by itself. Log in, and delete the account again, before anyone else gets the app.
2. **The app** in App Store Connect: New App, iOS, name `Oslo Simulator` (or `Oslo Sim` if it is taken), language Norwegian, bundle ID `no.oslosim.app`, SKU `oslosim`.
3. **The build.** In Xcode: the paid team under Signing, Any iOS Device, Product → Archive, Distribute App → TestFlight. Raise `CURRENT_PROJECT_VERSION` for every upload.
4. **Internal testers** first: people with access in App Store Connect, no review. Try the list under "What to test" on a real phone.
5. **External testers**: make a group, add the build, fill in the texts below. Apple reviews the first build of a version. Then turn on the public link. A build lasts 90 days.

## Beta app description

**Norsk**

> Hele Oslo i riktig målestokk, med gater, bakker og bygg. Gå, sykle, kjør eller ta trikken, T-banen og båten dit du vil. Kjør kappløp mot dine egne og andres tider, eller bygg ditt eget hus og vis det til alle.
>
> Hele byen ligger i appen, så du kan spille uten nett. Du trenger ingen konto. Innlogging brukes bare til å vise huset ditt til andre og til å sende bilder av bygg.
>
> Kart fra OpenStreetMap og Kartverket.

**English**

> All of Oslo at its real size, with streets, hills and buildings. Walk, cycle, drive or take the tram, the metro and the boat wherever you like. Race against your own times and those of others, or build your own house and show it to everyone.
>
> The whole city is in the app, so you can play without a network. You need no account. Log-in is only for showing your house to others and for sending photos of buildings.
>
> Maps from OpenStreetMap and Kartverket.

## What to test

**Norsk**

> - Starter byen, og går det jevnt på telefonen din? Skriv hvilken modell du har.
> - Gå, sykle, kjør og ta trikken noen stopp.
> - Bygg et hus, logg inn og vis det til andre. Kommer du tilbake til spillet etter innloggingen?
> - Ta et bilde av et bygg. Spør appen om kamera og posisjon, og foreslår den riktig bygg?
> - Slett kontoen din fra startsiden. Er huset borte?
> - Slå av nettet og start appen på nytt.
>
> Appen henter nye spillfiler fra oslosim.no og bruker dem neste gang du starter den.

**English**

> - Does the city start, and does it run smoothly on your phone? Tell us which model you have.
> - Walk, cycle, drive and take the tram a few stops.
> - Build a house, log in and show it to others. Do you come back to the game after the log-in?
> - Take a photo of a building. Does the app ask for the camera and your position, and suggest the right building?
> - Delete your account from the start page. Is the house gone?
> - Turn off the network and start the app again.
>
> The app fetches new game files from oslosim.no and uses them the next time you start it.

## Notes for the review

> The game needs no account. Type any name on the start page and press the yellow button to play.
>
> Log-in with Google or Apple is only for showing a house to other players and for sending a photo of a building. Any Google or Apple account works, and we ask only for its ID, not name or e-mail. "Delete my account" is on the start page and in the builder, and removes everything stored for the account.
>
> Players accept the rules before anything is shared. They can report a shared house in the builder and hide it, and hide another player under "Hide players" on the start page.
>
> The camera is used to take a photo of a building, so that it gets the right colour in the game. The position is used to show where you are and to find the building in the photo. Both are asked for when the player chooses them.
>
> The app has the whole game with it. It fetches changed game files (HTML, JavaScript and map data) from our own site, oslosim.no, to be shown in the web view. They do not change what the app is for.

- Feedback e-mail and contact: write them in App Store Connect
- Privacy policy: `https://oslosim.no/privacy.html`
- Website: `https://oslosim.no`

## App privacy

The same answers as `OsloSim/PrivacyInfo.xcprivacy`. No tracking. All of it is linked to the user and used only for app functionality:

| Apple's type | What it is |
|---|---|
| User ID | the player name, a hash of the account ID and of the random key |
| Gameplay Content | results, routes and shared houses |
| Photos or Videos | photos of buildings, deleted when read and after 30 minutes at the latest |
| Precise Location | where a photo of a building was taken |

## Before the App Store

TestFlight comes first. The App Store also asks for:

- Apple login beside Google (guideline 4.8), and deleting the account in the app (5.1.1). Both are written.
- For what players share (1.2): a filter, a way to report, a way to block a player, and contact information. Rules, hiding a player or a house, and reporting a house are there. A name is reported on GitHub, not in the app. Contact information is the GitHub page.
- Screenshots for iPhone and iPad, and an age rating.
