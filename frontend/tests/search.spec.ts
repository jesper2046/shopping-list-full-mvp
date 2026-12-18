// E2E tests for search items across all lists
// Run with: npx playwright test tests/search.spec.ts

import { test, expect } from "./fixtures/auth";

test.describe("Search items", () => {

  test.beforeEach(async ({ page, auth }) => {
    await auth.cleanupDb();
    await page.goto("/");
    await auth.clearAuth();
  });

  test("user can search for items across all lists and see which list they belong to", async ({ page, auth }) => {
    await auth.registerUser({ username: "search-user-" + Date.now(), email: "search-user@test.com", password: "TestPass123!", fullName: "Test User" });

    // Create two lists with items
    await page.fill('input[placeholder="New list"]', "Buy groceries");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Buy groceries"').click();
    await page.waitForTimeout(1000);

    await page.locator('input[placeholder="Add an item..."]').fill("Milk");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);

    await page.locator('input[placeholder="Add an item..."]').fill("Bread");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);

    // Go back to list view - wait for "New list" input to appear
    await page.locator('button[aria-label="Back to lists"]').click({ force: true });
    await page.waitForTimeout(2000);

    // If not on list view, try via JavaScript
    const listInputVisible = await page.locator('input[placeholder="New list"]').isVisible();
    if (!listInputVisible) {
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Back to lists"]') as HTMLElement | null;
        if (btn) btn.click();
      });
      await page.waitForTimeout(2000);
    }
    await expect(page.locator('input[placeholder="New list"]')).toBeVisible({ timeout: 15000 });

    // Create a second list
    await page.fill('input[placeholder="New list"]', "Buy building supplies");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Buy building supplies"').click();
    await page.waitForTimeout(1000);

    await page.locator('input[placeholder="Add an item..."]').fill("Screw");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);

    // Go back to list view
    await page.locator('button[aria-label="Back to lists"]').click({ force: true });
    await page.waitForTimeout(2000);
    await expect(page.locator('input[placeholder="New list"]')).toBeVisible({ timeout: 15000 });

    // Click search icon
    await page.locator('button[aria-label="Search"]').click({ force: true });
    await page.waitForTimeout(3000);

    // If search view doesn't open, try via JavaScript directly
    const searchVisible = await page.locator('input[placeholder="Search for item..."]').isVisible();
    if (!searchVisible) {
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Search"]') as HTMLElement | null;
        if (btn) btn.click();
      });
      await page.waitForTimeout(3000);
    }

    // Wait for search view to open and input field to become visible
    await page.locator('input[placeholder="Search for item..."]').waitFor({ state: 'visible', timeout: 10000 });

    // Search for "Milk"
    await page.locator('input[placeholder="Search for item..."]').fill("Milk");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Search result should show Milk and list "Buy groceries"
    await expect(page.locator('text="Milk"')).toBeVisible();
    await expect(page.locator('text="List: Buy groceries"')).toBeVisible();

    // Clear and search for "Screw"
    await page.locator('input[placeholder="Search for item..."]').fill("");
    await page.locator('input[placeholder="Search for item..."]').fill("Screw");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Search result should show Screw and list "Buy building supplies"
    await expect(page.locator('text="Screw"')).toBeVisible();
    await expect(page.locator('text="List: Buy building supplies"')).toBeVisible();

    console.log("✅ User can search for items and see which list they belong to");
  });

  test("search without hits shows no hits message", async ({ page, auth }) => {
    await auth.registerUser({ username: "search-empty-" + Date.now(), email: "search-empty@test.com", password: "TestPass123!", fullName: "Test User" });

    // Create a list without items
    await page.fill('input[placeholder="New list"]', "Empty list");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Click search icon
    await page.locator('button[aria-label="Search"]').click({ force: true });
    await page.waitForTimeout(3000);

    // If search view doesn't open, try via JavaScript directly
    const searchVisible = await page.locator('input[placeholder="Search for item..."]').isVisible();
    if (!searchVisible) {
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Search"]') as HTMLElement | null;
        if (btn) btn.click();
      });
      await page.waitForTimeout(3000);
    }

    // Wait for search view to open and input field to become visible
    await page.locator('input[placeholder="Search for item..."]').waitFor({ state: 'visible', timeout: 10000 });

    // Search for something that doesn't exist
    await page.locator('input[placeholder="Search for item..."]').fill("Non-existent item");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Should show no hits
    await expect(page.locator('text=/No (hits|results|matches) (for|found)/i')).toBeVisible();

    console.log("✅ Search without hits shows no hits message");
  });

});
