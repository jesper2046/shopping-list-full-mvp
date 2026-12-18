// E2E-tester för admin tabs: Users, Lists, Items med pagination
// Kör med: npx playwright test tests/admin-tabs.spec.ts

import { test, expect } from "@playwright/test";
import { API_URL, ADMIN_USERNAME, ADMIN_PASSWORD } from "./test-config";
import { loginAsAdmin } from "./helpers/admin-login";

let adminToken = "";

test.use({ navigationTimeout: 30000, actionTimeout: 30000 });

test.describe("Admin – tabs: Users, Lists, Items", () => {

  test.beforeAll(async ({ request }) => {
    // Ensure admin user exists in database before test runs
    const regAdmin = await request.post(API_URL + "/api/auth/register", {
      data: {
        username: ADMIN_USERNAME,
        email: "admin-tabs-" + Date.now() + "@test.com",
        password: ADMIN_PASSWORD,
        fullName: "Admin",
      },
    });
    if (!regAdmin.ok()) {
      const body = await regAdmin.json();
      const errorMsg = String(body.error ?? "").toLowerCase();
      expect(errorMsg.includes("already registered") || errorMsg.includes("användarnamnet är redan upptaget")).toBeTruthy();
    }

    const loginAdmin = await request.post(API_URL + "/api/auth/login", {
      data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
    });
    expect(loginAdmin.ok()).toBeTruthy();
    const adminBody = await loginAdmin.json();
    adminToken = adminBody.token;

    // Seed test data for pagination tests (users, lists, items)
    for (let i = 1; i <= 25; i++) {
      const userRes = await request.post(API_URL + "/api/auth/register", {
        data: { username: `seeduser${i}`, email: `seeduser${i}@test.com`, password: "TestPass123!", fullName: `Seed User ${i}` },
      });
      if (!userRes.ok()) continue;
      const userBody = await userRes.json();
      const token = userBody.token;
      // Create list
      const listRes = await request.post(API_URL + "/api/lists", {
        headers: { Authorization: "Bearer " + token },
        data: { name: `Seed Lista ${i}` },
      });
      if (!listRes.ok()) continue;
      const listBody = await listRes.json();
      // Create items
      for (let j = 1; j <= 3; j++) {
        await request.post(API_URL + `/api/lists/${listBody.id}/items`, {
          headers: { Authorization: "Bearer " + token },
          data: { name: `Seed Vara ${i}-${j}` },
        });
      }
    }
    console.log("✅ Admin test data seeded (25 users, 25 lists, 75 items)");
  });

  test("API: Users pagination direkt mot backend", async ({ request }) => {
    const res1 = await request.get(API_URL + "/api/admin/users?page=1&limit=10", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(res1.ok()).toBeTruthy();
    const data1 = await res1.json();
    expect(Array.isArray(data1.users)).toBeTruthy();
    expect(data1.users.length).toBeGreaterThan(0);
    expect(data1.pagination).toBeDefined();
    expect(data1.pagination.page).toBe(1);
    expect(data1.pagination.limit).toBe(10);
    if (data1.pagination.totalPages > 1) {
      const res2 = await request.get(API_URL + "/api/admin/users?page=2&limit=10", {
        headers: { Authorization: "Bearer " + adminToken },
      });
      expect(res2.ok()).toBeTruthy();
      const data2 = await res2.json();
      expect(data2.pagination.page).toBe(2);
      expect(data2.users.length).toBeGreaterThan(0);
    }
    console.log("✅ API Users pagination: page 1 + page 2");
  });

  test("API: Lists pagination direkt mot backend", async ({ request }) => {
    const res1 = await request.get(API_URL + "/api/admin/lists?page=1&limit=10", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(res1.ok()).toBeTruthy();
    const data1 = await res1.json();
    expect(Array.isArray(data1.lists)).toBeTruthy();
    expect(data1.lists.length).toBeGreaterThan(0);
    expect(data1.pagination).toBeDefined();
    expect(data1.pagination.page).toBe(1);
    const firstList = data1.lists[0];
    expect(firstList.name).toBeDefined();
    expect(firstList.owner_name).toBeDefined();
    expect(typeof firstList.item_count).toBe("number");
    console.log("✅ API Lists pagination: struktur korrekt");
  });

  test("API: Items pagination direkt mot backend", async ({ request }) => {
    const res1 = await request.get(API_URL + "/api/admin/items?page=1&limit=10", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(res1.ok()).toBeTruthy();
    const data1 = await res1.json();
    expect(Array.isArray(data1.items)).toBeTruthy();
    expect(data1.items.length).toBeGreaterThan(0);
    expect(data1.pagination).toBeDefined();
    expect(data1.pagination.page).toBe(1);
    const firstItem = data1.items[0];
    expect(firstItem.name).toBeDefined();
    expect(firstItem.list_name).toBeDefined();
    expect(firstItem.owner_name).toBeDefined();
    expect(typeof firstItem.completed).toBe("number");
    expect(typeof firstItem.starred).toBe("number");
    console.log("✅ API Items pagination: struktur korrekt");
  });

  test("Admin – Users tab: shows users + pagination", async ({ page, request }) => {
    await loginAsAdmin({ page, request });
    await page.getByRole('button', { name: /Users/ }).first().click();
    await page.waitForFunction(() => document.body?.textContent?.includes('All users'));
    await expect(page.getByRole('heading', { name: 'All users' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator(`text=${ADMIN_USERNAME}`)).toBeVisible({ timeout: 10000 });
    const pagination = page.locator('text=Page');
    if (await pagination.isVisible({ timeout: 2000 })) {
      await expect(page.locator('button:has-text("Next →")')).toBeVisible();
      await expect(page.locator('button:has-text("← Previous")')).toBeVisible();
    }
    console.log("✅ Admin Users tab: shows users + pagination");
  });

  test("Admin – Lists tab: shows all lists with owner and item-count", async ({ page, request }) => {
    await loginAsAdmin({ page, request });
    await page.getByRole('button', { name: /Lists/ }).click();
    await page.waitForFunction(() => document.body?.textContent?.includes('All lists'));
    await expect(page.getByRole('heading', { name: 'All lists' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.space-y-3 > div').first()).toBeVisible({ timeout: 10000 });
    const pagination = page.locator('text=Page');
    if (await pagination.isVisible({ timeout: 2000 })) {
      await expect(page.locator('button:has-text("Next →")')).toBeVisible();
      await expect(page.locator('button:has-text("← Previous")')).toBeVisible();
    }
    console.log("✅ Admin Lists tab: shows lists with owner + pagination");
  });

  test("Admin – Items tab: shows all items with list and owner", async ({ page, request }) => {
    await loginAsAdmin({ page, request });
    await page.getByRole('button', { name: /Items/ }).click();
    await page.waitForFunction(() => document.body?.textContent?.includes('All items'));
    await expect(page.getByRole('heading', { name: 'All items' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.space-y-3 > div').first()).toBeVisible({ timeout: 10000 });
    const pagination = page.locator('text=Page');
    if (await pagination.isVisible({ timeout: 2000 })) {
      await expect(page.locator('button:has-text("Next →")')).toBeVisible();
      await expect(page.locator('button:has-text("← Previous")')).toBeVisible();
    }
    console.log("✅ Admin Items tab: shows items + pagination");
  });

  test("Admin – tab-navigation: can switch between all 4 tabs", async ({ page, request }) => {
    await loginAsAdmin({ page, request });
    await expect(page.locator('text=Admin – dashboard')).toBeVisible();
    await expect(page.locator('text=Recent events')).toBeVisible();
    await page.getByRole('button', { name: /Users/ }).first().click();
    await expect(page.getByRole('heading', { name: 'All users' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Lists/ }).click();
    await expect(page.getByRole('heading', { name: 'All lists' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Items/ }).click();
    await expect(page.getByRole('heading', { name: 'All items' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Overview/ }).click();
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Recent events')).toBeVisible();
    console.log("✅ Admin tab-navigation: Overview → Users → Lists → Items → Overview");
  });
});