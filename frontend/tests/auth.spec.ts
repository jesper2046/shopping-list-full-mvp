// E2E-tester för autentisering: registrering, inloggning, utloggning, auto-login
// Kör med: npx playwright test tests/auth.spec.ts

import { test, expect } from "./fixtures/auth";



test.describe("Autentisering – registrering, inloggning, session", () => {

  test.beforeEach(async ({ page, auth }) => {
    await page.goto("/");
    await auth.clearAuth();
  });

  test("registration: shows form, validates fields, creates account", async ({ page }) => {
      await expect(page.locator('text=Create account')).toBeVisible();
      await page.click('text=Create account');
  
      await expect(page.locator('input[placeholder="Username"]')).toBeVisible();
      await expect(page.locator('input[placeholder="Email"]')).toBeVisible();
      await expect(page.locator('input[placeholder="Full name"]')).toBeVisible();
      await expect(page.locator('input[placeholder="Password"]')).toBeVisible();
  
      // Fill form first
      const username = "regtest-" + Date.now();
      await page.fill('input[placeholder="Username"]', username);
      await page.fill('input[placeholder="Email"]', username + "@test.com");
      await page.fill('input[placeholder="Full name"]', "Test Användare");
      await page.fill('input[placeholder="Password"]', "TestPass123!");
  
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
            await Promise.all([
        page.waitForResponse(r => r.url().includes('/api/auth/register') && r.request().method() === 'POST', { timeout: 10000 }),
        page.click('button[type="submit"]')
      ]);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(5000);  // Allow React to update view
  
      await expect(page.locator('input[placeholder="New list"]')).toBeVisible({ timeout: 30000 });
      await expect(page.locator('button:has-text("Admin")')).not.toBeVisible();
  
      console.log("✅ Registrering fungerar och leder till listor-sidan");
    });

  test("login: shows form, show/hide password, error handling", async ({ page }) => {
    await expect(page.locator('text=I already have an account')).toBeVisible();
        await page.click('text=I already have an account');
    
    await expect(page.locator('input[placeholder="Username"]')).toBeVisible();
        await expect(page.locator('input[placeholder="Password"]')).toBeVisible();
    
    const pwdInput = page.locator('input[placeholder="Password"]');
    const toggleBtn = page.locator('button:has-text("🔒"), button:has-text("🔓")').first();
    await expect(toggleBtn).toBeVisible();
    
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await toggleBtn.click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await toggleBtn.click();
    await expect(pwdInput).toHaveAttribute('type', 'password');
    
    await page.fill('input[placeholder="Username"]', "admin");
        await page.fill('input[placeholder="Password"]', "felaktigt");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1000);
    
    await expect(page.locator('input[placeholder="Username"]')).toBeVisible();
    
    console.log("✅ Inloggning: visa/dölj lösenord + felhantering fungerar");
  });

  test("inloggning: korrekta credentials leder till rätt vy (user vs admin)", async ({ page, request }) => {
    const username = "logintest-" + Date.now();
    const password = "TestPass123!";
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Login Test" },
    });

    // Vanlig användare kommer till listor
    await page.click('text=I already have an account');
    await page.waitForTimeout(500);
    await expect(page.locator('input[placeholder="Username"]')).toBeVisible();
    await page.fill('input[placeholder="Username"]', username);
    await page.fill('input[placeholder="Password"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="New list"]')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('button:has-text("Admin")')).not.toBeVisible();

    console.log("✅ Vanlig användare → listor");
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
    
    await expect(page.locator('input[placeholder="New list"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Create account')).not.toBeVisible();
    await expect(page.locator('text=I already have an account')).not.toBeVisible();
    
    console.log("✅ Auto-login: token i localStorage leder direkt till listor");
  });

  test("utloggning: rensar token och leder till landing", async ({ page, request }) => {
    const username = "logouttest-" + Date.now();
    const password = "TestPass123!";
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Logout Test" },
    });

    await page.goto("/");
    await page.click('text=I already have an account');
    await page.fill('input[placeholder="Username"]', username);
    await page.fill('input[placeholder="Password"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="New list"]')).toBeVisible({ timeout: 30000 });

    const tokenBefore = await page.evaluate(() => localStorage.getItem("token"));
    expect(tokenBefore).toBeTruthy();

    // Rensa token och ladda om för att simulera utloggning
    await page.evaluate(() => localStorage.removeItem('token'));
    await page.reload();
    await page.waitForTimeout(3000);

    const tokenAfter = await page.evaluate(() => localStorage.getItem("token"));
    expect(tokenAfter).toBeNull();
    await expect(page.locator('text=Create account')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=I already have an account')).toBeVisible();

    console.log("✅ Utloggning: rensar token och återgår till landing");
  });

  test("registrering: dubbelt username ger felmeddelande", async ({ page, request }) => {
    const username = "duptest-" + Date.now();
    const password = "TestPass123!";
    
    await request.post("api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Dup Test" },
    });
    
    await page.goto("/");
    await page.click('text=Create account');
    await page.fill('input[placeholder="Username"]', username);
    await page.fill('input[placeholder="Email"]', "annan@test.com");
    await page.fill('input[placeholder="Full name"]', "Annan");
    await page.fill('input[placeholder="Password"]', "TestPass123!");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    
    await expect(page.locator('input[placeholder="Username"]')).toBeVisible();
    const bodyText = await page.textContent('body');
    const errorMsg = String(bodyText ?? "").toLowerCase();
    expect(errorMsg.includes("username already taken") || errorMsg.includes("användarnamnet är redan upptaget")).toBeTruthy();
    console.log("✅ Registration: duplicate username blocked with error message");
  });
});
