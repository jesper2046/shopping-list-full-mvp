# PWA för iPhone-hemskärmen – implementationsplan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task when the user explicitly asks for implementation.

**Goal:** Göra The List installerbar på iPhone-hemskärmen med helskärm, säkra marginaler och fungerande offline-start utan att bygga en separat native-app.

**Architecture:** Använd Vite-PWA med ett webbmanifest, PNG-ikoner och en genererad service worker för app-skalet. Behåll IndexedDB och den befintliga synkkön för varor; privata API-svar och tokens ska inte cachas av service workern.

**Tech Stack:** React, TypeScript, Vite, `vite-plugin-pwa`/Workbox, Playwright och en stabil HTTPS-miljö.

---

## Nuläge och begränsningar

- `frontend/index.html` har ett SVG-favikon och en `apple-touch-icon` som pekar på SVG. För iPhone ska en PNG på 180×180 användas.
- Det finns ingen `frontend/public/`, inget webbmanifest och ingen service worker.
- Appen har redan mörkt tema, mobilanpassade vyer och IndexedDB/synkkö för varor.
- Vald lista och vy återställs efter omladdning. Auth återställning skiljer nätverksfel från 401/403.
- En helt offline omladdning fungerar inte i nuläget eftersom app-skalet inte cachas.
- En permanent HTTPS-adress krävs för en tillförlitlig installation. En tillfällig Cloudflare-tunnel är inte lämplig som slutlig appadress.

## Önskat resultat för användaren

1. Användaren öppnar appen i Safari på iPhone.
2. Väljer Dela → Lägg till på hemskärmen.
3. Appen öppnas från en egen ikon i standalone-läge utan webbläsarens adressfält.
4. Header och lägg-till-kontroller ligger innanför iPhone:s säkra områden.
5. Appen kan starta offline och visar redan synkroniserade/lokalt sparade varor.
6. Offlineändringar synkas när nätverket kommer tillbaka.
7. Uppdateringar erbjuds utan att avbryta pågående redigering.

## Implementation som inte ingår

- Ingen native iOS-app, App Store-publicering eller native-wrapper.
- Inga pushnotiser. De är ett separat arbete och får inte förväxlas med befintliga notiser i appen.
- Ingen automatisk tvångsuppdatering under pågående formulärredigering.
- Ingen caching av privata API-svar, Authorization-headers eller sessions i Cache Storage.

## Filplan

Skapa vid implementation:

- `frontend/public/icons/apple-touch-icon.png` – 180×180.
- `frontend/public/icons/icon-192.png` – 192×192.
- `frontend/public/icons/icon-512.png` – 512×512.
- `frontend/public/icons/icon-maskable-512.png` – 512×512 med säker marginal.
- `frontend/src/components/UpdatePrompt.tsx` – svensk uppdateringsruta.
- `frontend/src/pwa.ts` – registrering av service worker och uppdateringscallback.
- `frontend/tests/pwa.spec.ts` – manifest, ikoner, standalone-metadata och cache-regler.
- `frontend/tests/pwa-offline.spec.ts` – produktionsbygge, offline-start och lokal vara.

Ändra vid implementation:

- `frontend/package.json` – lägg till `vite-plugin-pwa` och relevanta test-/preview-kommandon.
- `frontend/vite.config.ts` – manifest och Workbox-konfiguration.
- `frontend/index.html` – PNG-ikon, iOS-metadata och `viewport-fit=cover`.
- `frontend/src/main.tsx` – initiera PWA-registreringen utan att blockera React.
- `frontend/src/App.tsx` eller `Layout.tsx` – visa `UpdatePrompt` när en ny version väntar.
- `frontend/src/index.css` samt endast nödvändiga layoutkomponenter – safe-area-marginaler.
- `README.md` och `DEPLOY.md` – installation, HTTPS och produktionskrav.

## Manifest och ikoner

Manifestet ska innehålla:

- `name`: ”The List”.
- `short_name`: ”The List” tills ett annat visningsnamn beslutas.
- `lang`: `sv`.
- `id`, `start_url` och `scope`: `/`.
- `display`: `standalone`.
- `background_color` och `theme_color`: `#0a0a0a` för att matcha appens mörka yta.
- Ikoner: 192, 512, maskable 512 och dokumenterat syfte för varje variant.

Skapa riktiga PNG-resurser med samma motiv och god kontrast. Maskable-ikonen ska ha motivet inom den säkra centrala ytan så att det inte beskärs på Android.

## iPhone-metadata och appkänsla

Uppdatera `frontend/index.html` med:

- `viewport-fit=cover` i befintlig viewport-tagg.
- `apple-mobile-web-app-capable` med värdet `yes`.
- `apple-mobile-web-app-title` med appens namn.
- `apple-mobile-web-app-status-bar-style` med `black-translucent` om det verifieras visuellt mot den mörka headern.
- `apple-touch-icon` som pekar på `/icons/apple-touch-icon.png`.
- Samma `theme_color` som manifestet.

Använd `env(safe-area-inset-top)` för relevanta headers och behåll/förbättra `env(safe-area-inset-bottom)` i fasta bottom-kontroller. Gör inga breda layoutändringar utanför detta behov.

## Service worker och cache-strategi

Använd `vite-plugin-pwa` med uppdateringsläge som kräver användarbekräftelse, exempelvis `registerType: 'prompt'`.

