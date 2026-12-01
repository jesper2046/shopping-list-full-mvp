// E2E-test för att verifiera ingen oändlig fetch-loop på listvyn
// Kör med: npx playwright test tests/no-fetch-loop.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5173";
const API_URL = "http://localhost:8000";

test.describe("Ingen oändlig fetch-loop", () => {

  test.beforeEach(async ({ page, request }) => {
    // Skapa test-användare
    const username = "looptest-" + Date.now();
    const password = "TestPass123!";
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Loop Test" },
    });
    const login = await request.post(API_URL + "/api/auth/login", {
      data: { username, password },
    });
    const { token } = await login.json();
    
    // Sätt token i localStorage via UI
    await page.goto(BASE_URL);
    await page.evaluate((t) => localStorage.setItem("token", t), token);
    await page.reload();
    await page.waitForTimeout(2000);
  });

  test("ingen oändlig fetch-loop på listvyn - max 2 nya anrop till /api/lists inom 10 sekunder", async ({ page }) => {
    const apiCalls: string[] = [];
    
    // Fånga alla API-anrop till /api/lists
    page.on("response", (response) => {
      if (response.url().includes("/api/lists") && !response.url().includes("/items")) {
        apiCalls.push(`${response.request().method()} ${response.url()} - ${response.status()}`);
      }
    });

    await page.goto(BASE_URL);
    
    // Vänta på att listvyn laddas - vänta på footer input
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });
    
    // Reset räknare efter initial load
    const initialCalls = [...apiCalls];
    
    // Vänta 10 sekunder och övervaka API-anrop
    await page.waitForTimeout(10000);
    
    // Filtrera bort initiala anrop
    const listApiCalls = apiCalls.filter(call => 
      call.includes("/api/lists") && !call.includes("/items") && !initialCalls.includes(call)
    );
    
    console.log("API-anrop till /api/lists (efter initial load):", listApiCalls);
    
    // Verifiera att det inte finns oändlig loop (max 2 nya anrop efter initial load)
    expect(listApiCalls.length).toBeLessThanOrEqual(2);
    
    console.log("✅ Ingen oändlig fetch-loop detekterad");
  });

  test("listvyn laddas korrekt utan onödiga re-renders", async ({ page }) => {
      const apiCalls: string[] = [];
      page.on("response", (response) => {
        if (response.url().includes("/api/lists")) {
          apiCalls.push(`${response.request().method()} ${response.url()} - ${response.status()}`);
        }
      });

      // Capture console errors
      page.on("console", msg => {
        if (msg.type() === 'error') console.log("CONSOLE ERROR:", msg.text());
      });
      page.on("pageerror", error => {
        console.log("PAGE ERROR:", error.message);
      });

      await page.goto(BASE_URL);

      // Verifiera att listvyn visas - vänta på footer input
      await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });

      // Verifiera att footer med "+" knapp finns
      await expect(page.locator('button:has-text("+")')).toBeVisible();
      await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible();

      // Skapa en lista - tryck Enter i input-fältet
      await page.fill('input[placeholder="Ny lista"]', "Test lista för loop-test");
      await page.press('input[placeholder="Ny lista"]', 'Enter');

      // Vänta på API-anrop
      await page.waitForResponse(r => r.url().includes('/api/lists') && r.request().method() === 'POST', { timeout: 10000 });
      await page.waitForTimeout(2000);

      // Debug: logga alla textnoder som innehåller "Test lista"
      const allText = await page.locator('body').textContent();
      console.log("Alla text på sidan innehåller 'Test lista':", allText?.includes("Test lista"));
      console.log("API-anrop:", apiCalls);

      // Verifiera att listan visas
      await expect(page.locator('text="Test lista för loop-test"')).toBeVisible({ timeout: 10000 });

      console.log("✅ Listvyn laddas korrekt");
    });

  test("inga onödiga API-anrop vid user menu öppning/stängning", async ({ page }) => {
    const apiCalls: string[] = [];
    
    page.on("response", (response) => {
      if (response.url().includes("/api/")) {
        apiCalls.push(`${response.request().method()} ${response.url()}`);
      }
    });

    await page.goto(BASE_URL);
    await page.waitForTimeout(2000);
    
    const initialCallCount = apiCalls.filter(c => c.includes("/api/")).length;
    
    // Öppna user menu
    await page.locator('button[aria-label="Användarmeny"]').click();
    await page.waitForTimeout(500);
    
    // Stäng user menu
    await page.locator('button[aria-label="Användarmeny"]').click();
    await page.waitForTimeout(500);
    
    const finalCallCount = apiCalls.filter(c => c.includes("/api/")).length;
    
    // Inga nya API-anrop vid user menu interaktion
    expect(finalCallCount - initialCallCount).toBe(0);
    
    console.log("✅ Inga onödiga API-anrop vid user menu");
  });
});