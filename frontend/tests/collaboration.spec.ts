import { test, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:8000';

async function createUser(request: APIRequestContext, prefix: string) {
  const username = prefix + '-' + Date.now();
  const password = 'TestPass123!';
  const registerResponse = await request.post(API_URL + '/api/auth/register', {
    data: {
      username,
      email: username + '@test.com',
      password,
      fullName: 'Collaboration Test',
    },
  });
  expect(registerResponse.ok()).toBeTruthy();

  const loginResponse = await request.post(API_URL + '/api/auth/login', {
    data: { username, password },
  });
  expect(loginResponse.ok()).toBeTruthy();
  const { token } = await loginResponse.json();
  return { username, token };
}

test('vara från annan användare visas utan manuell refresh', async ({ page, request }) => {
  const owner = await createUser(request, 'collab-owner');
  const member = await createUser(request, 'collab-member');
  const listName = 'Delad uppdatering ' + Date.now();
  const itemName = 'Vara från medlem';

  const listResponse = await request.post(API_URL + '/api/lists', {
    headers: { Authorization: `Bearer ${owner.token}` },
    data: { name: listName },
  });
  expect(listResponse.ok()).toBeTruthy();
  const createdList = await listResponse.json();

  const inviteResponse = await request.post(`${API_URL}/api/lists/${createdList.id}/invite`, {
    headers: { Authorization: `Bearer ${owner.token}` },
    data: { username: member.username },
  });
  expect(inviteResponse.ok()).toBeTruthy();

  await page.goto(BASE_URL);
  await page.evaluate(token => localStorage.setItem('token', token), owner.token);
  await page.reload();
  const listLink = page.getByText(listName, { exact: true });
  await expect(listLink).toBeVisible({ timeout: 10000 });
  await listLink.click();
  await expect(page.getByRole('heading', { name: listName })).toBeVisible();

  const itemResponse = await request.post(`${API_URL}/api/lists/${createdList.id}/items`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { name: itemName },
  });
  expect(itemResponse.ok()).toBeTruthy();

  await expect(page.getByText(itemName, { exact: true })).toBeVisible({ timeout: 10000 });
});
