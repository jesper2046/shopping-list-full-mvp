// E2E tests for sharing lists between users
// Run with: npx playwright test tests/share.spec.ts

import { test, expect } from "./fixtures/auth";

test.describe("Sharing lists between users", () => {

  test.beforeEach(async ({ page, auth }) => {
    await auth.cleanupDb();
    await page.goto("/");
    await auth.clearAuth();
  });

  test("owner sees share icon and can open/close share modal", async ({ page, auth }) => {
    await auth.registerUser({ username: "share-owner-" + Date.now(), email: "share-owner@test.com", password: "TestPass123!", fullName: "Share Owner" });

    // Create a list
    await page.fill('input[placeholder="New list"]', "Shared list");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);
    // Wait for list to appear in list view
    await expect(page.locator('ul li:has-text("Shared list")')).toBeVisible({ timeout: 20000 });

    // Share icon should be visible on list row (owner) - find via close relation
    const shareBtn = page.locator('ul li:has-text("Shared list") button[aria-label="Share list"]').first();
    await expect(shareBtn).toBeVisible({ timeout: 10000 });

    // Click share icon
    await shareBtn.click();
    await expect(page.locator('h2:has-text("Share")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[placeholder="e.g. anna"]')).toBeVisible();
    await expect(page.locator('button:has-text("Invite")')).toBeVisible();

    // Close modal
    await page.locator('button[aria-label="Close"]').click();
    await expect(page.locator('h2:has-text("Share")')).not.toBeVisible({ timeout: 3000 });

    console.log("✅ Owner sees share icon and can open/close share modal");
  });

  test("two users can register and log in", async ({ auth }) => {
    const { user: user1 } = await auth.registerUser({ username: "share-user1-" + Date.now(), email: "share-user1@test.com", password: "TestPass123!", fullName: "Test User" });
    await auth.clearAuth();

    const { user: user2 } = await auth.registerUser({ username: "share-user2-" + Date.now(), email: "share-user2@test.com", password: "TestPass123!", fullName: "Test User" });

    expect(user1.id).not.toBe(user2.id);
    console.log("✅ Two users can register and log in");
  });

});
