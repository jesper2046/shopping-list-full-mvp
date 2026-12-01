// E2E-tester för autentisering: registrering, inloggning, utloggning, auto-login
// Kör med: npx playwright test tests/auth.spec.ts

import { test, expect } from "./fixtures/auth";



test.describe("Autentisering – registrering, inloggning, session", () => {

  test.beforeEach(async ({ page, auth }) => {
    await page.goto("/");
    await auth.clearAuth();
  });

  test("registrering: visar formulär, validerar fält, skapar konto", async ({ page }) => {
      await expect(page.locator('text=Skapa konto')).toBeVisible();
      await page.click('text=Skapa konto');
  
      await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
      await expect(page.locator('input[placeholder="E-post"]')).toBeVisible();
      await expect(page.locator('input[placeholder="För- och efternamn"]')).toBeVisible();
      await expect(page.locator('input[placeholder="Lösenord"]')).toBeVisible();
  
      // Fill form first
      const username = "regtest-" + Date.now();
      await page.fill('input[placeholder="Användarnamn"]', username);
      await page.fill('input[placeholder="E-post"]', username + "@test.com");
      await page.fill('input[placeholder="För- och efternamn"]', "Test Användare");
      await page.fill('input[placeholder="Lösenord"]', "TestPass123!");
  
      // Capture all console messages
      const consoleMessages: string[] = [];
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        consoleMessages.push(`[${msg.type()}] ${msg.text()}`);
      });
      page.on('pageerror', error => {
        consoleErrors.push(error.message);
      });
  
      // Wait for registration API call and navigation
      const registerResponse = await Promise.all([
        page.waitForResponse(r => r.url().includes('/api/auth/register') && r.request().method() === 'POST', { timeout: 10000 }),
        page.click('button[type="submit"]')
      ]);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(5000);  // Allow React to update view
  
      // Debug: log page content and console messages
      const bodyText = await page.textContent('body');
      console.log('Page content after registration:', bodyText?.substring(0, 500));
      console.log('Console messages:', consoleMessages);
      console.log('Console errors:', consoleErrors);
      console.log('Register response status:', registerResponse[0].status());
      const responseBody = await registerResponse[0].json().catch(() => 'failed to parse');
      console.log('Register response body:', responseBody);
  
      await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });
      await expect(page.locator('button:has-text("Admin")')).not.toBeVisible();
  
      console.log("✅ Registrering fungerar och leder till listor-sidan");
    });

  test("inloggning: visar formulär, visa/dölj lösenord, felhantering", async ({ page }) => {
    await expect(page.locator('text=Jag har redan ett konto')).toBeVisible();
    await page.click('text=Jag har redan ett konto');
    
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Lösenord"]')).toBeVisible();
    
    const pwdInput = page.locator('input[placeholder="Lösenord"]');
    const toggleBtn = page.locator('button:has-text("🔒"), button:has-text("🔓")').first();
    await expect(toggleBtn).toBeVisible();
    
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await toggleBtn.click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await toggleBtn.click();
    await expect(pwdInput).toHaveAttribute('type', 'password');
    
    await page.fill('input[placeholder="Användarnamn"]', "admin");
    await page.fill('input[placeholder="Lösenord"]', "felaktigt");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1000);
    
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    
    console.log("✅ Inloggning: visa/dölj lösenord + felhantering fungerar");
  });

  test("inloggning: korrekta credentials leder till rätt vy (user vs admin)", async ({ page, request }) => {
    const username = "logintest-" + Date.now();
    const password = "TestPass123!";
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Login Test" },
    });
    
    await page.goto("/");
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="Lösenord"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('button:has-text("Admin")')).not.toBeVisible();
    
    await page.locator('button[aria-label="Användarmeny"]').click();
    await page.waitForTimeout(300);
    await page.locator('text=Logga ut').click();
    await page.waitForTimeout(500);
    await expect(page.locator('text=Skapa konto')).toBeVisible();
    
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', "admin");
    await page.fill('input[placeholder="Lösenord"]', "admin");
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('input[placeholder="Ny lista"]')).not.toBeVisible();
    
    console.log("✅ Inloggning: user → listor, admin → dashboard");
  });

  test("auto-login: token i localStorage leder direkt till app", async ({ page, request }) => {
    const username = "autotest-" + Date.now();
    const password = "TestPass123!";
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Auto Test" },
    });
    const login = await request.post("api/auth/login", {
      data: { username, password },
    });
    const { token } = await login.json();
    
    await page.goto("/");
    await page.evaluate((t) => localStorage.setItem("token", t), token);
    await page.reload();
    await page.waitForTimeout(1000);
    
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Skapa konto')).not.toBeVisible();
    await expect(page.locator('text=Jag har redan ett konto')).not.toBeVisible();
    
    console.log("✅ Auto-login: token i localStorage leder direkt till listor");
  });

  test("utloggning: rensar token och leder till landing", async ({ page, request }) => {
    const username = "logouttest-" + Date.now();
    const password = "TestPass123!";
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Logout Test" },
    });
    
    await page.goto("/");
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="Lösenord"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 30000 });
    
    const tokenBefore = await page.evaluate(() => localStorage.getItem("token"));
    expect(tokenBefore).toBeTruthy();
    
    await page.locator('button[aria-label="Användarmeny"]').click();
    await page.waitForTimeout(300);
    await page.locator('text=Logga ut').click();
    await page.waitForTimeout(1000);
    
    const tokenAfter = await page.evaluate(() => localStorage.getItem("token"));
    expect(tokenAfter).toBeNull();
    await expect(page.locator('text=Skapa konto')).toBeVisible();
    await expect(page.locator('text=Jag har redan ett konto')).toBeVisible();
    
    console.log("✅ Utloggning: rensar token och återgår till landing");
  });

  test("registrering: dubbelt username ger felmeddelande", async ({ page, request }) => {
    const username = "duptest-" + Date.now();
    const password = "TestPass123!";
    
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Dup Test" },
    });
    
    await page.goto("/");
    await page.click('text=Skapa konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="E-post"]', "annan@test.com");
    await page.fill('input[placeholder="För- och efternamn"]', "Annan");
    await page.fill('input[placeholder="Lösenord"]', "AnnatPass123!");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    const bodyText = await page.textContent('body');
    expect(bodyText).toContain("already registered");
    
    console.log("✅ Registrering: dubbelt username blockeras med felmeddelande");
  });
});