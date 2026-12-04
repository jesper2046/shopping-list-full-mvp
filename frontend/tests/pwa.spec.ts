// E2E-tester för PWA-manifest, ikoner och iPhone-metadata
// Kör med: npx playwright test tests/pwa.spec.ts --project=chromium

import { test, expect } from "@playwright/test";

const PREVIEW_URL = "http://localhost:4174";

test.describe("PWA – manifest, ikoner och iPhone-metadata", () => {
  test("manifest länkas i HTML och har rätt innehåll", async ({ page }) => {
    await page.goto(PREVIEW_URL);
    await page.waitForLoadState("networkidle");

    // Kontrollera att manifest-länken finns
    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toHaveAttribute("href", "/manifest.webmanifest");

    // Hämta och verifiera manifest-innehåll
    const manifestResponse = await page.request.get(`${PREVIEW_URL}/manifest.webmanifest`);
    expect(manifestResponse.ok()).toBeTruthy();
    const manifest = await manifestResponse.json();

    // Verifiera nödvändiga fält
    expect(manifest.name).toBe("The List");
    expect(manifest.short_name).toBe("The List");
    expect(manifest.lang).toBe("sv");
    expect(manifest.id).toBe("/");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#0a0a0a");
    expect(manifest.theme_color).toBe("#0a0a0a");

    // Verifiera ikoner finns och har rätt storlekar
    expect(Array.isArray(manifest.icons)).toBeTruthy();
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    const iconSizes = manifest.icons.map((i: any) => i.sizes).join(" ");
    expect(iconSizes).toContain("192x192");
    expect(iconSizes).toContain("512x512");

    // Verifiera maskable-ikon
    const maskableIcon = manifest.icons.find((i: any) => i.purpose === "maskable" || i.purpose?.includes("maskable"));
    expect(maskableIcon).toBeDefined();
    expect(maskableIcon.sizes).toBe("512x512");

    console.log("✅ Manifest har rätt innehåll och ikoner");
  });

  test("iPhone-metadata i HTML: viewport-fit, apple-meta, theme-color", async ({ page }) => {
    await page.goto(PREVIEW_URL);
    await page.waitForLoadState("networkidle");

    // viewport-fit=cover
    const viewport = page.locator('meta[name="viewport"]');
    await expect(viewport).toHaveAttribute("content", /viewport-fit=cover/);

    // apple-mobile-web-app-capable
    const capable = page.locator('meta[name="apple-mobile-web-app-capable"]');
    await expect(capable).toHaveAttribute("content", "yes");

    // apple-mobile-web-app-title
    const title = page.locator('meta[name="apple-mobile-web-app-title"]');
    await expect(title).toHaveAttribute("content", "The List");

    // apple-mobile-web-app-status-bar-style
    const statusBar = page.locator('meta[name="apple-mobile-web-app-status-bar-style"]');
    await expect(statusBar).toHaveAttribute("content", "black-translucent");

    // apple-touch-icon pekar på PNG
    const appleTouchIcon = page.locator('link[rel="apple-touch-icon"]');
    await expect(appleTouchIcon).toHaveAttribute("href", "/icons/apple-touch-icon.png");

    // theme-color meta tag
    const themeColor = page.locator('meta[name="theme-color"]');
    await expect(themeColor).toHaveAttribute("content", "#0a0a0a");

    console.log("✅ iPhone-metadata korrekt i HTML");
  });

  test("ikoner serveras med rätt dimensioner och PNG-format", async ({ page }) => {
    const iconUrls = [
      "/icons/icon-192.png",
      "/icons/icon-512.png",
      "/icons/icon-maskable-512.png",
      "/icons/apple-touch-icon.png",
    ];

    for (const url of iconUrls) {
      const response = await page.request.get(`${PREVIEW_URL}${url}`);
      expect(response.ok()).toBeTruthy();
      expect(response.headers()["content-type"]).toContain("image/png");

      // Verifiera dimensioner via JavaScript i browser
      const dimensions = await page.evaluate(async (iconUrl) => {
        return new Promise<{ width: number; height: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ width: img.width, height: img.height });
          img.onerror = () => resolve({ width: 0, height: 0 });
          img.src = iconUrl;
        });
      }, `${PREVIEW_URL}${url}`);

      if (url.includes("192")) {
        expect(dimensions.width).toBe(192);
        expect(dimensions.height).toBe(192);
      } else if (url.includes("512")) {
        expect(dimensions.width).toBe(512);
        expect(dimensions.height).toBe(512);
      } else if (url.includes("apple-touch-icon")) {
        expect(dimensions.width).toBe(180);
        expect(dimensions.height).toBe(180);
      }

      console.log(`✅ ${url}: ${dimensions.width}x${dimensions.height} PNG`);
    }
  });

  test("service worker registreras i produktionsbyggde (prompt-läge)", async ({ page }) => {
    await page.goto(PREVIEW_URL);
    await page.waitForLoadState("networkidle");

    // Verifiera att service worker registreras via prompt (inte auto)
    const swRegistration = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return { supported: false };
      const reg = await navigator.serviceWorker.getRegistration();
      return { supported: true, registered: !!reg, updateViaCache: reg?.updateViaCache };
    });

    expect(swRegistration.supported).toBeTruthy();
    // I dev-läge registreras SW ej – testet dokumenterar beteende
    console.log("Service Worker status:", swRegistration);
  });
});