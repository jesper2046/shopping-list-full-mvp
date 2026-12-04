# E-postinbjudningar och notiser – implementationsplan

> Planläge: ingen appkod ska ändras som en del av detta dokument.

## Mål

Delning ska fungera med användarnamn eller e-post:

- En befintlig användare får liståtkomst direkt, som i nuläget, och en notis i appen om vilken lista som delats och av vem.
- En e-postadress utan kopplat konto får ett e-postmeddelande med en säker, tidsbegränsad inbjudningslänk. Efter registrering eller inloggning med samma e-post kan personen acceptera inbjudan och få liståtkomst.
- Endast listans ägare får bjuda in. Inbjudningar ska vara idempotenta, spårbara och säkra mot vanliga missbruk.

## Verifierad nulägesbild

- `frontend/src/components/ShareModal.tsx` accepterar endast användarnamn.
- `frontend/src/api/lists.ts` skickar `POST /api/lists/:id/invite` med `{ username }`.
- `backend/src/index.ts:399-426` slår upp användarnamnet och skapar direkt en rad i `list_members`. Okänd användare ger 404.
- Invite kontrollerar `hasListAccess`, inte strikt ägarskap. Detta ska ändras till owner-only.
- `infrastructure/migrations/001_init.sql` har `users`, `lists`, `list_items`, `list_members` och `sessions`, men ingen invitations- eller notistabell.
- `users.email` är inte unikt. Det måste hanteras innan e-post kan identifiera ett konto säkert.
- Backend använder Express, PostgreSQL och Umzug. Mailbibliotek, mailserver och backendtestramverk saknas.
- Ingen produktionsleverantör för e-post eller extern notisinfrastruktur får antas finnas.

## Rekommenderad arkitektur

Behåll direktåtkomst för befintliga användare för att inte ändra nuvarande delningsbeteende mer än nödvändigt. Skapa en notis i samma databastransaktion som medlemskapet.

För okänd e-post används en pending invitation. Länken innehåller en slumpmässig token, men databasen lagrar endast tokenns SHA-256-hash. Efter inloggning/registrering verifierar accept-endpointen att kontots normaliserade e-post matchar inbjudan.

E-post skickas efter att inbjudan har committats. Ett misslyckat utskick får inte lämna en halvskapad inbjudan i databasen; inbjudan finns kvar och kan skickas om. Enkel SMTP-leverans räcker i MVP:n. En persistent jobb kö med retry är en senare förbättring om krav på leveranssäkerhet ökar.

## Datamodell

Skapa `infrastructure/migrations/003_invitations_and_notifications.sql`.

### `list_invitations`

- `id BIGSERIAL PRIMARY KEY`
- `list_id INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE`
- `email TEXT NOT NULL` – normaliseras med trim och lowercase
- `token_hash TEXT NOT NULL UNIQUE`
- `invited_by INTEGER NOT NULL REFERENCES users(id)`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `expires_at TIMESTAMPTZ NOT NULL`
- `accepted_at TIMESTAMPTZ`
- `accepted_by INTEGER REFERENCES users(id)`
- `revoked_at TIMESTAMPTZ`
- `email_sent_at TIMESTAMPTZ`
- `last_email_error TEXT`

Index på `list_id`, `email` och `expires_at`. Lägg till ett partial unique index för en aktiv inbjudan per `(list_id, email)` när `accepted_at` och `revoked_at` är NULL.

### `notifications`

