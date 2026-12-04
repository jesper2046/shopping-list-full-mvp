import { test as base, expect } from '@playwright/test';
import { API_URL } from '../test-config';

interface AuthState {
  token: string;
  user: { id: number; username: string; email: string; full_name: string | null };
}

interface TestFixtures {
  auth: {
    loginAsAdmin: () => Promise<AuthState>;
    loginAsUser: (username?: string) => Promise<AuthState>;
    registerUser: (data: { username: string; email: string; password: string; fullName: string }) => Promise<AuthState>;
    clearAuth: () => Promise<void>;
    cleanupDb: () => Promise<void>;
  };
}

export const test = base.extend<TestFixtures>({
  auth: async ({ page, request }, use) => {
    const cleanupDb = async () => {
      const resp = await request.post(`${API_URL}/api/_test/cleanup`);
      expect(resp.ok()).toBeTruthy();
    };

    const loginAsAdmin = async () => {
      const login = await request.post(`${API_URL}/api/auth/login`, {
        data: { username: 'admin', password: 'admin' },
      });
      expect(login.ok()).toBeTruthy();
      const data = await login.json();
      await page.goto('/');
      await page.evaluate((t) => localStorage.setItem('token', t), data.token);
      await page.reload();
      await page.waitForLoadState('networkidle');
      return data;
    };

    const loginAsUser = async (username?: string) => {
      const user = username || `testuser-${Date.now()}`;
      const password = 'TestPass123!';

      const reg = await request.post(`${API_URL}/api/auth/register`, {
        data: { username, email: `${user}@test.com`, password, fullName: 'Test User' },
      });
      if (!reg.ok()) {
        const body = await reg.json();
        if (!body.error?.includes('already registered')) throw new Error(`Registration failed: ${body.error}`);
      }

      const login = await request.post(`${API_URL}/api/auth/login`, {
        data: { username, password },
      });
      expect(login.ok()).toBeTruthy();
      const data = await login.json();
      await page.goto('/');
      await page.evaluate((t) => localStorage.setItem('token', t), data.token);
      await page.reload();
      await page.waitForLoadState('networkidle');
      return data;
    };

    const registerUser = async (data: { username: string; email: string; password: string; fullName: string }) => {
      const reg = await request.post(`${API_URL}/api/auth/register`, { data });
      expect(reg.ok()).toBeTruthy();
      const body = await reg.json();
      await page.goto('/');
      await page.evaluate((t) => localStorage.setItem('token', t), body.token);
      await page.reload();
      await page.waitForLoadState('networkidle');
      return body;
    };

    const clearAuth = async () => {
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.waitForLoadState('networkidle');
    };

    await use({ loginAsAdmin, loginAsUser, registerUser, clearAuth, cleanupDb });
  },
});

export { expect } from '@playwright/test';