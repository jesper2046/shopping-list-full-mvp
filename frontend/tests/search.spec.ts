// E2E-tester för sökning av uppgifter över alla listor
// Kör med: npx playwright test tests/search.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5173";
const API_URL = "http://localhost:8000";

async function registerAndLogin(page: any, request: any, prefix: string) {
  const username = prefix + "-" + Date.now();
  const password = "TestPass123!";

  const reg = await request.post(API_URL + "/api/auth/register", {
    data: { username, email: username + "@test.com", password, fullName: "Test User" },
  });
  expect(reg.ok()).toBeTruthy();

  const login = await request.post(API_URL + "/api/auth/login", {
    data: { username, password },
  });
  expect(login.ok()).toBeTruthy();
  const data = await login.json();

  await page.goto(BASE_URL);
  await page.evaluate((t: string) => localStorage.setItem("token", t), data.token);
  await page.reload();

  return { username, token: data.token };
}

test.describe("Sökning av uppgifter", () => {

  test("användare kan söka efter uppgifter i alla listor och se vilket lista de tillhör", async ({ page, request }) => {
    await registerAndLogin(page, request, "search-user");

    // Skapa två listor med varor
    await page.fill('input[placeholder="Ny lista"]', "Handla mat");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Handla mat"').click();
    await page.waitForTimeout(1000);

    await page.locator('input[placeholder="Lägg till en vara..."]').fill("Mjölk");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);

    await page.locator('input[placeholder="Lägg till en vara..."]').fill("Bröd");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);

    // Gå tillbaka till listvyn - vänta på att "Ny lista" input dyker upp
    await page.locator('button[aria-label="Tillbaka till listor"]').click({ force: true });
    await page.waitForTimeout(2000);
    
    // Om vi inte är på listvyn, försök via JavaScript
    const listaInputVisible = await page.locator('input[placeholder="Ny lista"]').isVisible();
    if (!listaInputVisible) {
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Tillbaka till listor"]') as HTMLElement | null;
        if (btn) btn.click();
      });
      await page.waitForTimeout(2000);
    }
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 15000 });

    // Skapa en andra lista
    await page.fill('input[placeholder="Ny lista"]', "Handla bygg");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Handla bygg"').click();
    await page.waitForTimeout(1000);

    await page.locator('input[placeholder="Lägg till en vara..."]').fill("Skruv");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);

    // Gå tillbaka till listvyn
    await page.locator('button[aria-label="Tillbaka till listor"]').click({ force: true });
    await page.waitForTimeout(2000);
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 15000 });

    // Klicka på förstoringsglaset
    await page.locator('button[aria-label="Sök"]').click({ force: true });
    await page.waitForTimeout(3000);

    // Om sökvyn inte öppnas, försök via JavaScript direkt
    const searchVisible = await page.locator('input[placeholder="Sök efter vara…"]').isVisible();
    if (!searchVisible) {
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Sök"]') as HTMLElement | null;
        if (btn) btn.click();
      });
      await page.waitForTimeout(3000);
    }

    // Vänta på att sökvyn öppnas och input-fältet blir synligt
    await page.locator('input[placeholder="Sök efter vara…"]').waitFor({ state: 'visible', timeout: 10000 });

    // Sök efter "Mjölk"
    await page.locator('input[placeholder="Sök efter vara…"]').fill("Mjölk");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Sökresultatet ska visa Mjölk och lista "Handla mat"
    await expect(page.locator('text="Mjölk"')).toBeVisible();
    await expect(page.locator('text="Lista: Handla mat"')).toBeVisible();

    // Rensa och sök efter "Skruv"
    await page.locator('input[placeholder="Sök efter vara…"]').fill("");
    await page.locator('input[placeholder="Sök efter vara…"]').fill("Skruv");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Sökresultatet ska visa Skruv och lista "Handla bygg"
    await expect(page.locator('text="Skruv"')).toBeVisible();
    await expect(page.locator('text="Lista: Handla bygg"')).toBeVisible();

    console.log("✅ Användare kan söka efter uppgifter och se vilket lista de tillhör");
  });

  test("sökning utan träffar visar inga träffar-meddelande", async ({ page, request }) => {
    await registerAndLogin(page, request, "search-empty");

    // Skapa en lista utan varor
    await page.fill('input[placeholder="Ny lista"]', "Tom lista");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Klicka på förstoringsglaset
    await page.locator('button[aria-label="Sök"]').click({ force: true });
    await page.waitForTimeout(3000);

    // Om sökvyn inte öppnas, försök via JavaScript direkt
    const searchVisible = await page.locator('input[placeholder="Sök efter vara…"]').isVisible();
    if (!searchVisible) {
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Sök"]') as HTMLElement | null;
        if (btn) btn.click();
      });
      await page.waitForTimeout(3000);
    }

    // Vänta på att sökvyn öppnas och input-fältet blir synligt
    await page.locator('input[placeholder="Sök efter vara…"]').waitFor({ state: 'visible', timeout: 10000 });

    // Sök efter något som inte finns
    await page.locator('input[placeholder="Sök efter vara…"]').fill("Ickeförekommande vara");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Ska visa inga träffar
    await expect(page.locator('text=/Inga träffar för/')).toBeVisible();

    console.log("✅ Sökning utan träffar visar meddelande");
  });

});
