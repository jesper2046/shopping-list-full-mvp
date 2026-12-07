import { test, expect } from '@playwright/test';

test('inloggning visas utan initieringsfel i useOnline', async ({ page, request }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  const username = 'online-test-' + Date.now();
  const password = 'TestPass123!';
  const registerResponse = await request.post('http://localhost:8000/api/auth/register', {
    data: {
      username,
      email: username + '@test.com',
      password,
      fullName: 'Online Test',
    },
  });
  expect(registerResponse.ok()).toBeTruthy();

  await page.goto('/');
  await page.click('text=Jag har redan ett konto');
  await page.fill('input[placeholder="Användarnamn"]', username);
  await page.fill('input[placeholder="Lösenord"]', password);
  await page.click('button[type="submit"]');

  await page.waitForTimeout(1000);
  expect(pageErrors).toEqual([]);
  await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 10000 });
});

test('offline-bannern är dold när backend svarar', async ({ page, request }) => {
  const username = 'banner-test-' + Date.now();
  const password = 'TestPass123!';
  const registerResponse = await request.post('http://localhost:8000/api/auth/register', {
    data: {
      username,
      email: username + '@test.com',
      password,
      fullName: 'Banner Test',
    },
  });
  expect(registerResponse.ok()).toBeTruthy();

  const loginResponse = await request.post('http://localhost:8000/api/auth/login', {
    data: { username, password },
  });
  expect(loginResponse.ok()).toBeTruthy();
  const { token } = await loginResponse.json();

  await page.goto('/');
  await page.evaluate(value => localStorage.setItem('token', value), token);
  await page.reload();

  await expect(page.locator('input[placeholder="Ny lista"]')).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('Du är offline — ändringar sparas lokalt och synkas när du är online igen')).toBeHidden();
});
