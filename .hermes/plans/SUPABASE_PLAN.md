# Plan: Supabase som alternativ backend

## Mål

- **Lokala tester**: PostgreSQL (localt/ Docker) för snabb utveckling och CI
- **Produktion**: Supabase (hostad, hanterad PostgreSQL + Auth + Storage)
- **Kompatibilitet**: Samma API-ytor, bytbar backend via miljövariabler
- **Migreringar**: Möjlighet att använda Supabase migrations eller behålla SQL-migreringar till RDS

## Varför Supabase?

| Aspekt | Alternativ | Motivering |
|---------|------------|------------|
| Hanterad DB | RDS, Supabase | Båda är hanterade, ingår i Free Tier |
| Auth inbyggt | ✅ Supabase | Autentisering med JWT, OAuth, användarhantering |
| Realtime | ✅ Supabase | WebSockets för live-uppdateringar mellan klienter |
| Storage | ✅ Supabase | Filagering direkt i databasen |
| Pris | Free Tier båda | Supabase: 500MB DB, 1GB filer, 1GB bandwidth |
| Leverantörsbundenhet | Lite med pg | Mer med Supabase, men portabilitet genom API-lager |

## Arkitektur jämförelse

```text
Lokal utveckling:                Produktion:
[Client]                         [Client]
    ↓                                  ↓
[Vite / React]                    [Vite / React]
    ↓                                  ↓
[API: http://localhost:8001]      [API: https://<proj>.supabase.co/rest/v1]
    ↓                                  ↓
[PostgreSQL lokal]                [Supabase PostgreSQL]
    ↓                                  ↓
[Docker compose]                  [Hanterad av Supabase]
```

## Lokal utveckling med Supabase

### Förutsättningar

- Supabase CLI: `npm install -g supabase` eller `brew install supabase`
- Docker (alternativt lokal PostgreSQL 15)
- Node.js 20+

### Alternativ 1: Supabase med fjärrdatabas (enklare lokal test)

```bash
# 1. Skapa Supabase-projektet (webb-konsol eller CLI)
supabase init
supabase login  # om första gången

# 2. Starta lokal utvecklingsserver
supabase start  # startar PostgreSQL + figtjänster

# 3. Sätt miljövariabler (.env i backend/)
echo "NEXT_PUBLIC_SUPABASE_URL= http://localhost:54321"
echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=anonymous_key_from_dashboard"
echo "DIRECT_DB_URL=postgresql://postgres:postgres@localhost:54322/postgres" >> .env

# 4. Kör tester
cd frontend && npm test
```

### Alternativ 2: Ren lokal PostgreSQL (inga Supabase-tjänster)

```bash
# Använd befintlig Docker postgres eller installera PG lokalt
# Justera .env för att peka mot lokal DB
DB_HOST=localhost
DB_PORT=5432
DB_USER=shoppinglist
DB_PASSWORD=shoppinglist123
DB_NAME=shoppinglist
```

## Supabase-integration i backend

### Omväg via direkt pg-anslutning (rekommenderas för minimal kodändring)

Backend-koden använder redan `pg`-paketet. Byt anslutspunkt via env:

```env
# .env (lokal)
DIRECT_DB_URL=postgresql://shoppinglist:shoppinglist123@localhost:5432/shoppinglist

# .env (Supabase prod)
DIRECT_DB_URL=postgresql://postgres:password@db.<proj>.supabase.co:5432/postgres
```

### Supabase klient-bibliotek (om man vill använda Realtime/Auth)

```typescript
// ny fil: src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
```

## API-ändringar för Supabase-kompatibilitet

Supabase exponerar PostgreSQL via PostgREST med några skillnader:

| Endpoint | Express-route | Supabase PostgREST |
|----------|---------------|--------------------|
| GET /api/lists | `app.get('/api/lists')` | `GET /rest/v1/lists?...` |
| POST /api/lists | `app.post('/api/lists')` | `POST /rest/v1/lists` |
| PATCH /api/lists/:id/items | `app.patch('/api/lists/:id/items/:itemId')` | `PATCH /rest/v1/list_items?...` |

**Kompatibilitets-lager**: Skapa en tjänstfil som talar både mot Express-API och mot Supabase:

```typescript
// src/lib/api.ts
export class ApiClient {
  // Lägg till läge-detection här
  static async listItems(listId: number) {
    // Använd Express-API vid lokal test, Supabase vid prod
    const useSupabase = process.env.USE_SUPABASE === 'true';
    if (useSupabase) {
      // anropa /rest/v1/list_items?list_id=...
    } else {
      return fetch(`${API_URL}/api/lists/:id/items`).then(r => r.json());
    }
  }
}
```

## Migreringar

### Med Supabase

- Använd Supabase Dashboard → SQL Editor för schema-ändringar
- Eller Supabase CLI: `supabase migration new init`
- Tabellen `schema_migrations` kan ersättas av Supabase's interna spårning

### Med lokal PostgreSQL (eller RDS)

- Behåll befintliga SQL-filer i `infrastructure/migrations/`
- Deploy-script körs mot databasen innan appen startas

## Kostnadsuppskattning

| Komponent | Lokal (PG) | Supabase Free Tier | Supabase Pro |
|-----------|------------|--------------------|--------------|
| Database | $0 (Docker/ lokal) | $0 (500MB, 1GB bandwidth) | $25–/mån |
| Auth | $0 (egen logik) | Inkluderat | Inkluderat |
| Storage | $0 (egna lösningar) | 1GB gratis | Ökar med planen |
| Functioner | $0 | 1M anrop/mån gratis | Ökar med planen |
| **Totalt (12 mån)** | **$0** | **$0** | **~$300–/år** |

## Nästa steg

1. **Gör inget direkt** — vägval baserat på behov:
   - Vill du ha inbyggt Auth + Realtime nu → gå Supabase vägen
   - Vill behålla nuvarande Express-kodbas → använd lokal PG eller RDS

2. **Om Supabase väljs**:
   a. Skapa konto på supabase.com
   b. Initiera projekt via CLI eller webbkonsol
   c. Kör `supabase start` för lokal utveckling
   d. Uppdatera `.env`-filer med Supabase-nycklar
   e. Anpassa API-lager att prata mot både Express och Supabase
   f. Testa lokalt, pusha till prod med Supabase-projektet

3. **Om lokal PG / RDS behålls**:
   - Uppgradera till RDS i AWS för produktion
   - Behåll befintliga SQL-migreringar
   - Inga ändringar i API:er som krävs

## Portabilitet

- **100% av API-logiken** kan förbli oförändrad om man använder direkt `pg`-anslutning
- **Auth** kan hoppas över från Express till Supabase Auth stegvis
- **Realtime** kräer koden att lyssna på `/realtime`-enden om det önskas
- **Storage** kan förbli externt (S3) eller flyttas till Supabase Storage

## Rekommendation

**Börja med lokal PostgreSQL (eller kvarvarande setup)** för iteration och tester. Växla till Supabase i produktion om:
- Inbyggt Auth behövs snart
- Realtime-uppdateringar mellan användare är en prioritet
- Vill reducera dev-ops ansvar för DB-hantering

Använd feature-flagga `USE_SUPABASE` för att byta mellan lägen utan kodändringar i affärslogiken.