import { test, expect } from '@playwright/test';
import { BASE_URL, API_URL } from "./test-config";

test('profile popup has large avatar and simple close button', async ({ page, request }) => {
  const username = 'profile-test-' + Date.now();
  const password = 'TestPass123!';
  const registerResponse = await request.post(API_URL + '/api/auth/register', {
    data: {
      username,
      email: username + '@test.com',
      password,
      fullName: 'Profile Test',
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
  await page.getByRole('button', { name: 'User menu' }).click();

  const closeButton = page.getByRole('button', { name: 'Close profile' });
  await expect(closeButton).toBeVisible();
  await expect(closeButton).toHaveText('×');
  await expect(closeButton.locator('xpath=..').locator('svg')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toHaveCount(0);

  const avatar = page.getByRole('img', { name: 'Profile picture' });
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

  const changePasswordButton = page.getByRole('button', { name: 'Change password' });
  const logoutButton = page.getByRole('button', { name: 'Log out' });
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
