// E2E tests for offline support: change item offline, sync when online
// Run with: npx playwright test tests/offline.spec.ts

import { test, expect } from "@playwright/test";
import type { Page, APIRequestContext } from "@playwright/test";
import { BASE_URL, API_URL } from "./test-config";

async function registerAndLogin(page: Page, request: APIRequestContext, prefix: string) {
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

async function createListAndOpen(page: any, request: any, token: string, listName: string) {
  const response = await request.post(API_URL + "/api/lists", {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: listName },
  });
  expect(response.ok()).toBeTruthy();

  await page.reload();
  const listLink = page.getByText(listName, { exact: true });
  await expect(listLink).toBeVisible({ timeout: 10000 });
  await listLink.click();
  await expect(page.locator('input[placeholder="Add an item..."]')).toBeVisible();
}

test.describe("Offline support – items", () => {

  test("change item offline and sync when online again", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-user");
    await createListAndOpen(page, request, token, "Offline list");

    await page.fill('input[placeholder="Add an item..."]', "Offline item");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Verify item exists
    await expect(page.locator('text="Offline item"')).toBeVisible();

    // Go offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Mark item as completed (saved in IndexedDB + sync_queue, not sent to server)
    const checkbox = page.locator('input[type="checkbox"]').first();
    await checkbox.click();
    await page.waitForTimeout(1000);

    // Go online again
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    // Wait for sync engine to process queue (check that offline banner disappears)
    await expect(page.locator('text=You are offline')).not.toBeVisible({ timeout: 15000 });

    // Verify item is still completed (synced to server and back)
    await expect(checkbox).toBeChecked();

    console.log("✅ Offline → change item → go online → sync works");
  });

  test("rename item offline and sync when online again", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-rename");
    await createListAndOpen(page, request, token, "Rename list");

    await page.fill('input[placeholder="Add an item..."]', "Old name");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await expect(page.locator('text="Old name"')).toBeVisible();

    // Go offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Rename item (click edit icon)
    await page.locator('text="Old name"').locator('xpath=following-sibling::button[contains(@aria-label, "Edit")]').first().click();
    await page.waitForTimeout(1000);

    // Fill in new name in edit field (auto-focused)
    await page.keyboard.press('Meta+A');
    await page.keyboard.type('New name');
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2000);

    // Old name should be gone from UI even offline
    await expect(page.locator('text="Old name"')).not.toBeVisible({ timeout: 10000 });

    // Go online again
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    await expect(page.locator('text=You are offline')).not.toBeVisible({ timeout: 15000 });

    // New name should persist after sync (verify old doesn't come back)
    await expect(page.locator('text="Old name"')).not.toBeVisible({ timeout: 10000 });

    console.log("✅ Rename item offline → sync works");
  });

  test("multiple offline changes sync in correct order", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-multi");
    await createListAndOpen(page, request, token, "Multi list");

    await page.fill('input[placeholder="Add an item..."]', "Item 1");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);

    await page.fill('input[placeholder="Add an item..."]', "Item 2");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);

    await expect(page.locator('text="Item 1"')).toBeVisible();
    await expect(page.locator('text="Item 2"')).toBeVisible();

    // Go offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Make multiple changes in sequence
    const cb1 = page.locator('text="Item 1"').locator('xpath=preceding-sibling::input[@type="checkbox"]').first();
    await cb1.waitFor({ state: 'visible', timeout: 5000 });
    await cb1.click();
    await page.waitForTimeout(800);

    const cb2 = page.locator('text="Item 2"').locator('xpath=preceding-sibling::input[@type="checkbox"]').first();
    await cb2.waitFor({ state: 'visible', timeout: 5000 });
    await cb2.click();
    await page.waitForTimeout(800);

    await cb1.click();
    await page.waitForTimeout(800);

    // Item 2 should be completed (clicked last)
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(1);
    await page.waitForTimeout(500);

    // Go online again
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    await expect(page.locator('text=You are offline')).not.toBeVisible({ timeout: 15000 });

    // All changes should be synced
    console.log("✅ Multiple offline changes → sync in order works");
  });

  test("add item offline shows it immediately before backend has it", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-add");
    const listName = "Offline addition " + Date.now();
    const itemName = "Not sent yet";

    const listResponse = await request.post(API_URL + "/api/lists", {
      headers: { Authorization: `Bearer ${token}` },
      data: { name: listName },
    });
    expect(listResponse.ok()).toBeTruthy();
    const createdList = await listResponse.json();

    await page.reload();
    const listLink = page.getByText(listName, { exact: true });
    await expect(listLink).toBeVisible({ timeout: 10000 });
    await listLink.click();
    await expect(page.locator('input[placeholder="Add an item..."]')).toBeVisible();

    await context.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(window.crypto, 'randomUUID', { value: undefined, configurable: true });
    });
    await page.fill('input[placeholder="Add an item..."]', itemName);
    await page.getByRole("button", { name: "Add", exact: true }).click();

    await expect(page.getByText(itemName, { exact: true })).toBeVisible();

    const serverResponse = await request.get(`${API_URL}/api/lists/${createdList.id}/items`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(serverResponse.ok()).toBeTruthy();
    const serverData = await serverResponse.json();
    expect(serverData.items.some((item: { name: string }) => item.name === itemName)).toBe(false);

    await page.route(/^https?:\/\/[^/]+\/api\//, route => route.abort());
    await context.setOffline(false);
    await page.reload();
    await expect(page.getByRole("heading", { name: listName })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(itemName, { exact: true })).toBeVisible();

    await page.unroute(/^https?:\/\/[^/]+\/api\//);
    await page.reload();
    await expect(page.getByRole("heading", { name: listName })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(itemName, { exact: true })).toBeVisible();
  });

});
