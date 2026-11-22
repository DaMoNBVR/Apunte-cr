import { test as base, expect, type Page } from '@playwright/test';
import {
  EXPECTED_TEXT,
  NEGOCIOS,
  TEST_IDS,
  type TestRole,
} from './constants';
import {
  clearAuthEmulator,
  cleanupTestUsers,
  createTestUsers,
  type TestUsers,
} from './auth';
import {
  clearFirestore,
  resetAndSeedFirestore,
  updateFirestoreDocument,
} from './firestore';

interface E2EFixtures {
  testUsers: TestUsers;
  superadminPage: Page;
  ownerPage: Page;
  cashierPage: Page;
  inactiveCashierPage: Page;
}

async function signInPage(page: Page, users: TestUsers, role: TestRole) {
  const account = users.accounts[role];
  await page.goto('/');
  await page.getByTestId(TEST_IDS.login.email).fill(account.email);
  await page.getByTestId(TEST_IDS.login.password).fill(account.password);
  await page.getByTestId(TEST_IDS.login.submit).click();
  if (role === 'cajeroInactivo') {
    await page.getByTestId(TEST_IDS.login.error).waitFor();
    return;
  }
  await page.getByTestId(TEST_IDS.login.email).waitFor({ state: 'detached' });
  const authenticatedScreen =
    role === 'superadmin'
      ? page.getByRole('heading', { name: 'Panel maestro' })
      : role === 'dueno'
        ? page.getByText('Resumen de hoy', { exact: true })
        : page.getByTestId(TEST_IDS.payment.amount);
  await authenticatedScreen.waitFor();
}

export async function signOutPage(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
  await page.getByTestId(TEST_IDS.login.email).waitFor();
}

export const test = base.extend<E2EFixtures>({
  testUsers: [
    async ({}, use) => {
      const users = await createTestUsers();
      try {
        await resetAndSeedFirestore(users);
        await updateFirestoreDocument(`negocios/${NEGOCIOS.activo}`, {
          fechaVencimiento: Date.now() + 7 * 24 * 60 * 60 * 1000,
        }, users.projectId);
        await use(users);
      } finally {
        try {
          await clearFirestore(users.projectId);
        } finally {
          try {
            await cleanupTestUsers(users);
          } finally {
            await clearAuthEmulator(users.projectId);
          }
        }
      }
    },
    { auto: true },
  ],
  superadminPage: async ({ page, testUsers }, use) => {
    await signInPage(page, testUsers, 'superadmin');
    await use(page);
  },
  ownerPage: async ({ page, testUsers }, use) => {
    await signInPage(page, testUsers, 'dueno');
    await use(page);
  },
  cashierPage: async ({ page, testUsers }, use) => {
    await signInPage(page, testUsers, 'cajeroActivo');
    await use(page);
  },
  inactiveCashierPage: async ({ page, testUsers }, use) => {
    await signInPage(page, testUsers, 'cajeroInactivo');
    await use(page);
  },
});

export { expect, EXPECTED_TEXT, TEST_IDS };
