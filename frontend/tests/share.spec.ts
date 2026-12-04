// E2E-tester för delning av listor mellan användare
// Kör med: npx playwright test tests/share.spec.ts

import { test, expect } from "./fixtures/auth";

test.describe("Delning av listor mellan användare", () => {

  test.beforeEach(async ({ page, auth }) => {
    await auth.cleanupDb();
    await page.goto("/");
    await auth.clearAuth();
  });

  test("ägare ser dela-ikonen och kan öppna/stänga dela-modal", async ({ page, auth }) => {
    await auth.registerUser({ username: "share-owner-" + Date.now(), email: "share-owner@test.com", password: "TestPass123!", fullName: "Share Owner" });

    // Skapa en lista
    await page.fill('input[placeholder="Ny lista"]', "Delad lista");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);
    // Vänta på att listan dyker upp I listvyn
    await expect(page.locator('ul li:has-text("Delad lista")')).toBeVisible({ timeout: 20000 });

    // Dela-ikonen ska vara synlig på listraden (ägare) - hitta via närmare relation
    const shareBtn = page.locator('ul li:has-text("Delad lista") button[aria-label="Dela lista"]').first();
    await expect(shareBtn).toBeVisible({ timeout: 10000 });

    // Klicka på dela-ikonen
    await shareBtn.click();
    await expect(page.locator('h2:has-text("Dela")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[placeholder="t.ex. anna"]')).toBeVisible();
    await expect(page.locator('button:has-text("Bjud in")')).toBeVisible();

    // Stäng modal
    await page.locator('button[aria-label="Stäng"]').click();
    await expect(page.locator('h2:has-text("Dela")')).not.toBeVisible({ timeout: 3000 });

    console.log("✅ Ägare ser dela-ikonen och kan öppna/stänga dela-modal");
  });

  test("två användare kan registreras och loggas in", async ({ auth }) => {
    const { user: user1 } = await auth.registerUser({ username: "share-user1-" + Date.now(), email: "share-user1@test.com", password: "TestPass123!", fullName: "Test User" });
    await auth.clearAuth();

    const { user: user2 } = await auth.registerUser({ username: "share-user2-" + Date.now(), email: "share-user2@test.com", password: "TestPass123!", fullName: "Test User" });

    expect(user1.id).not.toBe(user2.id);
    console.log("✅ Två användare kan registreras och loggas in");
  });

});
