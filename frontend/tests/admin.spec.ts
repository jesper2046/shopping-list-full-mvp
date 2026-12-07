// E2E-tester för admin-inloggning och admin-funktioner
// Kör med: npx playwright test tests/admin.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5173";
const API_URL = "http://localhost:8000";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin";

let adminToken = "";
let adminUserId = 0;
let regularToken = "";
let regularUserId = 0;
let regularUsername = "";

test.use({ navigationTimeout: 30000, actionTimeout: 30000 });

test.describe("Admin – inloggning och funktioner", () => {

  test.beforeAll(async ({ request }) => {
    regularUsername = "user-e2e-" + Date.now();
    const regularPassword = "UserPass123!";

    const regAdmin = await request.post(API_URL + "/api/auth/register", {
      data: {
        username: ADMIN_USERNAME,
        email: "admin-" + Date.now() + "@e2e.test",
        password: ADMIN_PASSWORD,
        fullName: "Admin E2e",
      },
    });
    if (!regAdmin.ok()) {
      const body = await regAdmin.json();
      expect(body.error).toContain("Användarnamnet är redan upptaget");
    }

    const loginAdmin = await request.post(API_URL + "/api/auth/login", {
      data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
    });
    expect(loginAdmin.ok()).toBeTruthy();
    const adminBody = await loginAdmin.json();
    adminToken = adminBody.token;
    adminUserId = adminBody.user.id;
    expect(adminBody.user.username).toBe(ADMIN_USERNAME);

    const regUser = await request.post(API_URL + "/api/auth/register", {
      data: {
        username: regularUsername,
        email: "user-" + Date.now() + "@e2e.test",
        password: regularPassword,
        fullName: "Användare E2e",
      },
    });
    expect(regUser.ok()).toBeTruthy();

    const loginUser = await request.post(API_URL + "/api/auth/login", {
      data: { username: regularUsername, password: regularPassword },
    });
    expect(loginUser.ok()).toBeTruthy();
    const userBody = await loginUser.json();
    regularToken = userBody.token;
    regularUserId = userBody.user.id;

    await request.post(API_URL + "/api/lists", {
      headers: {
        Authorization: "Bearer " + regularToken,
        "Content-Type": "application/json",
      },
      data: { name: "Användarens lista" },
    });
  });

  test("admin kan logga in via API och få en giltig token", async ({ page }) => {
    expect(adminToken).toBeTruthy();
    expect(typeof adminToken).toBe("string");
    expect(adminToken.length).toBeGreaterThan(20);

    const me = await page.request.get(API_URL + "/api/auth/me", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(me.ok()).toBeTruthy();
    const meBody = await me.json();
    expect(meBody.user.username).toBe(ADMIN_USERNAME);

    console.log("✅ Admin-inloggning via API fungerar");
  });

  test("admin kan hämta alla användare via /api/admin/users", async ({ page }) => {
    const res = await page.request.get(API_URL + "/api/admin/users", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(res.ok()).toBeTruthy();
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(Array.isArray(body.users)).toBeTruthy();
    expect(body.users.length).toBeGreaterThan(0);
    expect(body.pagination).toBeDefined();
    expect(body.pagination.page).toBe(1);
    expect(body.pagination.limit).toBe(20);
    expect(body.pagination.total).toBeGreaterThanOrEqual(2);

    console.log("✅ Admin ser alla användare (paginering):", body.pagination.total, "totalt, sida", body.pagination.page);
  });

  test("vanlig användare får 403 på admin-endpoints (negativt)", async ({ page }) => {
    const res = await page.request.get(API_URL + "/api/admin/users", {
      headers: { Authorization: "Bearer " + regularToken },
    });
    expect(res.status()).toBe(403);

    const body = await res.json();
    expect(body.error).toContain("Admin");

    console.log("✅ Icke-admin blockeras från admin-endpoints");
  });
});
