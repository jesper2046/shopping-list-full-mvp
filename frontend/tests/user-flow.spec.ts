// E2E-tester för användarflöde: skapa lista, lägg till varor, markera klara, stjärnmärkning
// Kör med: npx playwright test tests/user-flow.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5183";
const API_URL = "http://localhost:8001";

let userToken = "";
let username = "";

async function registerAndLogin(page, request) {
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
  await page.evaluate((t) => localStorage.setItem("token", t), userToken);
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
    await page.waitForTimeout(500);
    
    for (let i = 1; i <= 10; i++) {
      await expect(page.locator('input[placeholder="Lägg till en vara"]')).toBeVisible();
      await page.fill('input[placeholder="Lägg till en vara"]', "Vara " + i);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
    }
    
    const items = page.locator('.space-y-2 > div:has(input[type="checkbox"])');
    await expect(items).toHaveCount(10);
    
    for (let i = 2; i <= 10; i += 2) {
      await page.locator('text=Vara ' + i).locator('..').locator('button:has-text("☆")').click();
      await page.waitForTimeout(100);
    }
    
    for (let i = 1; i <= 5; i++) {
      await page.locator('text=Vara ' + i).locator('..').locator('input[type="checkbox"]').check();
      await page.waitForTimeout(100);
    }
    
    await expect(page.locator('text=Slutförda')).toBeVisible();
    await page.locator('text=Slutförda').click();
    await page.waitForTimeout(500);
    
    const completedItems = page.locator('text=Slutförda').locator('..').locator('input[type="checkbox"][checked]');
    await expect(completedItems).toHaveCount(5);
    
    const openItems = page.locator('.space-y-2 > div:has(input[type="checkbox"]:not([checked]))');
    await expect(openItems).toHaveCount(5);
    
    console.log("✅ Användarflöde: lista, 10 varor, stjärnor, klara, slutförda");
  });

  test("dark mode toggle i användarmenyn", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    
    await page.fill('input[placeholder="Ny lista"]', "Dark mode test");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    
    await page.locator('button[aria-label="Användarmeny"]').click();
    await page.waitForTimeout(300);
    
    const darkModeLabel = page.locator('text=Mörkt läge');
    await expect(darkModeLabel).toBeVisible();
    
    await darkModeLabel.locator('..').locator('input[type="checkbox"]').click();
    await page.waitForTimeout(500);
    
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).not.toBe("rgb(10, 10, 10)");
    
    await darkModeLabel.locator('..').locator('input[type="checkbox"]').click();
    await page.waitForTimeout(500);
    
    const bg2 = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg2).toBe("rgb(10, 10, 10)");
    
    console.log("✅ Dark mode toggle fungerar i användarmenyn");
  });

  test("navigering: lista → varor → tillbaka till listor", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    
    await page.fill('input[placeholder="Ny lista"]', "Nav test");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    
    await page.locator('text=Nav test').click();
    await page.waitForTimeout(500);
    
    await page.fill('input[placeholder="Lägg till en vara"]', "Test vara");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    
    await page.locator('button:has-text("<")').click();
    await page.waitForTimeout(500);
    
    await expect(page.locator('text=Nav test')).toBeVisible();
    
    console.log("✅ Navigering lista → varor → tillbaka fungerar");
  });
});
