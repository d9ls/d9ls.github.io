# aftn.se

Landningssidan för Akademin för tillämpad nyfikenhet. Vanliga webbfiler, inget behöver byggas.

Projekten står i listan `AREAS` i `index.html`. En rad per projekt: namn, en mening, läge, adress och eventuell länk till koden. Adressen `komposit` blir `https://aftn.se/komposit/`.

Länkarna för att stötta står i `GIFTS`, högst upp i skriptet: kaffekoppen för privatpersoner och kistan för skolor och företag.

Repot ska heta `d9ls.github.io`. Då hamnar andra repon med GitHub Pages påslaget på `https://aftn.se/reponamn/`.

## Efter varje ändring

Kör `python3 seo/bygg.py`. Det skriver rubriker, beskrivningar och delningstaggar i alla sidor (tabellen finns i `seo/sidor.txt`), bygger de engelska sidorna i `en/` och gör `sitemap.xml`. Nya sidor som saknas i tabellen skrivs ut som en påminnelse.

## Besöksstatistik

`matare.js` räknar besök utan kakor och skickar till aftn.goatcounter.com. Den läggs in på alla sidor av `seo/bygg.py`. Egna händelser: `window.matare?.('Namn på händelsen')`.

## Utseende
Alla sidor delar trä, papper, mässing och typsnittet IM Fell English, som ligger i `typsnitt/` (licens: OFL). Undantag: kortens siffror i patiensen och måtten i skrivbordsplaneraren har raka siffror så att de inte kan misstas.
