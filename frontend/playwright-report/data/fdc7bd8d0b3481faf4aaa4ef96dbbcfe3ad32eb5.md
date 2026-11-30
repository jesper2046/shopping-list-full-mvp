# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: admin-tabs.spec.ts >> Admin – tabs: Users, Lists, Items >> Admin – Users tab: visar användare + pagination
- Location: tests\admin-tabs.spec.ts:39:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Admin – dashboard')
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=Admin – dashboard') with timeout 15000ms
  - waiting for locator('text=Admin – dashboard')

```

```yaml
- heading "The List" [level=1]
- paragraph: Den enkla listan för dig och din familj
- button "Skapa konto"
- button "Jag har redan ett konto"
```

# Test source

```ts
  1   | // E2E-tester för admin tabs: Users, Lists, Items med pagination
  2   | // Kör med: npx playwright test tests/admin-tabs.spec.ts
  3   | 
  4   | import { test, expect } from "@playwright/test";
  5   | 
  6   | const BASE_URL = "http://localhost:5183";
  7   | const API_URL = "http://localhost:8001";
  8   | 
  9   | const ADMIN_USERNAME = "admin";
  10  | const ADMIN_PASSWORD = "admin";
  11  | 
  12  | let adminToken = "";
  13  | 
  14  | test.use({ navigationTimeout: 30000, actionTimeout: 30000 });
  15  | 
  16  | test.describe("Admin – tabs: Users, Lists, Items", () => {
  17  | 
  18  |   test.beforeAll(async ({ request }) => {
  19  |     const loginAdmin = await request.post(API_URL + "/api/auth/login", {
  20  |       data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
  21  |     });
  22  |     expect(loginAdmin.ok()).toBeTruthy();
  23  |     const adminBody = await loginAdmin.json();
  24  |     adminToken = adminBody.token;
  25  |   });
  26  | 
  27  |   async function loginAsAdmin(page) {
  28  |     await page.goto(BASE_URL);
  29  |     await page.waitForTimeout(1000);
  30  |     await page.click('text=Jag har redan ett konto');
  31  |     await page.fill('input[placeholder="Användarnamn"]', ADMIN_USERNAME);
  32  |     await page.fill('input[placeholder="Lösenord"]', ADMIN_PASSWORD);
  33  |     await page.click('button[type="submit"]');
> 34  |     await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 15000 });
      |                                                          ^ Error: expect(locator).toBeVisible() failed
  35  |     await page.waitForResponse(r => r.url().includes('/api/admin/stats') && r.status() === 200);
  36  |     await page.waitForTimeout(1000);
  37  |   }
  38  | 
  39  |   test("Admin – Users tab: visar användare + pagination", async ({ page }) => {
  40  |     await loginAsAdmin(page);
  41  |     await page.getByRole('button', { name: /Användare/ }).first().click();
  42  |     await page.waitForFunction(() => document.body.textContent.includes('Alla användare'));
  43  |     await expect(page.getByRole('heading', { name: 'Alla användare' })).toBeVisible({ timeout: 10000 });
  44  |     await expect(page.locator('text=Alla användare')).toBeVisible();
  45  |     await expect(page.locator(`text=${ADMIN_USERNAME}`)).toBeVisible({ timeout: 10000 });
  46  |     const pagination = page.locator('text=Sida');
  47  |     if (await pagination.isVisible({ timeout: 2000 })) {
  48  |       await expect(page.locator('button:has-text("Nästa →")')).toBeVisible();
  49  |       await expect(page.locator('button:has-text("← Föregående")')).toBeVisible();
  50  |     }
  51  |     console.log("✅ Admin Users tab: visar användare + pagination");
  52  |   });
  53  | 
  54  |   test("Admin – Lists tab: visar alla listor med ägare och item-count", async ({ page }) => {
  55  |     await loginAsAdmin(page);
  56  |     await page.getByRole('button', { name: /Alla listor/ }).click();
  57  |     await page.waitForFunction(() => document.body.textContent.includes('Alla listor'));
  58  |     await expect(page.getByRole('heading', { name: 'Alla listor' })).toBeVisible({ timeout: 10000 });
  59  |     await expect(page.locator('text=Alla listor')).toBeVisible();
  60  |     await expect(page.locator('.space-y-3 > div').first()).toBeVisible({ timeout: 10000 });
  61  |     const pagination = page.locator('text=Sida');
  62  |     if (await pagination.isVisible({ timeout: 2000 })) {
  63  |       await expect(page.locator('button:has-text("Nästa →")')).toBeVisible();
  64  |       await expect(page.locator('button:has-text("← Föregående")')).toBeVisible();
  65  |     }
  66  |     console.log("✅ Admin Lists tab: visar listor med ägare + pagination");
  67  |   });
  68  | 
  69  |   test("Admin – Items tab: visar alla varor med lista och ägare", async ({ page }) => {
  70  |     await loginAsAdmin(page);
  71  |     await page.getByRole('button', { name: /Alla varor/ }).click();
  72  |     await page.waitForFunction(() => document.body.textContent.includes('Alla varor'));
  73  |     await expect(page.getByRole('heading', { name: 'Alla varor' })).toBeVisible({ timeout: 10000 });
  74  |     await expect(page.locator('text=Alla varor')).toBeVisible();
  75  |     await expect(page.locator('.space-y-3 > div').first()).toBeVisible({ timeout: 10000 });
  76  |     const pagination = page.locator('text=Sida');
  77  |     if (await pagination.isVisible({ timeout: 2000 })) {
  78  |       await expect(page.locator('button:has-text("Nästa →")')).toBeVisible();
  79  |       await expect(page.locator('button:has-text("← Föregående")')).toBeVisible();
  80  |     }
  81  |     console.log("✅ Admin Items tab: visar varor + pagination");
  82  |   });
  83  | 
  84  |   test("Admin – tab-navigation: kan växla mellan alla 4 tabs", async ({ page }) => {
  85  |     await loginAsAdmin(page);
  86  |     await expect(page.locator('text=Admin – dashboard')).toBeVisible();
  87  |     await expect(page.locator('text=Senaste händelser')).toBeVisible();
  88  |     await page.getByRole('button', { name: /Användare/ }).first().click();
  89  |     await expect(page.getByRole('heading', { name: 'Alla användare' })).toBeVisible({ timeout: 10000 });
  90  |     await page.getByRole('button', { name: /Alla listor/ }).click();
  91  |     await expect(page.getByRole('heading', { name: 'Alla listor' })).toBeVisible({ timeout: 10000 });
  92  |     await page.getByRole('button', { name: /Alla varor/ }).click();
  93  |     await expect(page.getByRole('heading', { name: 'Alla varor' })).toBeVisible({ timeout: 10000 });
  94  |     await page.getByRole('button', { name: /Översikt/ }).click();
  95  |     await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 10000 });
  96  |     await expect(page.locator('text=Senaste händelser')).toBeVisible();
  97  |     console.log("✅ Admin tab-navigation: Översikt → Users → Lists → Items → Översikt");
  98  |   });
  99  | 
  100 |   test("API: Users pagination direkt mot backend", async ({ request }) => {
  101 |     const res1 = await request.get(API_URL + "/api/admin/users?page=1&limit=10", {
  102 |       headers: { Authorization: "Bearer " + adminToken },
  103 |     });
  104 |     expect(res1.ok()).toBeTruthy();
  105 |     const data1 = await res1.json();
  106 |     expect(Array.isArray(data1.users)).toBeTruthy();
  107 |     expect(data1.users.length).toBeGreaterThan(0);
  108 |     expect(data1.pagination).toBeDefined();
  109 |     expect(data1.pagination.page).toBe(1);
  110 |     expect(data1.pagination.limit).toBe(10);
  111 |     if (data1.pagination.totalPages > 1) {
  112 |       const res2 = await request.get(API_URL + "/api/admin/users?page=2&limit=10", {
  113 |         headers: { Authorization: "Bearer " + adminToken },
  114 |       });
  115 |       expect(res2.ok()).toBeTruthy();
  116 |       const data2 = await res2.json();
  117 |       expect(data2.pagination.page).toBe(2);
  118 |       expect(data2.users.length).toBeGreaterThan(0);
  119 |     }
  120 |     console.log("✅ API Users pagination: page 1 + page 2");
  121 |   });
  122 | 
  123 |   test("API: Lists pagination direkt mot backend", async ({ request }) => {
  124 |     const res1 = await request.get(API_URL + "/api/admin/lists?page=1&limit=10", {
  125 |       headers: { Authorization: "Bearer " + adminToken },
  126 |     });
  127 |     expect(res1.ok()).toBeTruthy();
  128 |     const data1 = await res1.json();
  129 |     expect(Array.isArray(data1.lists)).toBeTruthy();
  130 |     expect(data1.lists.length).toBeGreaterThan(0);
  131 |     expect(data1.pagination).toBeDefined();
  132 |     expect(data1.pagination.page).toBe(1);
  133 |     const firstList = data1.lists[0];
  134 |     expect(firstList.name).toBeDefined();
```