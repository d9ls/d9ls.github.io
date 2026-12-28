# Skrivbordsplanerare

Statisk webbsida. Den behöver ingen server, databas eller byggprocess.

## Lägg upp på GitHub Pages

1. Lägg hela mappen `skrivbord` i det repo som publicerar din webbplats.
2. Checka in och pusha. Sidan hamnar på `https://din-domän/skrivbord/`.

Alla sökvägar är relativa, så mappen kan byta namn eller ligga var som helst.

## Prova lokalt

Kör `python3 -m http.server` i mappen och öppna `http://localhost:8000`. Öppnar du `index.html` direkt som fil fungerar inte urklippningen av foton.

## AI-koppling

Besökaren väljer tjänst under Prylar, AI-koppling:

- Claude, med nyckel från Claude Console
- OpenAI, med nyckel från OpenAI
- Lokal AI eller annan tjänst med OpenAI-kompatibel adress, till exempel Ollama

Anropen går direkt från besökarens webbläsare till tjänsten. Webbplatsen tar aldrig emot nyckeln. Lägg aldrig in en egen nyckel i filerna, för då kan alla läsa den.

Nyckeln finns bara i minnet tills sidan stängs, om besökaren inte väljer att webbläsaren ska komma ihåg den. Då sparas den i klartext i webbläsaren, och andra sidor på samma domän kan läsa den.

### Ollama

Ollama måste tillåta sidans adress. Sätt miljövariabeln `OLLAMA_ORIGINS` till till exempel `https://aftn.se` och starta om Ollama. Välj en modell som kan läsa bilder. Safari kan blockera anrop från en https-sida till localhost. Prova då Chrome eller Firefox.

## Komponenter från andra

- three.js 0.147 (MIT)
- ONNX Runtime Web 1.17.3 (MIT)
- U²-Net, modellen u2netp (Apache 2.0)
- Familjen Grotesk (SIL Open Font License)
