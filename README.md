# Shopping List – Full MVP

Mörkt, mobilfokuserat inköpslistprogram med admin-panel, dark mode och E2E-tester.

## Stack

| Del | Teknik | Port |
|-----|--------|------|
| **Frontend** | React 19 + Vite + Tailwind CSS 4 + TypeScript | 5183 |
| **Backend** | Express + TypeScript + PostgreSQL (pg) | 8001 |
| **Databas** | PostgreSQL 15 (Docker) | 5432 |
| **Tester** | Playwright (E2E) | — |

## Funktioner

### Användarflöde
- **Listor**: Skapa, byta namn, ta bort
- **Varor**: Lägg till, kryssa av (flyttar till *Slutförda*), stjärnmärkning (favoriter), ta bort
- **Slutförda**: Expanderbar sektionsvy för avkryssade varor
- **Dark mode**: Default mörkt, toggle i användarmenyn (kräver inloggning), sparar i localStorage
- **Responsiv**: Mobile-first, 42–48px tapp-targets, max-bredd ~460px

### Admin-panel (användarnamn: admin)
- **Översikt**: Statistik (användare, listor, varor) + senaste händelser med pagination
- **Användare**: Lista alla registrerade användare
- **Listor**: Alla listor i systemet med ägare och antal varor
- **Varor**: Alla varor i systemet

### Landningssida (separat)
- **URL**: /landing (serveras av backend, ej React-appen)
- **Syfte**: Presenterar appen för nya besökare med CTA-knappar
- **Ingen dark mode-toggle** – mörkt läge är default, toggle visas först efter inloggning
- **Teknisk**: Ren HTML/CSS/JS i frontend/landing/, serveras statiskt via Express

## Kom igång lokalt

### Förutsättningar
- Docker (för PostgreSQL)
- Node.js 20+

### Starta allt

```bash
# 1. Starta PostgreSQL (körs i bakgrunden)
docker compose up -d

# Vänta några sekunder så att PostgreSQL hinner starta
docker compose ps
```

```bash
# 2. Backend – kompilera och starta
cd backend
npm install          # körs en gång
npm run build        # kompilerar TypeScript till dist/
node dist/index.js   # startar Express-API på http://localhost:8001
```

```bash
# 3. Frontend – starta dev-server (ny terminal)
cd frontend
npm install          # körs en gång
npm run dev          # Vite dev server på http://localhost:5183
```

- App: http://localhost:5183
- API: http://localhost:8001 (backend proxar /api till denna port)
- Landing: http://localhost:8001/landing
- Admin: logga in med admin / admin
| Användare | Lösenord | Roll |
|-----------|----------|------|
| admin | admin | Admin (ser dashboard) |

## Tester

### Playwright E2E (96 tester)

```bash
cd frontend

# Alla tester (headless) — kräver att backend körs på :8001
npm test

# Med UI (interaktiv)
npm run test:ui

# Headed (synlig browser)
npm run test:headed
```

**Innan tester körs:** se till att backend är igång (`node dist/index.js` i backend-mappen) och PostgreSQL är igång via `docker compose up -d`. API-anrop proxas till `http://localhost:8001` enligt `playwright.config.ts`.

**Vad testerna täcker:**
- ✅ Admin inloggning + dashboard + tab-navigering
- ✅ Negativt: vanlig användare blockerad från admin-endpoints (403)
- ✅ Användarflöde: lista → varor → klara → slutförda-sektion
- ✅ Dark mode toggle i användarmenyn (kräver inloggning)
- ✅ Navigation: lista → varor → tillbaka-pil
- ✅ Admin recent events pagination (UI + API)
- ✅ Användarregistrering, inloggning, auto-login, utloggning
- ✅ Skapa lista, lägg till varor, stjärnmärkning, markera som klar
- ✅ Sökning, delning, borttagning av listor och varor
- ✅ Inget oändligt fetch-loop-deteckt

**Kända problem (test-assertions):**
- 16 av 96 tester misslyckas p.g.a. språk-mismatch: tester förväntar engelska `"already registered"` men backend returnerar svensk `"Användarnamnet är redan upptaget"`. Uppdatera `auth.spec.ts:167` och relaterade tester för att matcha svenska meddelanden om språkändring önskas.

