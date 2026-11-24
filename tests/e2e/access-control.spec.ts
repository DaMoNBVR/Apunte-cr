import type { Browser, BrowserContext, Page } from '@playwright/test';
import type { TestUsers } from './helpers/auth';
import {
  NEGOCIOS,
  TEST_IDS,
  type TestRole,
} from './helpers/constants';
import {
  readFirestoreDocument,
  updateFirestoreDocument,
} from './helpers/firestore';
import { expect, test } from './helpers/fixtures';

type ActiveTestRole = 'superadmin' | 'dueno' | 'cajeroActivo';

async function createSession(
  browser: Browser,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ baseURL: 'http://localhost:8081' });
  return { context, page: await context.newPage() };
}

async function login(
  page: Page,
  users: TestUsers,
  role: TestRole,
): Promise<void> {
  const account = users.accounts[role];
  await page.goto('/');
  await page.getByTestId(TEST_IDS.login.email).fill(account.email);
  await page.getByTestId(TEST_IDS.login.password).fill(account.password);
  await page.getByTestId(TEST_IDS.login.submit).click();
}

function homeScreen(page: Page, role: ActiveTestRole) {
  if (role === 'superadmin') {
    return page.getByRole('heading', { name: 'Panel maestro' });
  }
  if (role === 'dueno') {
    return page.getByText('Resumen de hoy', { exact: true });
  }
  return page.getByTestId(TEST_IDS.payment.amount);
}

async function closeSessions(contexts: BrowserContext[]): Promise<void> {
  await Promise.all(contexts.map((context) => context.close()));
}

async function respondToLogoutDialog(page: Page, confirm: boolean): Promise<void> {
  const dialogHandled = new Promise<void>((resolve, reject) => {
    page.once('dialog', (dialog) => {
      try {
        expect(dialog.type()).toBe('confirm');
        expect(dialog.message()).toContain('¿Desea salir de su cuenta?');
      } catch (error: unknown) {
        void dialog.dismiss().then(() => reject(error), reject);
        return;
      }

      const response = confirm ? dialog.accept() : dialog.dismiss();
      void response.then(resolve, reject);
    });
  });

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await dialogHandled;
}

test('limits navigation and deep links to screens allowed for each role', async ({
  browser,
  testUsers,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    const admin = await createSession(browser);
    contexts.push(admin.context);
    await login(admin.page, testUsers, 'superadmin');
    await expect(homeScreen(admin.page, 'superadmin')).toBeVisible();
    for (const path of [
      '/ResumenContable',
      '/CobroRapido',
      '/ClientesFiados',
      '/GestionEmpleados',
    ]) {
      await admin.page.goto(path);
      await expect(homeScreen(admin.page, 'superadmin')).toBeVisible();
      await expect(admin.page.getByTestId(TEST_IDS.master.create)).toBeVisible();
      await expect(admin.page.getByText('Resumen de hoy', { exact: true })).toHaveCount(0);
      await expect(admin.page.getByTestId(TEST_IDS.payment.amount)).toHaveCount(0);
      await expect(admin.page.getByTestId(TEST_IDS.clients.search)).toHaveCount(0);
      await expect(admin.page.getByRole('switch')).toHaveCount(0);
    }

    const owner = await createSession(browser);
    contexts.push(owner.context);
    await login(owner.page, testUsers, 'dueno');
    await expect(homeScreen(owner.page, 'dueno')).toBeVisible();
    await owner.page.getByRole('button', { name: 'Registrar operación' }).click();
    await expect(owner.page.getByTestId(TEST_IDS.payment.amount)).toBeVisible();
    await owner.page.goto('/');
    await expect(homeScreen(owner.page, 'dueno')).toBeVisible();
    await owner.page.getByRole('button', { name: 'Clientes y fiados' }).click();
    await expect(owner.page.getByTestId(TEST_IDS.clients.create)).toBeVisible();
    await owner.page.goto('/');
    await expect(homeScreen(owner.page, 'dueno')).toBeVisible();
    await owner.page.getByRole('button', { name: 'Gestionar empleados' }).click();
    await expect(owner.page.getByRole('switch')).toBeVisible();
    await owner.page.goto('/PanelMaestro');
    await expect(homeScreen(owner.page, 'dueno')).toBeVisible();
    await expect(owner.page.getByTestId(TEST_IDS.master.create)).toHaveCount(0);
    await expect(owner.page.getByRole('heading', { name: 'Panel maestro' })).toHaveCount(0);

    const cashier = await createSession(browser);
    contexts.push(cashier.context);
    await login(cashier.page, testUsers, 'cajeroActivo');
    await expect(homeScreen(cashier.page, 'cajeroActivo')).toBeVisible();
    await cashier.page.getByRole('button', { name: 'Clientes y fiados' }).click();
    await expect(cashier.page.getByTestId(TEST_IDS.clients.create)).toBeVisible();
    await cashier.page.goto('/GestionEmpleados');
    await expect(homeScreen(cashier.page, 'cajeroActivo')).toBeVisible();
    await expect(cashier.page.getByRole('switch')).toHaveCount(0);
    await cashier.page.goto('/ResumenContable');
    await expect(homeScreen(cashier.page, 'cajeroActivo')).toBeVisible();
    await expect(cashier.page.getByText('Resumen de hoy', { exact: true })).toHaveCount(0);
  } finally {
    await closeSessions(contexts);
  }
});

