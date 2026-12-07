// Robust admin-inloggning för admin-tabs / admin-pagination E2E-tester.
// Loggar in via API (inte det flakiga UI-formuläret), sätter token i localStorage
// och laddar om så att admin-vyn är helt laddad innan testet fortsätter.
// Detta tar bort race:et där waitForResponse('/api/admin/stats') hann timeouta
// innan svaret kom, eller där svaret kom före lyssnaren.
import { expect } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";
import { API_URL, BASE_URL, ADMIN_USERNAME, ADMIN_PASSWORD } from "../test-config";

export async function ensureAdminUser(request: APIRequestContext) {
  const reg = await request.post(`${API_URL}/api/auth/register`, {
    data: {
      username: ADMIN_USERNAME,
      email: `admin-${Date.now()}@test.com`,
      password: ADMIN_PASSWORD,
      fullName: "Admin",
    },
  });
  // "already registered" är förväntat om admin redan finns från tidigare körning
  // Både engelska och svenska felmeddelanden accepteras
  if (!reg.ok()) {
    const body = await reg.json().catch(() => ({}));
    const errorMsg = String(body.error ?? "").toLowerCase();
    if (!errorMsg.includes("already registered") && !errorMsg.includes("är redan upptaget")) {
      throw new Error(
        `Kunde inte säkerställa admin-användare: ${reg.status()} ${JSON.stringify(body)}`,
      );
    }
  }
}

export async function loginAsAdmin({ page, request }: { page: Page; request: APIRequestContext }) {
  // 1. Se till att admin-användaren finns i databasen innan testen körs
  await ensureAdminUser(request);

  // 2. API-login för att få en giltig token (snabbt och deterministiskt)
  const login = await request.post(`${API_URL}/api/auth/login`, {
    data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
  });
  if (!login.ok()) {
    const body = await login.json().catch(() => ({}));
    throw new Error(
      `Admin-login misslyckades: ${login.status()} ${JSON.stringify(body)}`,
    );
  }
  const { token } = await login.json();

  // 3. Sätt token i localStorage och ladda om så admin-vyn laddas autentiserad
  await page.goto(BASE_URL);
  await page.evaluate((t: string) => localStorage.setItem("token", t), token);
  await page.reload();
  await page.waitForLoadState("networkidle");

  // 4. Bekräfta att admin-vyn är laddad (stats + recent events har hämtats)
  await expect(page.locator("text=Admin – dashboard")).toBeVisible({ timeout: 30000 });
  await expect(page.locator("text=Senaste händelser")).toBeVisible({ timeout: 30000 });
}