- Precacha endast byggda app-resurser och ikoner som behövs för app-skalet.
- Använd `index.html` som navigation fallback för appens sidor.
- Exkludera `/api/` från navigation fallback och sätt inga cache-handlers som lagrar privata API-svar.
- Behåll IndexedDB som källa för lokala varor och synkkön för offlineändringar.
- Förlita dig inte på service workern för autentisering; nuvarande regel att endast 401/403 loggar ut ska gälla.
- Visa ”En ny version finns” med knapparna ”Uppdatera” och ”Inte nu”. Aktivera den nya service workern först efter användarens val.
- Registrera inte service workern på ett sätt som stör Vite-HMR under vanlig utveckling. Verifiera den främst via produktionsbygge/preview.

## TDD-uppgifter

### Uppgift 1: Manifest och installationsmetadata

1. Skriv `frontend/tests/pwa.spec.ts` med kontroller av manifestlänk, standalone-läge, ikonernas URL:er, PNG-format och iPhone-metadata.
2. Kör `npx playwright test tests/pwa.spec.ts --project=chromium` från `frontend/`; förväntat FAIL eftersom manifest och resurser saknas.
3. Lägg till riktiga ikoner, manifestkonfiguration och HTML-metadata.
4. Kör om testet; förväntat PASS.
5. Öppna ikonernas URL:er och verifiera deras faktiska dimensioner, inte bara HTTP 200.

### Uppgift 2: Säkra områden på iPhone

1. Lägg till Playwright-kontroller för top- och bottom-padding i de fasta ytorna som berörs.
2. Kör relevanta mobiltester och dokumentera vilka som misslyckas före ändringen.
3. Implementera endast nödvändiga safe-area-justeringar.
4. Kör `profile-modal`, `landing-delete`, `user-flow` och `collaboration` på `mobile-chrome`.
5. Verifiera slutligen visuellt på fysisk iPhone; emulering fångar inte alla iOS-detaljer.

### Uppgift 3: Offline app-skal i produktionsbygge

1. Skriv `frontend/tests/pwa-offline.spec.ts` mot `vite preview`, inte Vite dev-server.
2. Testflöde: logga in, öppna en lista, vänta på service worker, skapa/läs en lokal vara, sätt browser context offline och ladda om.
3. Förväntat före implementation: `ERR_INTERNET_DISCONNECTED` eller att app-skalet inte kan laddas.
4. Implementera service worker och app-shell-cache.
5. Förväntat efter implementation: sidan laddas, användaren stannar i samma lista och den lokala varan visas.
6. Återställ nätverket och kontrollera att offlineflöde/synk fortfarande fungerar.

Kör med en separat preview-port, exempelvis 4173, så att testerna inte förväxlar dev-serverns service worker med produktionsbygget.

### Uppgift 4: Cache-säkerhet och uppdateringsprompt

1. Testa att Cache Storage inte innehåller `/api/` eller tokenvärden.
2. Testa att en väntande uppdatering visar den svenska prompten och att ”Inte nu” stänger den utan reload.
3. Testa att ”Uppdatera” aktiverar den nya versionen först efter bekräftelse.
4. Kör hela PWA-sviten samt befintliga auth-, offline-, online-connection- och collaboration-tester.
5. Kör `npx tsc --noEmit` och `npm run build`; separera nya fel från redan dokumenterade projektfel.

### Uppgift 5: Dokumentation och verklig iPhone-verifiering

1. Dokumentera HTTPS-krav och installationsstegen i `README.md`.
2. Dokumentera cache-/uppdateringsstrategi och hur gamla klientresurser rensas vid behov.
3. Installera via Safari på fysisk iPhone.
4. Verifiera kallstart online, kallstart offline, offline-tillägg, återanslutning/synk, bestående inloggning, orientering och tangentbord.
5. Verifiera att en ny version kan installeras utan förlorade lokala ändringar.

## Risker och beslut

- **HTTPS/domän:** Slutlig stabil URL måste väljas innan installation kan rekommenderas för användare.
- **Ikon och namn:** Slutligt motiv och om visningsnamnet ska vara ”The List” eller ”Listan” behöver bekräftas.
- **iOS-version:** Bestäm äldsta iOS-version som ska stödjas; detaljer kring PWA och Web Push skiljer sig mellan versioner.
- **Uppdateringar:** Felaktig cache-uppdatering kan ge blandade versioner av JS/CSS. Använd pluginens versionshantering och testa uppgraderingen.
- **Data skydd:** Cachea aldrig privata API-svar för att lösa offline; behåll den avgränsade IndexedDB-modellen.
- **Snabbtunnel:** En temporär tunnel kan användas för tekniska tester men inte som permanent installationsadress.

## Definition av klar

- Manifest och samtliga ikoner valideras och servas över HTTPS.
- Appen kan installeras från Safari och startar i standalone-läge.
- Ingen UI täcks av iPhone:s statusområde eller hemmindikator.
- En offline omladdning öppnar app-skalet och visar lokala varor i senast valda lista.
- Offlineändringar synkas utan dubbletter efter återanslutning.
- API-svar och tokens finns inte i Cache Storage.
- Uppdatering kräver användarbekräftelse och stör inte pågående redigering.
- Relevanta Playwright-sviter passerar på desktop och mobil, och installationsflödet är verifierat på fysisk iPhone.
