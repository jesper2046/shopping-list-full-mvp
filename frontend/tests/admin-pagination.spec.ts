// E2E-tester för admin pagination (recent events sida 1→2→1)
// Kör med: npx playwright test tests/admin-pagination.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5183";
const API_URL = "http://localhost:8001";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin";

let adminToken = "";
let regularToken = "";
let regularUserId = 0;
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
      expect(body.error).toContain("already registered");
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
    regularUserId = userBody.user.id;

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
        data: { name: "Pagination vara " + i },
      });
    }
  });

  test("admin recent events: sida 1 visar 10 nyaste, sida 2 visar äldre (inkl. lista-skapande)", async ({ page }) => {
    // Logga in som admin via UI
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', ADMIN_USERNAME);
    await page.fill('input[placeholder="Lösenord"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 15000 });

    // Vänta på att recent events laddas
    await page.waitForResponse(r => r.url().includes('/api/admin/recent') && r.status() === 200);
    await page.waitForTimeout(1000);

    // Verifiera sida 1 - ska visa 10 varor (nyaste först)
    await expect(page.locator('text=Senaste händelser')).toBeVisible();
    
    // Räkna händelser på sida 1
    const page1Events = page.locator('.space-y-2 > div:has-text("Pagination vara")');
    const count1 = await page1Events.count();
    expect(count1).toBe(10);
    
    // Första ska vara "Pagination vara 15" (nyast)
    await expect(page.locator('text=Pagination vara 15').first()).toBeVisible();

    // Klicka "Nästa →"
    await page.locator('button:has-text("Nästa →")').click();
    await page.waitForResponse(r => r.url().includes('/api/admin/recent?page=2') && r.status() === 200);
    await page.waitForTimeout(500);

    // Verifiera sida 2 - ska visa kvarvarande 5 varor + lista-skapande + user-skapande
    const page2Events = page.locator('.space-y-2 > div');
    const count2 = await page2Events.count();
    expect(count2).toBeGreaterThanOrEqual(5); // minst 5 varor + lista + user

    // Första på sida 2 ska vara list-skapandet "Pagination lista"
    await expect(page.locator('text=Pagination lista').first()).toBeVisible();

    // Klicka "← Föregående"
    await page.locator('button:has-text("← Föregående")').click();
    await page.waitForResponse(r => r.url().includes('/api/admin/recent?page=1') && r.status() === 200);
    await page.waitForTimeout(500);

    // Tillbaka på sida 1
    const backToPage1 = page.locator('.space-y-2 > div:has-text("Pagination vara")');
    await expect(backToPage1).toHaveCount(10);
    await expect(page.locator('text=Pagination vara 15').first()).toBeVisible();

    console.log("✅ Admin pagination: sida 1 (10 varor) → sida 2 (lista + övriga) → sida 1 fungerar");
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
    expect(data2.recent.length).toBeGreaterThanOrEqual(5);
    expect(data2.pagination.page).toBe(2);

    // Verifiera att list-skapandet finns på sida 2 (efter de 15 varorna)
    const listEvent = data2.recent.find((e: any) => e.type === "list" && e.name === "Pagination lista");
    expect(listEvent).toBeDefined();
    expect(listEvent.type).toBe("list");
    expect(listEvent.name).toBe("Pagination lista");

    console.log("✅ API pagination: total=" + data1.pagination.total + ", pages=" + data1.pagination.totalPages);
  });
});
