// E2E-tester för delning av listor mellan användare
// Kör med: npx playwright test tests/share.spec.ts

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

test.describe("Delning av listor mellan användare", () => {

  test("ägare ser dela-ikonen och kan öppna/stänga dela-modal", async ({ page, request }) => {
    await registerAndLogin(page, request, "share-owner");

    // Skapa en lista
    await page.fill('input[placeholder="Ny lista"]', "Delad lista");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Dela-ikonen ska vara synlig på listraden (ägare)
    const listRow = page.locator('text="Delad lista"').locator('xpath=ancestor::li');
    const shareBtn = listRow.locator('button[aria-label="Dela lista"]');
    await expect(shareBtn).toBeVisible();

    // Klicka på dela-ikonen
    await shareBtn.click();
    await page.waitForTimeout(500);

    // Dela-modal ska öppnas
    await expect(page.locator('h2:has-text("Dela")')).toBeVisible();
    await expect(page.locator('input[placeholder="t.ex. anna"]')).toBeVisible();
    await expect(page.locator('button:has-text("Bjud in")')).toBeVisible();

    // Stäng modal
    await page.locator('button[aria-label="Stäng"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('h2:has-text("Dela")')).not.toBeVisible();

    console.log("✅ Ägare ser dela-ikonen och kan öppna/stänga dela-modal");
  });

  test("två användare kan registreras och loggas in", async ({ page, request }) => {
    const { username: user1 } = await registerAndLogin(page, request, "share-user1");
    await page.evaluate(() => localStorage.removeItem("token"));
    await page.reload();
    await page.waitForTimeout(1000);

    const { username: user2 } = await registerAndLogin(page, request, "share-user2");

    expect(user1).not.toBe(user2);
    console.log("✅ Två användare kan registreras och loggas in");
  });

});