test('inactivating a logged-in cashier signs them out and blocks a new login', async ({
  browser,
  testUsers,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    const owner = await createSession(browser);
    const cashier = await createSession(browser);
    contexts.push(owner.context, cashier.context);
    await login(owner.page, testUsers, 'dueno');
    await login(cashier.page, testUsers, 'cajeroActivo');
    await expect(homeScreen(owner.page, 'dueno')).toBeVisible();
    await expect(homeScreen(cashier.page, 'cajeroActivo')).toBeVisible();

    await owner.page.getByRole('button', { name: 'Gestionar empleados' }).click();
    await owner.page.getByTestId(
      TEST_IDS.employees.toggle(testUsers.accounts.cajeroActivo.uid),
    ).click();
    await owner.page.getByRole('button', { name: 'Desactivar', exact: true }).last().click();
    await expect(cashier.page.getByTestId(TEST_IDS.login.email)).toBeVisible();

    const profile = await readFirestoreDocument(
      `usuarios_globales/${testUsers.accounts.cajeroActivo.uid}`,
      testUsers.projectId,
    );
    expect(profile?.fields?.activo).toEqual({ booleanValue: false });

    const cashierAccount = testUsers.accounts.cajeroActivo;
    await login(cashier.page, testUsers, 'cajeroActivo');
    await expect(cashier.page.getByTestId(TEST_IDS.login.error)).toHaveText(
      'Esta cuenta está desactivada. Contacte al administrador del comercio.',
    );
    await expect(cashier.page.getByTestId(TEST_IDS.login.email)).toHaveValue(
      cashierAccount.email,
    );
  } finally {
    await closeSessions(contexts);
  }
});

test('cancel and confirm logout for every role', async ({ browser, testUsers }) => {
  const contexts: BrowserContext[] = [];
  try {
    for (const role of ['superadmin', 'dueno', 'cajeroActivo'] as const) {
      const session = await createSession(browser);
      contexts.push(session.context);
      await login(session.page, testUsers, role);
      const home = homeScreen(session.page, role);
      await expect(home).toBeVisible();

      await respondToLogoutDialog(session.page, false);
      await expect(home).toBeVisible();

      await respondToLogoutDialog(session.page, true);
      await expect(session.page.getByTestId(TEST_IDS.login.email)).toBeVisible();
      await session.page.reload();
      await expect(session.page.getByTestId(TEST_IDS.login.email)).toBeVisible();
    }
  } finally {
    await closeSessions(contexts);
  }
});

test('propagates client-management permission changes to a cashier session live', async ({
  browser,
  testUsers,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    await updateFirestoreDocument(
      `negocios/${NEGOCIOS.activo}`,
      { cajerosPuedenGestionarClientes: false },
      testUsers.projectId,
    );
    const owner = await createSession(browser);
    const cashier = await createSession(browser);
    contexts.push(owner.context, cashier.context);
    await login(owner.page, testUsers, 'dueno');
    await login(cashier.page, testUsers, 'cajeroActivo');

    await owner.page.getByRole('button', { name: 'Gestionar empleados' }).click();
    const permission = owner.page.getByRole('switch', {
      name: 'Permitir a empleados crear y editar clientes',
    });
    await expect(permission).not.toBeChecked();
    await expect(
      cashier.page.getByRole('button', { name: 'Clientes y fiados' }),
    ).toHaveCount(0);

    await permission.check();
    await expect(permission).toBeChecked();
    const manageClients = cashier.page.getByRole('button', {
      name: 'Clientes y fiados',
    });
    await expect(manageClients).toBeVisible();
    await manageClients.click();
    await expect(cashier.page.getByTestId(TEST_IDS.clients.create)).toBeVisible();

    await permission.uncheck();
    await expect(permission).not.toBeChecked();
    await expect(cashier.page.getByTestId(TEST_IDS.payment.amount)).toBeVisible();
    await expect(cashier.page.getByTestId(TEST_IDS.clients.create)).toHaveCount(0);
    await expect(manageClients).toHaveCount(0);
    const business = await readFirestoreDocument(
      `negocios/${NEGOCIOS.activo}`,
      testUsers.projectId,
    );
    expect(business?.fields?.cajerosPuedenGestionarClientes).toEqual({
      booleanValue: false,
    });
  } finally {
    await closeSessions(contexts);
  }
});