- `id BIGSERIAL PRIMARY KEY`
- `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `type TEXT NOT NULL` – initialt `list_shared`
- `list_id INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE`
- `actor_id INTEGER NOT NULL REFERENCES users(id)`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `read_at TIMESTAMPTZ`

Index på `(user_id, created_at)` och ett partial index på `user_id` när `read_at` är NULL.

### E-postunikhet

Innan ett unique index läggs på `LOWER(email)` ska en migrationsförberedande kontroll dokumenteras och köras: hitta dubbletter och avgör hur befintliga konton ska slås samman eller korrigeras. Lägg inte blint ett index som stoppar start mot en produktionsdatabas. Efter datatvätt: skapa unikt index på `LOWER(email)`.

## API-kontrakt

### `POST /api/lists/:id/invite`

Auth krävs och användaren måste äga listan. Body: `{ "identifier": "anna" }` eller `{ "identifier": "anna@example.com" }`.

- Validera och normalisera input. E-post måste ha giltigt format; användarnamn behåller nuvarande regler.
- Befintlig användare: skapa `list_members` med `ON CONFLICT DO NOTHING` och skapa notis endast om medlemskapet faktiskt var nytt.
- Okänd e-post: skapa/återanvänd aktiv inbjudan, rotera token vid återutskick och skicka e-post.
- Okänd identifierare som varken är giltig e-post eller användarnamn: 400.
- Returnera ett avsiktligt generiskt svar, exempelvis `{ "ok": true }`, och låt UI visa ”Inbjudan hanterad”. Det minskar kontenumerering.

### `POST /api/invitations/accept`

Auth krävs. Body: `{ "token": "<token från länken>" }`.

- Hasha token och sök aktiv inbjudan.
- Kontrollera att den inte är accepterad, återkallad eller utgången.
- Kontrollera att inloggat kontos normaliserade e-post matchar inbjudan.
- I en transaktion: skapa medlemskap idempotent, markera inbjudan accepterad och skapa en notis om den nya åtkomsten.
- Returnera `{ "listId": 123 }` för navigering till listan.

### Notiser

- `GET /api/notifications` – endast inloggad användares notiser; returnera `notifications` och `unreadCount` samt lista/aktör.
- `POST /api/notifications/:id/read` – idempotent; användaren måste äga notisen, annars 404.
- Ingen websocket behövs i MVP:n. Hämta tyst var 30:e sekund och när fliken blir synlig.

## E-post och miljökonfiguration

**Beslut:** AWS SES via SMTP med `nodemailer`. Samma kod fungerar lokalt (Mailpit) och i produktion (AWS SES SMTP-endpoint). Inget hårdkopplat SDK-bibliotek krävs.

Använd `nodemailer` bakom ett litet `Mailer`-interface så providern kan bytas utan att affärslogiken ändras.

Lokal utveckling: lägg Mailpit i `docker-compose.yml` med SMTP på 1025 och webb-UI/API på 8025. Mailpit fångar all lokal e-post utan externa mottagare.

Dokumentera, men fyll aldrig i hemliga värden i repot:

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`
- `SMTP_USER`, `SMTP_PASS` – endast där providern kräver dem
- `MAIL_FROM`
- `APP_BASE_URL`
- `INVITE_TTL_HOURS` – rekommenderat default 72

**Produktionskonfiguration (AWS SES):**
- `SMTP_HOST=email-smtp.<region>.amazonaws.com` (t.ex. `eu-north-1`)
- `SMTP_PORT=587`
- `SMTP_SECURE=false` (STARTTLS)
- `SMTP_USER` / `SMTP_PASS` = SES SMTP-credentials (skapas i AWS SES-konsolen)
- `MAIL_FROM=noreply@din-verifierade-domän.se`

**AWS Free Tier:** 62 000 e-post/månad gratis **om skickas från EC2** (annars 1 000/månad första 12 mån). Kräver verifierad domän och "Production access" för att skicka till icke-verifierade mottagare (gratis ansökan i SES-konsolen, 1–2 dagar).

## Frontendflöde

- Ändra `ShareModal.tsx` till fältet ”Användarnamn eller e-post”. Behåll svenska statusmeddelanden och tydliga loading-/fel­tillstånd.
- Ändra `frontend/src/api/lists.ts` till det nya `identifier`-kontraktet.
- Länkformat: `${APP_BASE_URL}/?invite=<url-säker token>`. Det fungerar utan att införa en router.
- Spara en pending invite-token i `sessionStorage` medan användaren loggar in eller registrerar sig. Efter autentisering anropas accept-endpointen, token rensas och vald lista öppnas.
- Skapa `frontend/src/api/invitations.ts` och `frontend/src/api/notifications.ts` för nya anrop.
- Skapa `frontend/src/components/NotificationsMenu.tsx` med klocka, oläst-räknare och notislista. `Layout.tsx` kan få en callback från `App.tsx` så ett klick markerar notisen läst och öppnar rätt lista via befintlig `handleSelectList`.
- Skapa en liten `InviteAcceptance.tsx` endast om acceptflödet inte kan hållas som ett fokuserat steg i `App.tsx`.

## TDD-uppgifter

### 1. Testfundament och migration

Filer:

- Skapa `infrastructure/migrations/003_invitations_and_notifications.sql`.
- Ändra `backend/package.json`: lägg till Vitest och ett `test`-script.
- Skapa `backend/src/services/invitations.test.ts`.

Steg:

1. Skriv tester för schemat och inbjudans livscykel innan implementation.
2. Kör `npx vitest run src/services/invitations.test.ts` från `backend/`; förväntat FAIL.
3. Implementera migration och minimala modellhjälpare.
4. Kör om testet; förväntat PASS.
5. Verifiera en ren lokal databas och en befintlig migrerad databas.

### 2. Befintlig användare får medlemskap och notis

Filer:

- Skapa `backend/src/services/invitations.ts` och `notifications.ts`.
- Ändra `backend/src/index.ts` endast för att koppla routes till services.
- Skapa servicetester för båda services.

Steg:

1. Testa att endast ägare får bjuda in, att medlem/icke-medlem får 403 och att dubblett inte skapar dubbla notiser.
2. Testa att befintlig användare får medlemskap och exakt en notis i samma transaktion.
3. Kör testerna och se dem misslyckas.
4. Implementera transaktionen och owner-kontrollen.
5. Kör om testerna; förväntat PASS.

### 3. Säker e-postinbjudan till okänd adress