### Testfiler

| Fil | Tester | Beskrivning |
|-----|--------|-------------|
| tests/admin.spec.ts | 3 | Admin API (token, users, 403), Admin UI (inloggning → dashboard, tab-navigering) |
| tests/user-flow.spec.ts | 3 | Skapa lista + 10 varor, stjärnor, markera klara → slutförda, dark mode toggle, navigation |
| tests/admin-pagination.spec.ts | 2 | Recent events pagination (UI sida 1→2→1 + API verification) |

**Konfiguration** (playwright.config.ts)
- baseURL: http://localhost:5183 (frontend)
- API-anrop går mot http://localhost:8001 (backend)
- webServer startar npm run dev automatiskt i CI
- Enhet: Chromium + Mobile Chrome (Pixel 5)

## Projektstruktur

```
shopping-list-full-mvp/
├── backend/
│   ├── src/index.ts          # Express + API routes + admin middleware
│   ├── dist/                 # kompilerad JS (körs i prod)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx           # Huvudkomponent (router-lik, state, vyer)
│   │   ├── main.tsx          # Entry point
│   │   └── index.css         # Tailwind import + globala stilar
│   ├── tests/                # Playwright E2E-tester
│   │   ├── admin.spec.ts           # Admin API + UI
│   │   ├── user-flow.spec.ts       # Användarflöde + dark mode + navigation
│   │   └── admin-pagination.spec.ts # Pagination (recent events)
│   ├── landing/              # Separat landningssida (HTML)
│   ├── playwright.config.ts  # Playwright konfig med webServer
│   └── package.json
├── infrastructure/
│   ├── docker-compose.yml    # PostgreSQL
│   └── migrations/           # SQL-migreringar
└── FRONTEND_REFACTOR_PLAN.md # Plan för modulär uppdelning
```



**Konfiguration** (playwright.config.ts)
- baseURL: http://localhost:5183 (frontend)
- API-anrop går mot http://localhost:8001 (backend)
- webServer startar npm run dev automatiskt i CI
- Enhet: Chromium + Mobile Chrome (Pixel 5)

### Vad testerna täcker
- ✅ Admin inloggning + dashboard + tab-navigering
- ✅ Negativt: vanlig användare blockerad från admin-endpoints (403)
- ✅ Användarflöde: lista → varor → klara → slutförda-sektion
- ✅ Dark mode toggle i användarmenyn (kräver inloggning)
- ✅ Navigation: lista → varor → tillbaka-pil
- ✅ Admin recent events pagination (UI + API)

### Vad som **saknas** (TODO)
- Registrering / lösenord-visning / validering
- Flera användare / delade listor
- Offline-stöd / PWA
- Enhetstester (Vitest/Jest) för hooks & API-klient

## API Endpoints (utdrag)

| Metod | Path | Auth | Beskrivning |
|-------|------|------|-------------|
| POST | /api/auth/register | – | Registrera användare |
| POST | /api/auth/login | – | Logga in, returnerar JWT |
| GET | /api/auth/me | ✓ | Hämta nuvarande användare |
| GET | /api/lists | ✓ | Lista mina listor |
| POST | /api/lists | ✓ | Skapa lista |
| GET | /api/lists/:id/items | ✓ | Lista varor i lista |
| POST | /api/lists/:id/items | ✓ | Lägg till vara |
| PATCH | /api/lists/:id/items/:itemId | ✓ | Uppdatera vara (completed/starred) |
| GET | /api/admin/stats | Admin | Statistik för dashboard |
| GET | /api/admin/recent | Admin | Senaste händelser (paginering ?page=&limit=) |
| GET | /api/admin/users | Admin | Alla användare |
| GET | /api/admin/lists | Admin | Alla listor |
| GET | /api/admin/items | Admin | Alla varor |

## Deployment (Översikt)

- **Frontend**: npm run build → frontend/dist/ → S3 + CloudFront (eller Netlify/Vercel)
- **Backend**: Docker-image → ECS/Fargate/EC2 + RDS PostgreSQL
- **Landing**: frontend/landing/ → separat S3-bucket (statisk)
- **Migreringar**: infrastructure/migrations/ körs vid deploy

Se DEPLOY.md för detaljer.

## Licens

MIT
