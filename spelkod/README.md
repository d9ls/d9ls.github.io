# Sällskapsspelen på aftn.se

En skärm är bordet, mobilerna är händerna. Allt körs i webbläsaren, direkt mellan enheterna.

## Bygga

    npm install
    npm run build   # skriver färdiga sidor till /fia, /plump och så vidare i repots rot
    npm test        # spelar tusentals partier och kontrollerar reglerna

Ändra i `src/`, aldrig i de färdiga sidorna. De skrivs över vid nästa bygge.

## Hur det hänger ihop

- `net.js` ansluter enheterna (PeerJS, WebRTC). `rum.js` sköter startsida, lobby, värd och spelare för alla spel utom fia, som har sin egen variant.
- Varje spel har en regelfil utan skärm och nätverk: `engine.js` (fia), `plump.js`, `vandtia.js`, `yatzy.js`, `skepp.js`, `poker.js`, `skitgubbe.js`, `gasspelet.js`. Reglerna körs bara hos värden. `view(S, plats)` bestämmer vad en spelare får veta, så inget hemligt skickas till fel mobil.
- `bord.js` har pjäser, tärning och ljud. `bordet.js` är det runda kortbordet, `kortlek.js` korten och `skrivbord.js` bakgrunden.

## Lägga till ett spel

1. Skriv en regelfil med `create, addPlayer, start, act, view, pending, think, time, max`.
2. Skriv en sida med `scen` (stora skärmen) och `hand` (mobilen) och anropa `Rum({...})`.
3. Lägg till sidan i `SIDOR` och delarna i `DELAR` i `build.js`, och ett uppslag i `samling.html`.
4. Lägg till sidan i `seo/sidor.txt` och i `KALLOR` i `seo/bygg.py`, och kör `python3 seo/bygg.py` efter bygget.

## Spela på bara mobiler

En mobil kan vara både bord och spelare. Lägg en knapp med id `nyttmed` på startsidan, visa hela spelet i `hand`, och ge `Rum` funktionen `panel(v, api)` för knapparna som annars finns på stora skärmen. Gåsspelet är förebilden. `giltig(v)` där visar också hur en mobil kontrollerar allt som kommer från värden.

## Brädspel med samma skal

`grund.js` har platser, turer, vyer och kontrollen av det som kommer från värden. `bradspel.js` har stora skärmen, mobilen och zoomen för spel där alla ser samma bräde: luffarschack, fyra i rad och kinaschack. Ett nytt spel behöver regler (`start`, `act`, `think`, `view`, `giltig`, `time`) och en klass som ritar brädet. Vändåtta använder grunden men har egen hand. `test/nya.js` spelar tusentals partier mellan datorspelare.
