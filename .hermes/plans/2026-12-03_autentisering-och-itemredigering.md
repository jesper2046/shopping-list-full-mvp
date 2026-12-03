# Autentisering och itemredigering Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Lägg till cookie-baserad persistent inloggning, lösenordsbyte, redigering av uppgiftsnamn, och säkerställ att alla användarlösenord är hashade.

**Architecture:** Backend (Node.js/Express+pg) får nya endpoints för cookie-session, lösenordsbyte och item-uppdatering. Frontend (React+Vite) får nya UI-komponenter för lösenordsbyte och item-redigering, plus cookie-hantering istället för enbart localStorage.

**Tech Stack:** Node.js, Express, pg (PostgreSQL), bcrypt, react, vite, playwright

---

## Bakgrund / nuvarande tillstånd

- Lösenord hashas för närvarande med SHA256 (`hashPassword` i `backend/src/index.ts:38-40`) — svag hash utan salt.
- Sessioner lagras i `sessions` tabell med `token`, `user_id`, `expires_at` (7 dagar).
- Auth sker via `Authorization: Bearer <token>` header; token sparas i `localStorage`.
- Inget "remember me" — token försvinner om användaren rensar localStorage.
- Inget lösenordsbyte.
- Items kan bara markeras som klara/starred, inte byta namn.
- Alla befintliga användare har SHA256-hashade lösenord i `users.password_hash`.

---

## Steg-för-steg plan

### Task 1: Lägg till bcrypt i backend och byt från SHA256 till bcrypt

**Objective:** Ersätt svag SHA256-hashning med bcrypt (saltad, anpassningsbar kostnad).

**Files:**
- Modify: `backend/src/index.ts` (importera bcrypt, byt ut `hashPassword` och jämförelse)
- Modify: `backend/package.json` (lägg till `bcrypt`)

**Step 1: Skapa failing test** — inget befintligt test för hashning; skippa, gå direkt till implementation eftersom det är en infrastrukturändring.

**Step 2: Installera bcrypt**

```bash
cd backend && npm install bcrypt @types/bcrypt
```

**Step 3: Implementera bcrypt i backend**

Ersätt:
```ts
import crypto from 'crypto';
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}
```
med:
```ts
import bcrypt from 'bcrypt';
async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
```

Uppdatera `register`-endpoint (rad ~130-154) till `await` på `hashPassword`.
Uppdatera `login`-endpoint (rad ~156-178) till `await bcrypt.compare(password, row.password_hash)`.

**Step 4: Migrera befintliga lösenord** — köra ett engångsskript som omhashar alla befintliga SHA256-hashade lösenord till bcrypt. Eftersom SHA256-hashen inte kan omvändas, kan befintliga lösenord inte omhashas utan att användaren loggar in igen. Alternativ: acceptera SHA256 som fallback vid inloggning, byt till bcrypt vid nästa inloggning.

**Step 5: Kör befintliga tester** för att säkerställa att inget gick sönder.

**Step 6: Commit**

---

### Task 2: Cookie-baserad persistent inloggning (remember me)

**Objective:** Spara session-token i en httpOnly-cookie så att användaren förblir inloggad efter omstart av webbläsaren.

**Files:**
- Modify: `backend/src/index.ts` (sätt `Set-Cookie` vid login, läs cookie vid authenticate)
- Modify: `frontend/src/hooks/AuthContext.tsx` (läs token från cookie istället för bara localStorage)
- Modify: `frontend/src/api/auth.ts` (lägg till `credentials: 'include'` på request)
- Modify: `frontend/src/api/client.ts` (skicka cookies med fetch)

**Step 1: Backend — sätt cookie vid login**

I `login`-endpoint (rad ~156-178), efter att session skapats, sätt cookie:
```ts
res.cookie('token', token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
```
Behåll även JSON-svaret för befintliga klienter.

**Step 2: Backend — läs token från cookie i `authenticate`**

Försök hämta token från `req.cookies.token` om `Authorization` header saknas:
```ts
let token = authHeader?.substring(7);
if (!token && req.cookies?.token) token = req.cookies.token;
```

**Step 3: Frontend — skicka cookies med alla API-request**

Uppdatera `fetchApi` i `client.ts` med `credentials: 'include'`.

**Step 4: Frontend — läs token från cookie vid app-start**

I `AuthContext.tsx`, istället för bara `localStorage.getItem('token')`, försök läsa från cookie (eller låt backend hantera det via `withCredentials`). Enkel lösning: skicka en `/api/auth/me`-request med `credentials: 'include'` vid app-start; om den lyckas, sätt `token` från svaret eller från en cookie-läsning.

**Step 5: Skriv Playwright-test** som verifierar att man kan stänga webbläsaren (eller simulera session-återställning) och fortfarande vara inloggad.

**Step 6: Kör hela testsviten.**

**Step 7: Commit**

---

