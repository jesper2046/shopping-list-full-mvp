import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:8000';

test('profil-popupen har stor avatar och enkel stängknapp', async ({ page, request }) => {
  const username = 'profile-test-' + Date.now();
  const password = 'TestPass123!';
  const registerResponse = await request.post(API_URL + '/api/auth/register', {
    data: {
      username,
      email: username + '@test.com',
      password,
      fullName: 'Profil Test',
    },
  });
  expect(registerResponse.ok()).toBeTruthy();

  const loginResponse = await request.post(API_URL + '/api/auth/login', {
    data: { username, password },
  });
  expect(loginResponse.ok()).toBeTruthy();
  const { token } = await loginResponse.json();

  await page.goto(BASE_URL);
  await page.evaluate(value => localStorage.setItem('token', value), token);
  await page.reload();
  await page.getByRole('button', { name: 'Användarmeny' }).click();

  const closeButton = page.getByRole('button', { name: 'Stäng profil' });
  await expect(closeButton).toBeVisible();
  await expect(closeButton).toHaveText('×');
  await expect(closeButton.locator('xpath=..').locator('svg')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Profil', exact: true })).toHaveCount(0);

  const avatar = page.getByRole('img', { name: 'Profilbild' });
  await expect(avatar).toHaveText('PT');
  const avatarBox = await avatar.boundingBox();
  expect(avatarBox).not.toBeNull();
  expect(avatarBox!.width).toBeCloseTo(155.52, 1);
  expect(avatarBox!.height).toBeCloseTo(155.52, 1);

  const avatarTextStyle = await avatar.evaluate(element => {
    const style = window.getComputedStyle(element);
    return { fontSize: parseFloat(style.fontSize), fontWeight: style.fontWeight };
  });
  expect(avatarTextStyle.fontSize).toBeLessThan(30);
  expect(avatarTextStyle.fontWeight).toBe('400');

  const changePasswordButton = page.getByRole('button', { name: 'Byt lösenord' });
  const logoutButton = page.getByRole('button', { name: 'Logga ut' });
  const changePasswordBox = await changePasswordButton.boundingBox();
  const logoutBox = await logoutButton.boundingBox();
  expect(changePasswordBox).not.toBeNull();
  expect(logoutBox).not.toBeNull();
  expect(changePasswordBox!.width).toBeCloseTo(logoutBox!.width, 1);
  expect(changePasswordBox!.height).toBeCloseTo(logoutBox!.height, 1);

  const buttonFontSizes = await Promise.all(
    [changePasswordButton, logoutButton].map(button =>
      button.evaluate(element => window.getComputedStyle(element).fontSize)
    )
  );
  expect(buttonFontSizes[0]).toBe(buttonFontSizes[1]);

  await closeButton.click();
  await expect(closeButton).toHaveCount(0);
});
