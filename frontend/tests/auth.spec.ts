// E2E-tester för autentisering: registrering, inloggning, utloggning, auto-login
// Kör med: npx playwright test tests/auth.spec.ts

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5183";
const API_URL = "http://localhost:8001";

test.describe("Autentisering – registrering, inloggning, session", () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(500);
  });

  test("registrering: visar formulär, validerar fält, skapar konto", async ({ page }) => {
    await expect(page.locator('text=Skapa konto')).toBeVisible();
    await page.click('text=Skapa konto');
    
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    await expect(page.locator('input[placeholder="E-post"]')).toBeVisible();
    await expect(page.locator('input[placeholder="För- och efternamn"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Lösenord"]')).toBeVisible();
    
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);
    await expect(page.locator('input[placeholder="Användarnamn"]')).toBeVisible();
    
    const username = "regtest-" + Date.now();
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="E-post"]', username + "@test.com");
    await page.fill('input[placeholder="För- och efternamn"]', "Test Användare");
    await page.fill('input[placeholder="Lösenord"]', "TestPass123!");
    
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 15000 });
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
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Login Test" },
    });
    
    await page.goto(BASE_URL);
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="Lösenord"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 15000 });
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
    await expect(page.locator('text=Admin – dashboard')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('input[placeholder="Ny lista"]')).not.toBeVisible();
    
    console.log("✅ Inloggning: user → listor, admin → dashboard");
  });

  test("auto-login: token i localStorage leder direkt till app", async ({ page, request }) => {
    const username = "autotest-" + Date.now();
    const password = "TestPass123!";
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Auto Test" },
    });
    const login = await request.post(API_URL + "/api/auth/login", {
      data: { username, password },
    });
    const { token } = await login.json();
    
    await page.goto(BASE_URL);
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
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Logout Test" },
    });
    
    await page.goto(BASE_URL);
    await page.click('text=Jag har redan ett konto');
    await page.fill('input[placeholder="Användarnamn"]', username);
    await page.fill('input[placeholder="Lösenord"]', password);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 15000 });
    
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
    
    await request.post(API_URL + "/api/auth/register", {
      data: { username, email: username + "@test.com", password, fullName: "Dup Test" },
    });
    
    await page.goto(BASE_URL);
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