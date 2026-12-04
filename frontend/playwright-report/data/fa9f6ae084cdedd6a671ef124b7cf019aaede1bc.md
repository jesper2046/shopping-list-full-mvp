# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: user-flow.spec.ts >> Användarflöde – lista, varor, slutförda >> skapa lista, lägg till 10 varor, markera klara, stjärnmärkning
- Location: tests\user-flow.spec.ts:39:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('input[placeholder="Ny lista"]')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('input[placeholder="Ny lista"]') with timeout 5000ms
  - waiting for locator('input[placeholder="Ny lista"]')

```

# Test source

```ts
  1   | // E2E-tester för användarflöde: skapa lista, lägg till varor, markera klara, stjärnmärkning
  2   | // Kör med: npx playwright test tests/user-flow.spec.ts
  3   | 
  4   | import { test, expect } from "@playwright/test";
  5   | 
  6   | const BASE_URL = "http://localhost:5173";
  7   | const API_URL = "http://localhost:8000";
  8   | 
  9   | let userToken = "";
  10  | let username = "";
  11  | 
  12  | async function registerAndLogin(page, request) {
  13  |   username = "user-flow-" + Date.now();
  14  |   const password = "TestPass123!";
  15  |   
  16  |   const reg = await request.post(API_URL + "/api/auth/register", {
  17  |     data: { username, email: username + "@test.com", password, fullName: "Test User" },
  18  |   });
  19  |   expect(reg.ok()).toBeTruthy();
  20  |   
  21  |   const login = await request.post(API_URL + "/api/auth/login", {
  22  |     data: { username, password },
  23  |   });
  24  |   expect(login.ok()).toBeTruthy();
  25  |   const data = await login.json();
  26  |   userToken = data.token;
  27  |   
  28  |   await page.goto(BASE_URL);
  29  |   await page.evaluate((t) => localStorage.setItem("token", t), userToken);
  30  |   await page.reload();
  31  | }
  32  | 
  33  | test.describe("Användarflöde – lista, varor, slutförda", () => {
  34  | 
  35  |   test.beforeEach(async ({ page, request }) => {
  36  |     await registerAndLogin(page, request);
  37  |   });
  38  | 
  39  |   test("skapa lista, lägg till 10 varor, markera klara, stjärnmärkning", async ({ page }) => {
  40  |     await page.goto(BASE_URL);
  41  |     await page.waitForTimeout(1000);
  42  |     
> 43  |     await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible();
      |                                                                 ^ Error: expect(locator).toBeVisible() failed
  44  |     await page.fill('input[placeholder="Ny lista"]', "Min testlista");
  45  |     await page.keyboard.press("Enter");
  46  |     await page.waitForTimeout(500);
  47  |     
  48  |     await page.locator('text=Min testlista').click();
  49  |     await page.waitForTimeout(1000);
  50  |     
  51  |     // Debug: log page content
  52  |     const bodyText = await page.textContent('body');
  53  |     console.log('Page content after clicking list:', bodyText?.substring(0, 500));
  54  |     
  55  |     await expect(page.locator('form').first().locator('input[placeholder="Lägg till en vara..."]')).toBeVisible({ timeout: 10000 });
  56  |     for (let i = 1; i <= 10; i++) {
  57  |       await page.locator('form').first().locator('input[placeholder="Lägg till en vara..."]').fill("Vara " + i);
  58  |       await page.keyboard.press("Enter");
  59  |       await page.waitForTimeout(200);
  60  |     }
  61  |     
  62  |     const items = page.locator('.space-y-2 > div:has(input[type="checkbox"])');
  63  |     await expect(items).toHaveCount(10);
  64  |     
  65  |     for (let i = 2; i <= 10; i += 2) {
  66  |       // Star button is in the item container, use aria-label
  67  |       const starBtn = page.locator('text=Vara ' + i).locator('xpath=ancestor::div[contains(@class, "bg-[#17171e]")]').locator('button[aria-label="Markera som favorit"]');
  68  |       await starBtn.waitFor({ state: 'visible', timeout: 5000 });
  69  |       await starBtn.click();
  70  |       await page.waitForTimeout(100);
  71  |     }
  72  |     
  73  |     for (let i = 1; i <= 5; i++) {
  74  |       // Find the checkbox in the specific item row containing "Vara i"
  75  |       const itemRow = page.locator('.space-y-2 > div:has-text("Vara ' + i + '")').first();
  76  |       const checkbox = itemRow.locator('input[type="checkbox"]');
  77  |       await checkbox.waitFor({ state: 'visible', timeout: 5000 });
  78  |       // Use click instead of check() - custom checkbox doesn't update checked property natively
  79  |       await Promise.all([
  80  |         page.waitForResponse(r => r.url().includes('/api/lists/') && r.url().includes('/items/') && r.status() === 200),
  81  |         checkbox.click()
  82  |       ]);
  83  |       await page.waitForTimeout(100);
  84  |     }
  85  |     
  86  |     // "Slutförda"-sektionen är expanded by default, klicka INTE på den
  87  |     // Vänta på att klara varor dyker upp
  88  |     await expect(page.locator('text=Slutförda (5)').first()).toBeVisible({ timeout: 10000 });
  89  |     
  90  |     const completedItems = page.locator('.space-y-2.mt-2 > div').locator('input[type="checkbox"][checked]');
  91  |     await expect(completedItems).toHaveCount(5);
  92  |     
  93  |     const openItems = page.locator('.space-y-2 > div:has(input[type="checkbox"]:not([checked]))');
  94  |     await expect(openItems).toHaveCount(5);
  95  |     
  96  |     console.log("✅ Användarflöde: lista, 10 varor, stjärnor, klara, slutförda");
  97  |   });
  98  | 
  99  |   test("navigering: lista → varor → tillbaka till listor", async ({ page }) => {
  100 |     await page.goto(BASE_URL);
  101 |     await page.waitForTimeout(1000);
  102 |     
  103 |     await page.fill('input[placeholder="Ny lista"]', "Nav test");
  104 |     await page.keyboard.press("Enter");
  105 |     await page.waitForTimeout(500);
  106 |     
  107 |     await page.locator('text=Nav test').click();
  108 |     await page.waitForTimeout(500);
  109 |     
  110 |     await page.fill('input[placeholder="Lägg till en vara..."]', "Test vara");
  111 |     await page.keyboard.press("Enter");
  112 |     await page.waitForTimeout(300);
  113 |     
  114 |     await page.locator('button[aria-label="Tillbaka till listor"]').click();
  115 |     await page.waitForTimeout(3000);
  116 |     
  117 |     // Om vi inte är på listvyn, försök via JavaScript
  118 |     const listaInputVisible = await page.locator('input[placeholder="Ny lista"]').isVisible();
  119 |     if (!listaInputVisible) {
  120 |       await page.evaluate(() => {
  121 |         const btn = document.querySelector('button[aria-label="Tillbaka till listor"]');
  122 |         if (btn) btn.click();
  123 |       });
  124 |       await page.waitForTimeout(2000);
  125 |     }
  126 | 
  127 |     await expect(page.locator('text=Nav test')).toBeVisible({ timeout: 15000 });
  128 |     
  129 |     console.log("✅ Navigering lista → varor → tillbaka fungerar");
  130 |   });
  131 | });
  132 | 
```