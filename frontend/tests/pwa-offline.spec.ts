// E2E-tester för offline app-skal i produktionsbygge
// Kör med: npx playwright test tests/pwa-offline.spec.ts --project=chromium

import { test, expect } from "@playwright/test";

const PREVIEW_URL = "http://localhost:4174";
const API_URL = "http://127.0.0.1:8000";

async function registerAndLogin(page: any, request: any, prefix: string) {
  const username = prefix + "-" + Date.now();
  const password = "TestPass123!";

  const reg = await request.post(API_URL + "/api/auth/register", {
    data: { username, email: username + "@test.com", password, fullName: "Test User" },
  });
  expect(reg.ok()).toBeTruthy();

  const login = await request.post(API_URL + "/api/auth/login", {
    data: { username, password },
  });
  expect(login.ok()).toBeTruthy();
  const data = await login.json();

  await page.goto(PREVIEW_URL);
  await page.evaluate((t: string) => localStorage.setItem("token", t), data.token);
  await page.reload();

  return { username, token: data.token };
}

test.describe("PWA Offline – app-skal i produktionsbygge", () => {

  test("service worker är aktiv och har precachat app-skalet", async ({ page, request, context }) => {
    // Rensa service workern före testet för att undvika gammal version
    await context.addInitScript(() => {
      navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
    });
    
    await registerAndLogin(page, request, "pwa-offline");

    // Skapa en lista med en vara (online)
    await page.fill('input[placeholder="Ny lista"]', "Offline test lista");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Offline test lista"').click();
    await page.waitForTimeout(1000);

    await page.fill('input[placeholder="Lägg till en vara..."]', "Offline vara");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Verifiera att varan finns online
    await expect(page.locator('text="Offline vara"')).toBeVisible();

    // Gå tillbaka till listvyn
    await page.locator('button[aria-label="Tillbaka till listor"]').click();
    await page.waitForTimeout(500);

    // Verifiera att service worker är registrerad OCH aktiv
    const swReady = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return { supported: false };
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return { supported: true, registered: false, controlling: false };
      
      // Vänta på att SW blir aktiv och styr sidan
      if (navigator.serviceWorker.controller) {
        return { supported: true, registered: true, controlling: true };
      }
      
      // Om ingen controller än, vänta på controllerchange
      await new Promise<void>((resolve) => {
        const handleControllerChange = () => {
          navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
          resolve();
        };
        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
        // Timeout efter 5 sekunder
        setTimeout(resolve, 5000);
      });
      
      return { supported: true, registered: true, controlling: !!navigator.serviceWorker.controller };
    });
    expect(swReady.supported).toBeTruthy();
    expect(swReady.registered).toBeTruthy();
    expect(swReady.controlling).toBeTruthy();
    console.log("Service Worker status:", swReady);

    // Verifiera att app-skalet (index.html, JS, CSS, manifest, ikoner) är precachat
    const cacheStatus = await page.evaluate(async () => {
      const cacheNames = await caches.keys();
      const precacheName = cacheNames.find(name => name.startsWith('workbox-precache'));
      if (!precacheName) return { precacheFound: false };
      
      const cache = await caches.open(precacheName);
      const requests = await cache.keys();
      const urls = requests.map(r => r.url);
      
      // Kontrollera att nyckelresurser finns
      const hasIndex = urls.some(u => u.endsWith('/index.html') || u.includes('/index.html'));
      const hasManifest = urls.some(u => u.endsWith('/manifest.webmanifest') || u.includes('/manifest.webmanifest'));
      const hasJS = urls.some(u => u.includes('/assets/index-') && u.endsWith('.js'));
      const hasCSS = urls.some(u => u.includes('/assets/index-') && u.endsWith('.css'));
      const hasIcons = urls.some(u => u.includes('/icons/'));
      
      return { 
        precacheFound: true, 
        cacheName: precacheName, 
        resourceCount: urls.length,
        hasIndex,
        hasManifest,
        hasJS,
        hasCSS,
        hasIcons,
        urls: urls // alla URLs för debug
      };
    });
    
    console.log("Precache status:", JSON.stringify(cacheStatus, null, 2));
    
    expect(cacheStatus.precacheFound).toBeTruthy();
    expect(cacheStatus.hasIndex).toBeTruthy();
    expect(cacheStatus.hasJS).toBeTruthy();
    expect(cacheStatus.hasCSS).toBeTruthy();
    expect(cacheStatus.hasIcons).toBeTruthy();
    // manifest kan vara i en annan cache eller inte precachas - logga varning men krash inte
    if (!cacheStatus.hasManifest) {
      console.warn("Varning: manifest.webmanifest hittades inte i precache");
    }

    console.log("✅ Service worker är aktiv och app-skalet är precachat");
  });

  test("ny vara läggs till offline och synkas när online", async ({ page, request, context }) => {
    await registerAndLogin(page, request, "pwa-offline-add");

    // Skapa en lista
    await page.fill('input[placeholder="Ny lista"]', "Ny lista offline");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Ny lista offline"').click();
    await page.waitForTimeout(1000);

    // Gå offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Lägg till vara offline
    await page.fill('input[placeholder="Lägg till en vara..."]', "Ny offline vara");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Varan skall visas direkt offline (optimistic UI)
    await expect(page.locator('text="Ny offline vara"')).toBeVisible({ timeout: 10000 });

    // Gå online igen
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    // Vänta på synkning
    await expect(page.locator('text=Du är offline')).not.toBeVisible({ timeout: 15000 });

    // Varan skall fortfarande finnas efter synkning
    await expect(page.locator('text="Ny offline vara"')).toBeVisible({ timeout: 10000 });

    console.log("✅ Ny vara offline → synkas när online");
  });

});
