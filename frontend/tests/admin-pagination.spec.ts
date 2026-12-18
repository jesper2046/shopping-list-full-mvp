// E2E-tester för admin pagination (recent events sida 1→2→1)
// Kör med: npx playwright test tests/admin-pagination.spec.ts

import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin-login";
import { API_URL, ADMIN_USERNAME, ADMIN_PASSWORD } from "./test-config";


let adminToken = "";
let regularToken = "";
let regularUsername = "";

test.use({ navigationTimeout: 30000, actionTimeout: 30000 });

test.describe("Admin – recent events pagination", () => {

  test.beforeAll(async ({ request }) => {
    regularUsername = "user-pagination-" + Date.now();
    const regularPassword = "UserPass123!";

    // Registrera admin om inte finns
    const regAdmin = await request.post(API_URL + "/api/auth/register", {
      data: { username: ADMIN_USERNAME, email: "admin-pag-" + Date.now() + "@test.com", password: ADMIN_PASSWORD, fullName: "Admin" },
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

    // Skapa test-användare
    const regUser = await request.post(API_URL + "/api/auth/register", {
      data: { username: regularUsername, email: regularUsername + "@test.com", password: regularPassword, fullName: "Pagination User" },
    });
    expect(regUser.ok()).toBeTruthy();

    const loginUser = await request.post(API_URL + "/api/auth/login", {
      data: { username: regularUsername, password: regularPassword },
    });
    expect(loginUser.ok()).toBeTruthy();
    const userBody = await loginUser.json();
    regularToken = userBody.token;

    // Skapa en lista med 15 varor (för att få >10 events)
    const listRes = await request.post(API_URL + "/api/lists", {
      headers: { Authorization: "Bearer " + regularToken, "Content-Type": "application/json" },
      data: { name: "Pagination lista" },
    });
    expect(listRes.ok()).toBeTruthy();
    const listData = await listRes.json();
    const listId = listData.id;

    // Skapa 15 varor
    for (let i = 1; i <= 15; i++) {
      await request.post(API_URL + "/api/lists/" + listId + "/items", {
        headers: { Authorization: "Bearer " + regularToken, "Content-Type": "application/json" },
        data: { name: "Pagination item " + i },
      });
    }
  });

  test("API: recent events pagination direkt mot backend", async ({ request }) => {
    // Sida 1
    const res1 = await request.get(API_URL + "/api/admin/recent?page=1&limit=10", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(res1.ok()).toBeTruthy();
    const data1 = await res1.json();
    expect(data1.recent.length).toBe(10);
    expect(data1.pagination.page).toBe(1);
    expect(data1.pagination.totalPages).toBeGreaterThanOrEqual(2);

    // Sida 2
    const res2 = await request.get(API_URL + "/api/admin/recent?page=2&limit=10", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(res2.ok()).toBeTruthy();
    const data2 = await res2.json();
    expect(data2.recent.length).toBeGreaterThan(0);
    expect(data2.pagination.page).toBe(2);

    console.log("✅ API pagination: total=" + data1.pagination.total + ", pages=" + data1.pagination.totalPages);
  });

  test("admin recent events: page 1 shows 10 latest, page 2 shows older (incl. list creation)", async ({ page, request }) => {
    await loginAsAdmin({ page, request });

    // Verify page 1 - should show 10 items (latest first)
    await expect(page.locator('text=Recent events')).toBeVisible();
    
    // Count events on page 1
    const page1Events = page.locator('.space-y-2 > div:has-text("Pagination item")');
    const count1 = await page1Events.count();
    expect(count1).toBe(10);
    
    // First should be "Pagination item 15" (newest)
    await expect(page.locator('text=Pagination item 15').first()).toBeVisible();

    // Click "Next →"
    await page.locator('button:has-text("Next →")').click();
    await page.waitForResponse(r => r.url().includes('/api/admin/recent?page=2') && r.status() === 200);
    await page.waitForTimeout(500);

    // Verify page 2 - should show remaining 5 items + list creation + user creation
    const page2Events = page.locator('.space-y-2 > div');
    const count2 = await page2Events.count();
    expect(count2).toBeGreaterThanOrEqual(5); // at least 5 items + list + user

    // First on page 2 should be list creation "Pagination list"
    await expect(page.locator('text=Pagination list').first()).toBeVisible();

    // Click "← Previous"
    await page.locator('button:has-text("← Previous")').click();
    await page.waitForResponse(r => r.url().includes('/api/admin/recent?page=1') && r.status() === 200);
    await page.waitForTimeout(1500);

    // Back on page 1
    const backToPage1 = page.locator('.space-y-2 > div:has-text("Pagination item")');
    await expect(backToPage1).toHaveCount(10);
    await expect(page.locator('text=Pagination item 15').first()).toBeVisible();

    console.log("✅ Admin pagination: page 1 (10 items) → page 2 (list + others) → page 1 works");
  });
});
