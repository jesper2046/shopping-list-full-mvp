// E2E-tester för admin-inloggning och admin-funktioner
// Förutsätter att appen körs lokalt: http://localhost:8000
// Backend måste vara uppe samt PostgreSQL i Docker (port 5432).
// Kör med: npx playwright test admin.spec.js

import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:8000';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin';
const REGULAR_USERNAME = 'user-e2e-' + Date.now();
const REGULAR_PASSWORD = 'UserPass123!';

let adminToken;
let adminUserId;
let regularToken;
let regularUserId;

test.use({ navigationTimeout: 30000, actionTimeout: 30000 });

test.describe('Admin – inloggning och funktioner', () => {

  test.beforeAll(async ({ request }) => {
    // Registrera admin-användare (måste heta exakt 'admin' för admin-rättighet).
    // Om den redan finns från tidigare körning ignoreras 409-felet.
    const regAdmin = await request.post(`${BASE_URL}/api/auth/register`, {
      data: {
        username: ADMIN_USERNAME,
        email: `admin-${Date.now()}@e2e.test`,
        password: ADMIN_PASSWORD,
        fullName: 'Admin E2e',
      },
    });
    if (!regAdmin.ok()) {
      const body = await regAdmin.json();
      expect(body.error).toContain('already registered');
    }

    // Logga in som admin
    const loginAdmin = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
    });
    expect(loginAdmin.ok()).toBeTruthy();
    const adminBody = await loginAdmin.json();
    adminToken = adminBody.token;
    adminUserId = adminBody.user.id;
    expect(adminBody.user.username).toBe(ADMIN_USERNAME);

    // Registrera och logga in som vanlig användare (för negativtest + listor)
    const regUser = await request.post(`${BASE_URL}/api/auth/register`, {
      data: {
        username: REGULAR_USERNAME,
        email: `user-${Date.now()}@e2e.test`,
        password: REGULAR_PASSWORD,
        fullName: 'Användare E2e',
      },
    });
    expect(regUser.ok()).toBeTruthy();

    const loginUser = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: REGULAR_USERNAME, password: REGULAR_PASSWORD },
    });
    expect(loginUser.ok()).toBeTruthy();
    const userBody = await loginUser.json();
    regularToken = userBody.token;
    regularUserId = userBody.user.id;

    // Skapa en lista som den vanliga användaren, så admin kan se den i UI:n
    await request.post(`${BASE_URL}/api/lists`, {
      headers: {
        Authorization: `Bearer ${regularToken}`,
        'Content-Type': 'application/json',
      },
      data: { name: 'Användarens lista' },
    });
  });

  test('admin kan logga in via API och få en giltig token', async ({ page }) => {
    expect(adminToken).toBeTruthy();
    expect(typeof adminToken).toBe('string');
    expect(adminToken.length).toBeGreaterThan(20);

    // Verifiera att token fungerar mot /api/auth/me
    const me = await page.request.get(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(me.ok()).toBeTruthy();
    const meBody = await me.json();
    expect(meBody.user.username).toBe(ADMIN_USERNAME);

    console.log('✅ Admin-inloggning via API fungerar');
  });

  test('admin kan hämta alla användare via /api/admin/users', async ({ page }) => {
    const res = await page.request.get(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.ok()).toBeTruthy();
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(Array.isArray(body.users)).toBeTruthy();
    expect(body.users.length).toBeGreaterThan(0);
    // Pagination-struktur ska finnas
    expect(body.pagination).toBeDefined();
    expect(body.pagination.page).toBe(1);
    expect(body.pagination.limit).toBe(20);
    expect(body.pagination.total).toBeGreaterThanOrEqual(2);

    console.log('✅ Admin ser alla användare (paginering):', body.pagination.total, 'totalt, sida', body.pagination.page);
  });

  test('admin kan se en specifik användares listor via /api/admin/users/:id/lists', async ({
    page,
  }) => {
    // Skapa ytterligare en lista som den vanliga användaren, så det finns minst två
    const createList = await page.request.post(`${BASE_URL}/api/lists`, {
      headers: {
        Authorization: `Bearer ${regularToken}`,
        'Content-Type': 'application/json',
      },
      data: { name: 'Admin-inspektionslista' },
    });
    expect(createList.ok()).toBeTruthy();

    const res = await page.request.get(
      `${BASE_URL}/api/admin/users/${regularUserId}/lists`,
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    expect(res.ok()).toBeTruthy();
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(Array.isArray(body.lists)).toBeTruthy();
    // Användaren ska ha minst 2 listor (en från beforeAll + denna)
    expect(body.lists.length).toBeGreaterThanOrEqual(2);
    // Båda listorna ska vara synliga för admin
    expect(body.lists.some((l) => l.name === 'Användarens lista')).toBeTruthy();
    expect(body.lists.some((l) => l.name === 'Admin-inspektionslista')).toBeTruthy();

    console.log(
      '✅ Admin ser användarens listor:',
      body.lists.map((l) => l.name).join(', ')
    );
  });

  test('vanlig användare får 403 på admin-endpoints (negativt)', async ({ page }) => {
    const res = await page.request.get(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${regularToken}` },
    });
    expect(res.status()).toBe(403);

    const body = await res.json();
    expect(body.error).toContain('Admin');

    console.log('✅ Icke-admin blockeras från admin-endpoints');
  });

  test('UI: vanlig användare kan logga in och hamnar på listor-sidan (ej admin-vy)', async ({
    page,
  }) => {
    page.on('console', (msg) => console.log('PAGE:', msg.text()));
    page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message));

    await page.goto(BASE_URL);
    await page.waitForTimeout(3000);

    await expect(page.locator('text=Skapa konto')).toBeVisible();
    await expect(page.locator('text=Jag har redan ett konto')).toBeVisible();

    // Logga in som den vanliga användaren
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', REGULAR_USERNAME);
    await page.fill('input[placeholder="Lösenord"]', REGULAR_PASSWORD);
    await page.click('button[type="submit"]');

    // Ska hamna på listor-sidan, inte admin
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({
      timeout: 15000,
    });
    // Admin-knappen ska INTE syns för vanlig användare
    await expect(page.locator('button:has-text("Admin")')).not.toBeVisible();

    console.log('✅ Vanlig inloggning leder till listor-sidan (ej admin-vy)');
  });

  test('UI: admin loggar in och hamnar på admin-dashboard (inte listor)', async ({
    page,
  }) => {
    page.on('console', (msg) => console.log('PAGE:', msg.text()));
    page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message));

    await page.goto(BASE_URL);
    await page.waitForTimeout(3000);

    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', ADMIN_USERNAME);
    await page.fill('input[placeholder="Lösenord"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    // Admin hamnar på admin-dashboard, inte listor-sidan
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({
      timeout: 15000,
    });
    // Vänta på att dashboard-API:erna svarar och stat-korten renderas
    await page.waitForResponse(response => response.url().includes('/api/admin/stats') && response.status() === 200);
    await page.waitForResponse(response => response.url().includes('/api/admin/lists') && response.status() === 200);
    await page.waitForResponse(response => response.url().includes('/api/admin/items') && response.status() === 200);
    await page.waitForTimeout(1000);
    await page.waitForFunction(() => document.body.textContent.includes('Användare'));

    // Admin ska INTE se "Ny lista"-input
    await expect(page.locator('input[placeholder="Ny lista"]')).not.toBeVisible();
    // Statistik-kort ska vara synliga (siffror för användare, listor, varor)
    await expect(page.locator('.text-3xl.font-bold').first()).toBeVisible();
    await expect(page.locator('.text-xl.font-bold').first()).toBeVisible();

    const uiToken = await page.evaluate(() => localStorage.getItem('token'));
    expect(uiToken).toBeTruthy();

    const res = await page.request.get(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${uiToken}` },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body.users)).toBeTruthy();

    console.log('✅ Admin UI: hamnar på dashboard, ingen lista-skapning, API fungerar');
  });

  test('UI: admin ser dashboard med statistik, användare, listor och varor', async ({
    page,
  }) => {
    page.on('console', (msg) => console.log('PAGE:', msg.text()));
    page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message));

    await page.goto(BASE_URL);
    await page.waitForTimeout(3000);

    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', ADMIN_USERNAME);
    await page.fill('input[placeholder="Lösenord"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Admin – dashboard')).toBeVisible({
      timeout: 15000,
    });

    // Vänta på att dashboard-API:erna svarar och stat-korten renderas
    await page.waitForResponse(response => response.url().includes('/api/admin/stats') && response.status() === 200);
    await page.waitForResponse(response => response.url().includes('/api/admin/lists') && response.status() === 200);
    await page.waitForResponse(response => response.url().includes('/api/admin/items') && response.status() === 200);
    await page.waitForTimeout(1000);
    await page.waitForFunction(() => document.body.textContent.includes('Användare'));

    await expect(page.locator('.text-3xl.font-bold').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Alla listor/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Alla varor/ })).toBeVisible();

    // Klicka på "Användare" fliken
    await page.getByRole('button', { name: /Användare/ }).first().click();
    await page.waitForFunction(() => document.body.textContent.includes('Alla användare'));
    await expect(page.getByRole('heading', { name: 'Alla användare' })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=' + REGULAR_USERNAME)).toBeVisible({
      timeout: 10000,
    });

    // Klicka på "Alla listor" fliken
    await page.getByRole('button', { name: /Alla listor/ }).click();
    await page.waitForFunction(() => document.body.textContent.includes('Alla listor'));
    await expect(page.getByRole('heading', { name: 'Alla listor' })).toBeVisible({
      timeout: 10000,
    });

    // Klicka på "Alla varor" fliken
    await page.getByRole('button', { name: /Alla varor/ }).click();
    await page.waitForFunction(() => document.body.textContent.includes('Alla varor'));
    await expect(page.getByRole('heading', { name: 'Alla varor' })).toBeVisible({
      timeout: 10000,
    });

    // Tillbaka till översikt
    await page.getByRole('button', { name: /Översikt/ }).click();
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({
      timeout: 10000,
    });

    console.log('✅ Admin UI: dashboard med statistik, användare, listor, varor – klickbara');
  });
});
