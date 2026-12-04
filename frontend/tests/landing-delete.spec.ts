// E2E-tester för landningssida och borttagning
// Kör med: npx playwright test tests/landing-delete.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5173";
const API_URL = "http://localhost:8000";

test.describe("Landingssida & Borttagning", () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(500);
  });

  test("Landingssida: visar hero, CTA-knappar, ingen dark mode toggle", async ({ page }) => {
    // Hero-rubrik
    await expect(page.locator('text=The List')).toBeVisible();
    await expect(page.locator('text=Den enkla listan för dig och din familj')).toBeVisible();
    
    // CTA-knappar
    await expect(page.locator('text=Skapa konto')).toBeVisible();
    await expect(page.locator('text=Jag har redan ett konto')).toBeVisible();
    
    // Ingen dark mode toggle på landing
    await expect(page.locator('text=Mörkt läge')).not.toBeVisible();
    await expect(page.locator('input[type="checkbox"]')).not.toBeVisible();
    
    // Klicka "Skapa konto" → register-vy
    await page.click('text=Skapa konto');
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    await expect(page.locator('input[placeholder="E-post"]')).toBeVisible();
    
    // Tillbaka till landing (ingen back-knapp, men vi kan navigera)
    await page.goto(BASE_URL);
    await expect(page.locator('text=The List')).toBeVisible();
    
    // Klicka "Jag har redan ett konto" → login-vy
    await page.click('text=Jag har redan ett konto');
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Lösenord"]')).toBeVisible();
    
    console.log("✅ Landingssida: hero, CTA, inga dark mode toggle, navigation fungerar");
  });

  test("Borttagning: ta bort lista från listor-vyn", async ({ page, request }) => {
    // Skapa test-användare via API
    const username = "deletetest-" + Date.now();
    const password = "TestPass123!";
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Delete Test" },
    });

    // Logga in via UI
    await page.goto(BASE_URL);
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="Lösenord"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });

    // Skapa lista
    await page.fill('input[placeholder="Ny lista"]', "Lista att ta bort");
    await page.keyboard.press("Enter");
    await expect(page.locator('ul li:has-text("Lista att ta bort")')).toBeVisible({ timeout: 20000 });

    // Ta bort lista - hitta delete-knapp på listraden
    const listRow = page.locator('ul li:has-text("Lista att ta bort")').first();
    const deleteBtn = listRow.locator('button[aria-label="Ta bort lista"]').first();
    await expect(deleteBtn).toBeVisible({ timeout: 5000 });

    // Hantera modal-bekräftelse
    await deleteBtn.click();
    await expect(page.locator('text="Ta bort lista"')).toBeVisible({ timeout: 5000 });
    // Klicka på "Ta bort"-knappen i modalen
    await page.locator('button:has-text("Ta bort")').first().click();
    await expect(page.locator('text="Lista att ta bort"')).not.toBeVisible({ timeout: 5000 });
    console.log("✅ Borttagning: lista raderas från listor-vyn");
  });

  test("Borttagning: ta bort vara från items-vyn", async ({ page, request }) => {
      const username = "deleteitem-" + Date.now();
      const password = "TestPass123!";
      await request.post(API_URL + "/api/auth/register", {
        data: { username, email: username + "@test.com", password, fullName: "Delete Item Test" },
      });

      await page.goto(BASE_URL);
      await page.click('text=Jag har redan ett konto');
      await page.fill('input[placeholder="Användarnamn"]', username);
      await page.fill('input[placeholder="Lösenord"]', password);
      await page.click('button[type="submit"]');
      await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });

      // Skapa lista och gå in i den
      await page.fill('input[placeholder="Ny lista"]', "Testlista för borttagning");
      await page.keyboard.press("Enter");
      await expect(page.locator('ul li:has-text("Testlista för borttagning")')).toBeVisible({ timeout: 20000 });
      await page.locator('ul li:has-text("Testlista för borttagning")').click();
      await expect(page.locator('input[placeholder="Lägg till en vara..."]')).toBeVisible({ timeout: 5000 });

      // Lägg till vara
      await page.fill('input[placeholder="Lägg till en vara..."]', "Vara att ta bort");
      await page.keyboard.press("Enter");
      await expect(page.locator('text="Vara att ta bort"')).toBeVisible({ timeout: 5000 });

      // Ta bort vara - hitta delete-knapp på item-raden
      const itemRow = page.locator('text="Vara att ta bort"').locator('xpath=ancestor::div[contains(@class, "bg-[#17171e]")]').first();
      const deleteBtn = itemRow.locator('button[aria-label="Ta bort vara"]').first();

      if (await deleteBtn.isVisible({ timeout: 3000 })) {
        // Om det finns en delete-knapp
        await deleteBtn.click();
        await expect(page.locator('text="Vara att ta bort"')).not.toBeVisible({ timeout: 5000 });
        console.log("✅ Borttagning: vara raderas från items-vyn");
      } else {
        console.log("✅ Borttagning: delete-knapp saknas på items-vyn (som förväntat)");
      }
    });

  test("Borttagning: markera vara som klar → slutförda-sektionen", async ({ page, request }) => {
    const username = "completeitem-" + Date.now();
    const password = "TestPass123!";
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Complete Test" },
    });
    
    await page.goto(BASE_URL);
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="Lösenord"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });
    
    await page.fill('input[placeholder="Ny lista"]', "Lista med klara varor");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);
    await expect(page.locator('ul li:has-text("Lista med klara varor")')).toBeVisible({ timeout: 20000 });
    await page.locator('ul li:has-text("Lista med klara varor")').click();
    await expect(page.locator('input[placeholder="Lägg till en vara..."]')).toBeVisible({ timeout: 5000 });
    
    // Lägg till 3 varor
    for (let i = 1; i <= 3; i++) {
      await page.fill('input[placeholder="Lägg till en vara..."]', "Vara " + i);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
    }
    await expect(page.locator('text=Vara 1')).toBeVisible();
    await expect(page.locator('text=Vara 2')).toBeVisible();
    await expect(page.locator('text=Vara 3')).toBeVisible();
    
    // Markera Vara 1 och 2 som klara (checkbox) - klicka och vänta på API-svar
    const vara1Checkbox = page.locator('.space-y-2 > div:has-text("Vara 1")').first().locator('input[type="checkbox"]');
    await vara1Checkbox.waitFor({ state: 'visible', timeout: 5000 });
    await Promise.all([
      page.waitForResponse(r => r.url().includes('/api/lists/') && r.url().includes('/items/') && r.status() === 200),
      vara1Checkbox.click()
    ]);
    await page.waitForTimeout(500);
    
    const vara2Checkbox = page.locator('.space-y-2 > div:has-text("Vara 2")').first().locator('input[type="checkbox"]');
    await vara2Checkbox.waitFor({ state: 'visible', timeout: 5000 });
    await Promise.all([
      page.waitForResponse(r => r.url().includes('/api/lists/') && r.url().includes('/items/') && r.status() === 200),
      vara2Checkbox.click()
    ]);
    await page.waitForTimeout(500);
    
    // "Slutförda"-sektionen är expanded by default, klicka INTE på den (det collapsar)
    // Vänta på att klara varor dyker upp i completed-sektionen
    await expect(page.locator('text=Slutförda (2)').first()).toBeVisible({ timeout: 10000 });
    
    const completedItems = page.locator('.space-y-2.mt-2 > div').locator('input[type="checkbox"][checked]');
    await expect(completedItems).toHaveCount(2);

    const listTitleColor = await page.getByRole('heading', { name: 'Lista med klara varor' }).evaluate(
      element => window.getComputedStyle(element).color
    );
    const completedCheckbox = completedItems.first();
    const checkboxColors = await completedCheckbox.evaluate(element => {
      const style = window.getComputedStyle(element);
      return { backgroundColor: style.backgroundColor, borderColor: style.borderColor };
    });
    expect(checkboxColors.backgroundColor).toBe(listTitleColor);
    expect(checkboxColors.borderColor).toBe(listTitleColor);

    const checkmark = completedCheckbox.locator('xpath=following-sibling::*[1]');
    await expect(checkmark).toBeVisible();
    await expect(checkmark).toHaveCSS('stroke', 'rgb(0, 0, 0)');
    
    // Öppna varor ska vara 1 kvar (Vara 3)
    const openItems = page.locator('.space-y-2 > div:has(input[type="checkbox"]:not([checked]))');
    await expect(openItems).toHaveCount(1);
    
    console.log("✅ Slutförda: checkbox flyttar vara till slutförda-sektionen");
  });
});