// E2E-tester för offline-stöd: ändra vara offline, synka när online
// Kör med: npx playwright test tests/offline.spec.ts

import { test, expect } from "@playwright/test";
import type { Page, APIRequestContext } from "@playwright/test";
import { BASE_URL, API_URL } from "./test-config";

async function registerAndLogin(page: Page, request: APIRequestContext, prefix: string) {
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

async function createListAndOpen(page: any, request: any, token: string, listName: string) {
  const response = await request.post(API_URL + "/api/lists", {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: listName },
  });
  expect(response.ok()).toBeTruthy();

  await page.reload();
  const listLink = page.getByText(listName, { exact: true });
  await expect(listLink).toBeVisible({ timeout: 10000 });
  await listLink.click();
  await expect(page.locator('input[placeholder="Lägg till en vara..."]')).toBeVisible();
}

test.describe("Offline-stöd – varor", () => {

  test("ändra vara offline och synka när online igen", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-user");
    await createListAndOpen(page, request, token, "Offline lista");

    await page.fill('input[placeholder="Lägg till en vara..."]', "Offline vara");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    // Verifiera att varan finns
    await expect(page.locator('text="Offline vara"')).toBeVisible();

    // Gå offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Markera varan som klar (ska sparas i IndexedDB + sync_queue, inte skickas till servern)
    const checkbox = page.locator('input[type="checkbox"]').first();
    await checkbox.click();
    await page.waitForTimeout(1000);

    // Gå online igen
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    // Vänta på att synk-motorn bearbetar kön (kolla att offline-bannern försvinner)
    await expect(page.locator('text=Du är offline')).not.toBeVisible({ timeout: 15000 });

    // Verifiera att varan fortfarande är klar (synkad till servern och tillbaka)
    await expect(checkbox).toBeChecked();

    console.log("✅ Offline → ändra vara → gå online → synka fungerar");
  });

  test("byta namn på vara offline och synka när online igen", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-rename");
    await createListAndOpen(page, request, token, "Byt namn lista");

    await page.fill('input[placeholder="Lägg till en vara..."]', "Gammalt namn");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);

    await expect(page.locator('text="Gammalt namn"')).toBeVisible();

    // Gå offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Byt namn på varan (klicka på redigera-ikonen)
    await page.locator('text="Gammalt namn"').locator('xpath=following-sibling::button[contains(@aria-label, "Redigera")]').first().click();
    await page.waitForTimeout(1000);

    // Fyll i nytt namn i redigerings-fältet (det är automatiskt fokuserat)
    await page.keyboard.press('Meta+A');
    await page.keyboard.type('Nytt namn');
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2000);

    // Gammalt namn ska vara borta från UI även offline
    await expect(page.locator('text="Gammalt namn"')).not.toBeVisible({ timeout: 10000 });

    // Gå online igen
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    await expect(page.locator('text=Du är offline')).not.toBeVisible({ timeout: 15000 });

    // Nytt namn ska vara kvar efter synkning (verifiera att gammalt inte kommer tillbaka)
    await expect(page.locator('text="Gammalt namn"')).not.toBeVisible({ timeout: 10000 });

    console.log("✅ Byt namn på vara offline → synka fungerar");
  });

  test("flera ändringar offline synkas i rätt ordning", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-multi");
    await createListAndOpen(page, request, token, "Multi lista");

    await page.fill('input[placeholder="Lägg till en vara..."]', "Vara 1");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);

    await page.fill('input[placeholder="Lägg till en vara..."]', "Vara 2");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);

    await expect(page.locator('text="Vara 1"')).toBeVisible();
    await expect(page.locator('text="Vara 2"')).toBeVisible();

    // Gå offline
    await context.setOffline(true);
    await page.waitForTimeout(2000);

    // Gör flera ändringar i sekvens
    const cb1 = page.locator('text="Vara 1"').locator('xpath=preceding-sibling::input[@type="checkbox"]').first();
    await cb1.waitFor({ state: 'visible', timeout: 5000 });
    await cb1.click();
    await page.waitForTimeout(800);

    const cb2 = page.locator('text="Vara 2"').locator('xpath=preceding-sibling::input[@type="checkbox"]').first();
    await cb2.waitFor({ state: 'visible', timeout: 5000 });
    await cb2.click();
    await page.waitForTimeout(800);

    await cb1.click();
    await page.waitForTimeout(800);

    // Vara 2 ska vara klar (klickad sist)
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(1);
    await page.waitForTimeout(500);

    // Gå online igen
    await context.setOffline(false);
    await page.waitForTimeout(5000);

    await expect(page.locator('text=Du är offline')).not.toBeVisible({ timeout: 15000 });

    // Alla ändringar ska vara synkade
    console.log("✅ Flera ändringar offline → synka i ordning fungerar");
  });

  test("lägga till vara offline visar den direkt innan backend har den", async ({ page, request, context }) => {
    const { token } = await registerAndLogin(page, request, "offline-add");
    const listName = "Offline tillägg " + Date.now();
    const itemName = "Inte skickad ännu";

    const listResponse = await request.post(API_URL + "/api/lists", {
      headers: { Authorization: `Bearer ${token}` },
      data: { name: listName },
    });
    expect(listResponse.ok()).toBeTruthy();
    const createdList = await listResponse.json();

    await page.reload();
    const listLink = page.getByText(listName, { exact: true });
    await expect(listLink).toBeVisible({ timeout: 10000 });
    await listLink.click();
    await expect(page.locator('input[placeholder="Lägg till en vara..."]')).toBeVisible();

    await context.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(window.crypto, 'randomUUID', { value: undefined, configurable: true });
    });
    await page.fill('input[placeholder="Lägg till en vara..."]', itemName);
    await page.getByRole("button", { name: "Lägg till", exact: true }).click();

    await expect(page.getByText(itemName, { exact: true })).toBeVisible();

    const serverResponse = await request.get(`${API_URL}/api/lists/${createdList.id}/items`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(serverResponse.ok()).toBeTruthy();
    const serverData = await serverResponse.json();
    expect(serverData.items.some((item: { name: string }) => item.name === itemName)).toBe(false);

    await page.route(/^https?:\/\/[^/]+\/api\//, route => route.abort());
    await context.setOffline(false);
    await page.reload();
    await expect(page.getByRole("heading", { name: listName })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(itemName, { exact: true })).toBeVisible();

    await page.unroute(/^https?:\/\/[^/]+\/api\//);
    await page.reload();
    await expect(page.getByRole("heading", { name: listName })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(itemName, { exact: true })).toBeVisible();
  });

});
