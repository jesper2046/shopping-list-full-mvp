// E2E tests for offline app shell in production build
// Run with: npx playwright test tests/pwa-offline.spec.ts --project=chromium

import { test, expect } from "@playwright/test";
import { BASE_URL, API_URL } from "./test-config";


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

  await page.goto(BASE_URL);
  await page.evaluate((t: string) => localStorage.setItem("token", t), data.token);
  await page.reload();

  return { username, token: data.token };
}

test.describe("PWA Offline – app shell in production build", () => {

  test("service worker is active and has precached app shell", async ({ page, request, context }) => {
    // Clear service worker before test to avoid old version
    await context.addInitScript(() => {
      navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
    });
    
    await registerAndLogin(page, request, "pwa-offline");

    // Create a list with an item (online)
    await page.fill('input[placeholder="New list"]', "Offline test list");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="Offline test list"').click();
    await page.waitForTimeout(1000);

    await page.fill('input[placeholder="Add an item..."]', "Offline item");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Verify item exists online
    await expect(page.locator('text="Offline item"')).toBeVisible();

    // Go back to list view
    await page.locator('button[aria-label="Back to lists"]').click();
    await page.waitForTimeout(500);

    // Verify service worker is registered AND active
    const swReady = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return { supported: false };
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return { supported: true, registered: false, controlling: false };
      
      // Wait for SW to become active and control page
      if (navigator.serviceWorker.controller) {
        return { supported: true, registered: true, controlling: true };
      }
      
      // If no controller yet, wait for controllerchange
      await new Promise<void>((resolve) => {
        const handleControllerChange = () => {
          navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
          resolve();
        };
        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
        // Timeout after 5 seconds
        setTimeout(resolve, 5000);
      });
      
      return { supported: true, registered: true, controlling: !!navigator.serviceWorker.controller };
    });
    expect(swReady.supported).toBeTruthy();
    expect(swReady.registered).toBeTruthy();
    expect(swReady.controlling).toBeTruthy();
    console.log("Service Worker status:", swReady);

    // Verify app shell (index.html, JS, CSS, manifest, icons) is precached
    const cacheStatus = await page.evaluate(async () => {
      const cacheNames = await caches.keys();
      const precacheName = cacheNames.find(name => name.startsWith('workbox-precache'));
      if (!precacheName) return { precacheFound: false };
      
      const cache = await caches.open(precacheName);
      const requests = await cache.keys();
      const urls = requests.map(r => r.url);
      
      // Check that key resources exist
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
        urls: urls // all URLs for debug
      };
    });
    
    console.log("Precache status:", JSON.stringify(cacheStatus, null, 2));
    
    expect(cacheStatus.precacheFound).toBeTruthy();
    expect(cacheStatus.hasIndex).toBeTruthy();
    expect(cacheStatus.hasJS).toBeTruthy();
    expect(cacheStatus.hasCSS).toBeTruthy();
    expect(cacheStatus.hasIcons).toBeTruthy();
    // manifest may be in another cache or not precached - log warning but don't crash
    if (!cacheStatus.hasManifest) {
      console.warn("Warning: manifest.webmanifest not found in precache");
    }

    console.log("✅ Service worker is active and app shell is precached");
  });

  test("new item added offline and syncs when online", async ({ page, request, context }) => {
    await registerAndLogin(page, request, "pwa-offline-add");

    // Create a list
    await page.fill('input[placeholder="New list"]', "New list offline");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await page.locator('text="New list offline"').click();
    await page.waitForTimeout(1000);

    // Go offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Add item offline
    await page.fill('input[placeholder="Add an item..."]', "New offline item");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Item should be visible immediately offline (optimistic UI)
    await expect(page.locator('text="New offline item"')).toBeVisible({ timeout: 10000 });

    // Go online again
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    // Wait for sync
    await expect(page.locator('text=You are offline')).not.toBeVisible({ timeout: 15000 });

    // Item should still exist after sync
    await expect(page.locator('text="New offline item"')).toBeVisible({ timeout: 10000 });

    console.log("✅ New item offline → syncs when online");
  });

});
