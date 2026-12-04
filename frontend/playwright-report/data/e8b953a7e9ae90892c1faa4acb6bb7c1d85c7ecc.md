# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: admin-pagination.spec.ts >> Admin – recent events pagination >> admin recent events: sida 1 visar 10 nyaste, sida 2 visar äldre (inkl. lista-skapande)
- Location: tests\admin-pagination.spec.ts:96:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Admin – dashboard')
Expected: visible
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=Admin – dashboard') with timeout 30000ms
  - waiting for locator('text=Admin – dashboard')
  - Test timeout of 30000ms exceeded.

```

# Test source

```ts
  1  | // Robust admin-inloggning för admin-tabs / admin-pagination E2E-tester.
  2  | // Loggar in via API (inte det flakiga UI-formuläret), sätter token i localStorage
  3  | // och laddar om så att admin-vyn är helt laddad innan testet fortsätter.
  4  | // Detta tar bort race:et där waitForResponse('/api/admin/stats') hann timeouta
  5  | // innan svaret kom, eller där svaret kom före lyssnaren.
  6  | import { expect } from "@playwright/test";
  7  | import type { APIRequestContext, Page } from "@playwright/test";
  8  | import { API_URL, BASE_URL, ADMIN_USERNAME, ADMIN_PASSWORD } from "../test-config";
  9  | 
  10 | export async function ensureAdminUser(request: APIRequestContext) {
  11 |   const reg = await request.post(`${API_URL}/api/auth/register`, {
  12 |     data: {
  13 |       username: ADMIN_USERNAME,
  14 |       email: `admin-${Date.now()}@test.com`,
  15 |       password: ADMIN_PASSWORD,
  16 |       fullName: "Admin",
  17 |     },
  18 |   });
  19 |   // "already registered" är förväntat om admin redan finns från tidigare körning
  20 |   if (!reg.ok()) {
  21 |     const body = await reg.json().catch(() => ({}));
  22 |     if (!String(body.error ?? "").includes("already registered")) {
  23 |       throw new Error(
  24 |         `Kunde inte säkerställa admin-användare: ${reg.status()} ${JSON.stringify(body)}`,
  25 |       );
  26 |     }
  27 |   }
  28 | }
  29 | 
  30 | export async function loginAsAdmin({ page, request }: { page: Page; request: APIRequestContext }) {
  31 |   // 1. Se till att admin-användaren finns i databasen innan testen körs
  32 |   await ensureAdminUser(request);
  33 | 
  34 |   // 2. API-login för att få en giltig token (snabbt och deterministiskt)
  35 |   const login = await request.post(`${API_URL}/api/auth/login`, {
  36 |     data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
  37 |   });
  38 |   if (!login.ok()) {
  39 |     const body = await login.json().catch(() => ({}));
  40 |     throw new Error(
  41 |       `Admin-login misslyckades: ${login.status()} ${JSON.stringify(body)}`,
  42 |     );
  43 |   }
  44 |   const { token } = await login.json();
  45 | 
  46 |   // 3. Sätt token i localStorage och ladda om så admin-vyn laddas autentiserad
  47 |   await page.goto(BASE_URL);
  48 |   await page.evaluate((t: string) => localStorage.setItem("token", t), token);
  49 |   await page.reload();
  50 |   await page.waitForLoadState("networkidle");
  51 | 
  52 |   // 4. Bekräfta att admin-vyn är laddad (stats + recent events har hämtats)
> 53 |   await expect(page.locator("text=Admin – dashboard")).toBeVisible({ timeout: 30000 });
     |                                                        ^ Error: expect(locator).toBeVisible() failed
  54 |   await expect(page.locator("text=Senaste händelser")).toBeVisible({ timeout: 30000 });
  55 | }
  56 | 
```