### Task 3: Lösenordsbyte

**Objective:** Inloggad användare ska kunna byta sitt lösenord.

**Files:**
- Modify: `backend/src/index.ts` (ny endpoint `POST /api/auth/change-password`)
- Modify: `frontend/src/api/auth.ts` (ny funktion `changePassword`)
- Create: `frontend/src/components/ChangePasswordModal.tsx` (nya komponenten)
- Modify: `frontend/src/components/ListsView.tsx` eller `AdminView.tsx` (lägg till knapp för att öppna lösenordsbyte)
- Modify: `frontend/src/types/index.ts` (inget nytt behövs om inga nya typer)

**Step 1: Backend-endpoint**

```ts
app.post('/api/auth/change-password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Båda lösenorden krävs' });
  }
  const rows = await query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
  const row = rows[0];
  if (!row || !(await bcrypt.compare(currentPassword, row.password_hash))) {
    return res.status(401).json({ error: 'Nuvarande lösenord är felaktigt' });
  }
  const newHash = await bcrypt.hash(newPassword, 12);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.userId]);
  res.json({ ok: true });
});
```

**Step 2: Frontend API-funktion**

```ts
export const changePassword = (currentPassword: string, newPassword: string) =>
  fetchApi<{ ok: boolean }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
```

**Step 3: ChangePasswordModal-komponent**

Modal med tre fält: nuvarande lösenord, nytt lösenord, bekräfta nytt lösenord. Validering: nya lösenorden matchar, minst 8 tecken.

**Step 4: Koppla till UI**

Lägg till "Byt lösenord" i användarmenyn/modalen (UserModal) och i AdminView om relevant.

**Step 5: Skriv Playwright-test** för lösenordsbyte.

**Step 6: Kör tester och commit.**

---

### Task 4: Ändra en uppgift i listan (edit item)

**Objective:** Användare ska kunna byta namn på en befintlig vara i en lista.

**Files:**
- Modify: `backend/src/index.ts` (ny endpoint `PATCH /api/lists/:id/items/:itemId/name` eller utöka befintliga PATCH)
- Modify: `frontend/src/api/lists.ts` (ny funktion `updateItemName`)
- Modify: `frontend/src/components/ItemsView.tsx` (redigeringsläge för item-namn)
- Modify: `frontend/src/types/index.ts` (inget nytt behövs)

**Step 1: Backend-endpoint**

Befintliga `PATCH /api/lists/:id/items/:itemId` (rad ~278) stöder redan `completed` och `starred`. Lägg till `name`:
```ts
if (name !== undefined) {
  updates.push(`name = $${paramIndex++}`);
  params.push(name);
}
```

**Step 2: Frontend API-funktion**

Utöka `updateItem` i `lists.ts` att acceptera `name`, eller skapa separat `updateItemName`.

**Step 3: ItemsView — redigeringsläge**

Lägg till en "penna"-ikon bredvid varje item-namn. Vid klick: byt till `<input>` med nuvarande namn, spara på Enter/blur, avbryt på Escape.

**Step 4: Skriv Playwright-test** för att redigera en item.

**Step 5: Kör tester och commit.**

---

## Test / validering

- `npx playwright test` — alla 62+ tester ska passa.
- `cd backend && npx tsc` — inga TypeScript-fel.
- `cd frontend && npx tsc --noEmit` — inga TypeScript-fel.
- Manuell verifiering via Cloudflare-tunnel: `https://<tunnel>.trycloudflare.com`

## Risker och tradeoffs

- **SHA256 → bcrypt:** Befintliga användare kan inte omhashas utan att veta deras lösenord. Lösning: stöd både SHA256 (fallback) och bcrypt; byt till bcrypt vid nästa inloggning.
- **Cookies på localhost:** `secure` cookie ska bara vara `true` i production; använd miljövariabel.
- **Token i cookie vs localStorage:** httpOnly-cookie skyddar mot XSS-stöld av token, men kräver `credentials: 'include'` på alla fetch-anrop.
- **Item-redigering:** Se till att redigering bara är möjlig för användare med tillgång till listan (ägare eller medlem) — befintlig `hasListAccess` täcker detta.

## Öppna frågor

- Ska lösenordsbyte vara tillgängligt även för icke-admin användare i sin egen profil? (Ja, enligt användarens önskemål.)
- Ska "remember me" vara en kryssruta vid inloggning, eller alltid aktiverat? (Förslag: alltid aktiverat via cookie, enkelhet före valfrihet.)
- Ska befintliga SHA256-lösenord ersättas med bcrypt vid nästa inloggning, eller stödja båda parallellt? (Förslag: stöd båda, byt vid inloggning.)

---

**Plan sparad.** Redo att exekvera med `subagent-driven-development` — en fresh subagent per task med spec-compliance review och kodkvalitetsgranskning efter varje steg. Ska jag påbörja exekveringen?
