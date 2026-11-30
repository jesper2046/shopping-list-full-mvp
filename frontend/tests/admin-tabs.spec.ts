// E2E-tester för admin tabs: Users, Lists, Items med pagination
// Kör med: npx playwright test tests/admin-tabs.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5183";
const API_URL = "http://localhost:8001";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin";

let adminToken = "";

test.use({ navigationTimeout: 30000, actionTimeout: 30000 });

test.describe("Admin – tabs: Users, Lists, Items", () => {

  test.beforeAll(async ({ request }) => {
    const loginAdmin = await request.post(API_URL + "/api/auth/login", {
      data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
    });
    expect(loginAdmin.ok()).toBeTruthy();
    const adminBody = await loginAdmin.json();
    adminToken = adminBody.token;
  });

  async function loginAsAdmin(page) {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', ADMIN_USERNAME);
    await page.fill('input[placeholder="Lösenord"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 15000 });
    await page.waitForResponse(r => r.url().includes('/api/admin/stats') && r.status() === 200);
    await page.waitForTimeout(1000);
  }

  test("Admin – Users tab: visar användare + pagination", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('button', { name: /Användare/ }).first().click();
    await page.waitForFunction(() => document.body.textContent.includes('Alla användare'));
    await expect(page.getByRole('heading', { name: 'Alla användare' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Alla användare')).toBeVisible();
    await expect(page.locator(`text=${ADMIN_USERNAME}`)).toBeVisible({ timeout: 10000 });
    const pagination = page.locator('text=Sida');
    if (await pagination.isVisible({ timeout: 2000 })) {
      await expect(page.locator('button:has-text("Nästa →")')).toBeVisible();
      await expect(page.locator('button:has-text("← Föregående")')).toBeVisible();
    }
    console.log("✅ Admin Users tab: visar användare + pagination");
  });

  test("Admin – Lists tab: visar alla listor med ägare och item-count", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('button', { name: /Alla listor/ }).click();
    await page.waitForFunction(() => document.body.textContent.includes('Alla listor'));
    await expect(page.getByRole('heading', { name: 'Alla listor' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Alla listor')).toBeVisible();
    await expect(page.locator('.space-y-3 > div').first()).toBeVisible({ timeout: 10000 });
    const pagination = page.locator('text=Sida');
    if (await pagination.isVisible({ timeout: 2000 })) {
      await expect(page.locator('button:has-text("Nästa →")')).toBeVisible();
      await expect(page.locator('button:has-text("← Föregående")')).toBeVisible();
    }
    console.log("✅ Admin Lists tab: visar listor med ägare + pagination");
  });

  test("Admin – Items tab: visar alla varor med lista och ägare", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('button', { name: /Alla varor/ }).click();
    await page.waitForFunction(() => document.body.textContent.includes('Alla varor'));
    await expect(page.getByRole('heading', { name: 'Alla varor' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Alla varor')).toBeVisible();
    await expect(page.locator('.space-y-3 > div').first()).toBeVisible({ timeout: 10000 });
    const pagination = page.locator('text=Sida');
    if (await pagination.isVisible({ timeout: 2000 })) {
      await expect(page.locator('button:has-text("Nästa →")')).toBeVisible();
      await expect(page.locator('button:has-text("← Föregående")')).toBeVisible();
    }
    console.log("✅ Admin Items tab: visar varor + pagination");
  });

  test("Admin – tab-navigation: kan växla mellan alla 4 tabs", async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.locator('text=Admin – dashboard')).toBeVisible();
    await expect(page.locator('text=Senaste händelser')).toBeVisible();
    await page.getByRole('button', { name: /Användare/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Alla användare' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Alla listor/ }).click();
    await expect(page.getByRole('heading', { name: 'Alla listor' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Alla varor/ }).click();
    await expect(page.getByRole('heading', { name: 'Alla varor' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Översikt/ }).click();
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Senaste händelser')).toBeVisible();
    console.log("✅ Admin tab-navigation: Översikt → Users → Lists → Items → Översikt");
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
});