Filer:

- Skapa `backend/src/services/mailer.ts`.
- Ändra `backend/src/services/invitations.ts` och `backend/package.json`.
- Ändra `docker-compose.yml` och `README.md` med lokal Mailpit-konfiguration.

Steg:

1. Testa att råtoken aldrig lagras i databasen, att hashning ger rätt träff och att utgångna/återkallade tokens inte accepteras.
2. Testa att misslyckat mailutskick inte återställer inbjudan och att återutskick är idempotent i databasen.
3. Implementera `Mailer`, SMTP-konfiguration och tokenflödet.
4. Starta Mailpit och verifiera via dess API att ämne, mottagare och länk är korrekta.
5. Kontrollera loggar så att token, SMTP-lösenord och andra hemligheter inte loggas.

### 4. Registrering/inloggning och accept

Filer:

- Ändra `backend/src/index.ts` och invitationsservice/tester.
- Skapa `frontend/src/api/invitations.ts`.
- Ändra `frontend/src/App.tsx` och vid behov `AuthContext.tsx`.
- Skapa `frontend/tests/invitations.spec.ts`.

Steg:

1. Skriv E2E-test: ägare bjuder in okänd e-post, mottagaren öppnar länken från Mailpit, registrerar sig med annan e-post och ska nekas.
2. Skriv positivt test med samma e-post; efter accept ska listan öppnas och medlemskapet finnas.
3. Testa utgången token, återanvänd token och att accept inte skapar dubbla medlemskap/notiser.
4. Kör testerna och se dem misslyckas.
5. Implementera minimalt acceptflöde och kör om tills de passerar.

### 5. Notiser i appen

Filer:

- Skapa `frontend/src/api/notifications.ts` och `components/NotificationsMenu.tsx`.
- Ändra `frontend/src/components/Layout.tsx`, `App.tsx` och `frontend/src/types/index.ts`.
- Skapa `frontend/tests/notifications.spec.ts`.

Steg:

1. Testa att användare A inte ser användare B:s notiser och att oläst-räknaren minskar vid markering.
2. Testa att delning skapar en synlig notis utan sidladdning och att klick öppnar rätt lista.
3. Implementera API och tyst polling med städad interval/visibility-lyssnare.
4. Kör desktop- och mobiltesterna; förväntat PASS.

### 6. Delningsformulär, regressioner och dokumentation

Filer:

- Ändra `frontend/src/components/ShareModal.tsx`, `frontend/src/api/lists.ts` och befintliga `frontend/tests/share.spec.ts`.
- Ändra `README.md`, `DEPLOY.md` och `docker-compose.yml` endast med dokumenterad konfiguration.

Steg:

1. Uppdatera gamla delningstester till `identifier` innan UI/API ändras.
2. Kör delnings-, inbjudan-, notis-, auth- och collaboration-testerna.
3. Kör `npx tsc --noEmit` i backend och frontend samt relevanta produktionsbyggen; åtskilj nya fel från redan dokumenterade fel.
4. Testa manuellt med två webbläsarkonton och Mailpit.
5. Dokumentera konfiguration, återutskick, token-TTL och kända begränsningar.

## Säkerhet och drift

- Använd parametriserade SQL-frågor och transaktioner för medlemskap + notis/accept.
- Begränsa invite-anrop per användare, lista och IP; börja exempelvis med 10/timme per lista och dokumentera värdet.
- Sätt en maxlängd på identifierare och strikt e-postvalidering.
- Lägg inte listinnehåll eller medlemmars e-post i inbjudningsmailet. Visa listnamn, avsändare och acceptlänk.
- Token ska vara minst 32 slumpmässiga bytes, URL-säker och aldrig loggad eller lagrad i klartext.
- Logga invite-händelser utan token och utan SMTP-hemligheter.
- Rate limiting och ett generiskt svar minskar, men eliminerar inte, enumerering av konton av inloggade ägare.

## Öppna beslut innan implementation

1. Vilken SMTP-leverantör ska användas i produktion och vilken avsändardomän är godkänd?
2. Ska nuvarande direktåtkomst för befintliga användare behållas, eller ska även dessa framöver behöva acceptera först?
3. Hur hanteras eventuella dubbletter i befintlig `users.email`?
4. Ska ägare kunna återkalla pending inbjudan i ShareModal i MVP:n, eller räcker DB-fältet `revoked_at` för nästa iteration?
5. Räcker 72 timmars giltighetstid och föreslagna rate limits?

## Definition av klar

- Befintlig användare får liståtkomst och en notis utan dubbletter.
- Okänd e-post får ett verifierbart Mailpit-meddelande lokalt och kan acceptera med samma e-post efter registrering/inloggning.
- Fel e-post, utgången/återanvänd token och obehörig invite stoppas.
- Båda flödena fungerar på desktop och mobil utan manuell sidladdning.
- Inga tokens eller SMTP-hemligheter finns i databas i klartext, klientloggar, repot eller testartefakter.
