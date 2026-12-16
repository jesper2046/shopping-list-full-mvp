// E2E-tester för användarflöde: skapa lista, lägg till varor, markera klara, stjärnmärkning
// Kör med: npx playwright test tests/user-flow.spec.ts

import { test, expect } from "@playwright/test";
import type { Page, APIRequestContext } from "@playwright/test";

const BASE_URL = "http://localhost:4174";
const API_URL = "http://localhost:8000";

let userToken = "";
let username = "";

async function registerAndLogin(page: Page, request: APIRequestContext) {
  username = "user-flow-" + Date.now();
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
  userToken = data.token;
  
  await page.goto(BASE_URL);
  await page.evaluate((t: string) => localStorage.setItem("token", t), userToken);
  await page.reload();
}

test.describe("Användarflöde – lista, varor, slutförda", () => {

  test.beforeEach(async ({ page, request }) => {
    await registerAndLogin(page, request);
  });

  test("skapa lista, lägg till 10 varor, markera klara, stjärnmärkning", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible();
    await page.fill('input[placeholder="Ny lista"]', "Min testlista");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    
    await page.locator('text=Min testlista').click();
    await page.waitForTimeout(1000);
    
    // Debug: log page content
    const bodyText = await page.textContent('body');
    console.log('Page content after clicking list:', bodyText?.substring(0, 500));
    
    await expect(page.locator('form').first().locator('input[placeholder="Lägg till en vara..."]')).toBeVisible({ timeout: 10000 });
    for (let i = 1; i <= 10; i++) {
      await page.locator('form').first().locator('input[placeholder="Lägg till en vara..."]').fill("Vara " + i);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
    }
    
    const items = page.locator('.space-y-2 > div:has(input[type="checkbox"])');
    await expect(items).toHaveCount(10);
    
    for (let i = 2; i <= 10; i += 2) {
      // Star button is in the item container, use aria-label
      const starBtn = page.locator('text=Vara ' + i).locator('xpath=ancestor::div[contains(@class, "bg-[#17171e]")]').locator('button[aria-label="Markera som favorit"]');
      await starBtn.waitFor({ state: 'visible', timeout: 5000 });
      await starBtn.click();
      await page.waitForTimeout(100);
    }
    
    for (let i = 1; i <= 5; i++) {
      // Find the checkbox in the specific item row containing "Vara i"
      const itemRow = page.locator('.space-y-2 > div:has-text("Vara ' + i + '")').first();
      const checkbox = itemRow.locator('input[type="checkbox"]');
      await checkbox.waitFor({ state: 'visible', timeout: 5000 });
      // Use click instead of check() - custom checkbox doesn't update checked property natively
      await Promise.all([
        page.waitForResponse(r => r.url().includes('/api/lists/') && r.url().includes('/items/') && r.status() === 200),
        checkbox.click()
      ]);
      await page.waitForTimeout(100);
    }
    
    // "Slutförda"-sektionen är expanded by default, klicka INTE på den
    // Vänta på att klara varor dyker upp
    await expect(page.locator('text=Slutförda (5)').first()).toBeVisible({ timeout: 10000 });
    
    const completedItems = page.locator('.space-y-2.mt-2 > div').locator('input[type="checkbox"][checked]');
    await expect(completedItems).toHaveCount(5);
    
    const openItems = page.locator('.space-y-2 > div:has(input[type="checkbox"]:not([checked]))');
    await expect(openItems).toHaveCount(5);
    
    console.log("✅ Användarflöde: lista, 10 varor, stjärnor, klara, slutförda");
  });

  test("navigering: lista → varor → tillbaka till listor", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    
    await page.fill('input[placeholder="Ny lista"]', "Nav test");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    
    await page.locator('text=Nav test').click();
    await page.waitForTimeout(500);
    
    await page.fill('input[placeholder="Lägg till en vara..."]', "Test vara");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    
    await page.locator('button[aria-label="Tillbaka till listor"]').click();
    await page.waitForTimeout(3000);
    
    // Om vi inte är på listvyn, försök via JavaScript
    const listaInputVisible = await page.locator('input[placeholder="Ny lista"]').isVisible();
    if (!listaInputVisible) {
      await page.locator('button[aria-label="Tillbaka till listor"]').click();
      await page.waitForTimeout(2000);
    }

    await expect(page.locator('text=Nav test')).toBeVisible({ timeout: 15000 });
    
    console.log("✅ Navigering lista → varor → tillbaka fungerar");
  });

  test("navigering: texten Listor är klickbar", async ({ page, request }) => {
    const listName = "Klickyta " + Date.now();
    const listResponse = await request.post(API_URL + "/api/lists", {
      headers: { Authorization: `Bearer ${userToken}` },
      data: { name: listName },
    });
    expect(listResponse.ok()).toBeTruthy();

    await page.goto(BASE_URL);
    const listLink = page.getByText(listName, { exact: true });
    await expect(listLink).toBeVisible({ timeout: 10000 });
    await listLink.click();
    await expect(page.getByRole("heading", { name: listName })).toBeVisible();

    await page.getByText("Listor", { exact: true }).click();

    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(listName, { exact: true })).toBeVisible();
  });
});
