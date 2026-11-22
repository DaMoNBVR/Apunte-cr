import { randomUUID } from 'node:crypto';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import {
  assertAuthAccountAbsent,
  assertAuthAccountPresent,
} from './helpers/auth';
import {
  E2E_PROJECT_ID,
  NEGOCIOS,
  TEST_IDS,
  TEST_PASSWORD,
} from './helpers/constants';
import {
  listFirestoreDocuments,
  readFirestoreDocument,
  updateFirestoreDocument,
  type FirestoreRestValue,
} from './helpers/firestore';
import { expect, test } from './helpers/fixtures';

const PLAN_DURATIONS = {
  prueba: 7,
  mensual: 30,
  anual: 365,
} as const;

const PLAN_LABELS = {
  prueba: 'Prueba',
  mensual: 'Mensual',
  anual: 'Anual',
} as const;

function persistedDate(value: FirestoreRestValue | undefined): Date | null {
  if (!value) return null;
  if ('timestampValue' in value) return new Date(value.timestampValue);
  if ('integerValue' in value) return new Date(Number(value.integerValue));
  if ('doubleValue' in value) return new Date(value.doubleValue);
  if ('stringValue' in value) return new Date(value.stringValue);
  return null;
}

function persistedNumber(value: FirestoreRestValue | undefined): number | null {
  if (!value) return null;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  return null;
}

function persistedString(value: FirestoreRestValue | undefined): string | null {
  return value && 'stringValue' in value ? value.stringValue : null;
}

function persistedBoolean(value: FirestoreRestValue | undefined): boolean | null {
  return value && 'booleanValue' in value ? value.booleanValue : null;
}

function expectedExpiry(baseDate: string, days: number): number {
  const [year, month, day] = baseDate.split('-').map(Number);
  const expiryDate = new Date(Date.UTC(year, month - 1, day + days));
  return Date.parse(`${expiryDate.toISOString().slice(0, 10)}T23:59:59.999-06:00`);
}

async function createSession(
  browser: Browser,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ baseURL: 'http://localhost:8081' });
  return { context, page: await context.newPage() };
}

async function login(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await page.goto('/');
  await page.getByTestId(TEST_IDS.login.email).fill(email);
  await page.getByTestId(TEST_IDS.login.password).fill(password);
  await page.getByTestId(TEST_IDS.login.submit).click();
}

test('rejects invalid business data and stores valid expiry at Costa Rica day end', async ({
  superadminPage,
  testUsers,
}) => {
  await superadminPage.getByTestId(TEST_IDS.master.create).click();

  const baselineBusinesses = await listFirestoreDocuments('negocios', E2E_PROJECT_ID);
  const baselineProfiles = await listFirestoreDocuments(
    'usuarios_globales',
    E2E_PROJECT_ID,
  );
  const businessInput = superadminPage.getByTestId(TEST_IDS.master.businessName);
  const ownerNameInput = superadminPage.getByTestId(TEST_IDS.master.ownerName);
  const ownerEmailInput = superadminPage.getByTestId(TEST_IDS.master.ownerEmail);
  const ownerPasswordInput = superadminPage.getByTestId(TEST_IDS.master.ownerPassword);
  const expirationInput = superadminPage.getByTestId(TEST_IDS.master.expiration);
  const ownerEmail = `owner-${randomUUID()}@e2e.apuntecr.test`;
  const error = superadminPage.getByRole('alert').last();

  async function reject(
    overrides: Partial<{
      business: string;
      owner: string;
      email: string;
      password: string;
      expiration: string;
    }>,
  ) {
    await businessInput.fill(overrides.business ?? 'Comercio E2E');
    await ownerNameInput.fill(overrides.owner ?? 'Dueño E2E');
    await ownerEmailInput.fill(overrides.email ?? ownerEmail);
    await ownerPasswordInput.fill(overrides.password ?? TEST_PASSWORD);
    await expirationInput.fill(overrides.expiration ?? '2031-07-12');
    await superadminPage.getByTestId(TEST_IDS.master.save).click();
    await expect(error).toBeVisible();
    await expect(businessInput).toBeVisible();
    await assertAuthAccountAbsent(
      testUsers,
      overrides.email ?? ownerEmail,
      overrides.password ?? TEST_PASSWORD,
    );
    expect(await listFirestoreDocuments('negocios', E2E_PROJECT_ID)).toHaveLength(baselineBusinesses.length);
    expect(await listFirestoreDocuments('usuarios_globales', E2E_PROJECT_ID)).toHaveLength(
      baselineProfiles.length,
    );
  }

  await reject({ business: '' });
  await reject({ business: '   ' });
  await reject({ owner: '' });
  await reject({ owner: '   ' });
  await reject({ email: '' });
  await reject({ email: 'correo-invalido' });
  await reject({ password: '12345' });
  await reject({ expiration: '' });
  await reject({ expiration: '12-07-2031' });
  await reject({ expiration: '2031-02-30' });

  await businessInput.fill('Comercio E2E válido');
  await ownerNameInput.fill('Dueño E2E válido');
  await ownerEmailInput.fill(ownerEmail);
  await ownerPasswordInput.fill(TEST_PASSWORD);
  await expirationInput.fill('2031-07-12');
  await superadminPage.getByTestId(TEST_IDS.master.save).click();
  await expect(businessInput).toHaveCount(0);

  const businesses = await listFirestoreDocuments('negocios', E2E_PROJECT_ID);
  expect(businesses).toHaveLength(baselineBusinesses.length + 1);
  await assertAuthAccountPresent(testUsers, ownerEmail, TEST_PASSWORD);
  expect(await listFirestoreDocuments('usuarios_globales', E2E_PROJECT_ID)).toHaveLength(
    baselineProfiles.length + 1,
  );
  const createdBusiness = businesses.find(
    (business) =>
      !baselineBusinesses.some((baseline) => baseline.name === business.name),
  );
  expect(createdBusiness).toBeDefined();
  const businessId = createdBusiness?.name.split('/').pop();
  expect(businessId).toBeTruthy();
  const document = await readFirestoreDocument(`negocios/${businessId}`);
  const actualExpiry = persistedDate(document?.fields?.fechaVencimiento);
  expect(actualExpiry?.toISOString()).toBe('2031-07-20T05:59:59.999Z');
});

test('creates prueba, mensual, and anual businesses with exact expiry and working owners', async ({
  browser,
  superadminPage,
}) => {
  const baseDate = '2031-07-12';
  const businesses = [
    { plan: 'prueba', name: 'Comercio prueba E2E' },
    { plan: 'mensual', name: 'Comercio mensual E2E' },
    { plan: 'anual', name: 'Comercio anual E2E' },
  ] as const;

  for (const business of businesses) {
    const ownerEmail = `owner-${business.plan}-${randomUUID()}@e2e.apuntecr.test`;
    await superadminPage.getByTestId(TEST_IDS.master.create).click();
    await superadminPage.getByTestId(TEST_IDS.master.businessName).fill(business.name);
    await superadminPage
      .getByRole('button', { name: PLAN_LABELS[business.plan] })
      .click();
    await superadminPage.getByTestId(TEST_IDS.master.expiration).fill(baseDate);
    await superadminPage
      .getByTestId(TEST_IDS.master.ownerName)
      .fill(`Dueño ${business.plan}`);
    await superadminPage.getByTestId(TEST_IDS.master.ownerEmail).fill(ownerEmail);
    await superadminPage
      .getByTestId(TEST_IDS.master.ownerPassword)
      .fill(TEST_PASSWORD);
    await superadminPage.getByTestId(TEST_IDS.master.save).click();
    await expect(superadminPage.getByTestId(TEST_IDS.master.businessName)).toHaveCount(0);

    const businessDocuments = await listFirestoreDocuments('negocios', E2E_PROJECT_ID);
    const createdBusiness = businessDocuments.find(
      (document) => persistedString(document.fields?.nombreComercial) === business.name,
    );
    expect(createdBusiness).toBeDefined();
    const businessId = createdBusiness?.name.split('/').pop();
    expect(businessId).toBeTruthy();
    expect(persistedBoolean(createdBusiness?.fields?.activo)).toBe(true);
    expect(persistedString(createdBusiness?.fields?.plan)).toBe(business.plan);
    expect(persistedNumber(createdBusiness?.fields?.fechaVencimiento)).toBe(
      expectedExpiry(baseDate, PLAN_DURATIONS[business.plan]),
    );

    const profileDocuments = await listFirestoreDocuments(
      'usuarios_globales',
      E2E_PROJECT_ID,
    );
    const ownerProfile = profileDocuments.find(
      (document) => persistedString(document.fields?.email) === ownerEmail,
    );
    expect(persistedString(ownerProfile?.fields?.negocioId)).toBe(businessId);

    const { context, page } = await createSession(browser);
    try {
      await login(page, ownerEmail, TEST_PASSWORD);
      await expect(page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
    } finally {
      await context.close();
    }

  }
});

test('manual suspension immediately blocks owner, cashier, and a new login', async ({
  browser,
  testUsers,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    const admin = await createSession(browser);
    const owner = await createSession(browser);
    const cashier = await createSession(browser);
    contexts.push(admin.context, owner.context, cashier.context);
    await login(
      admin.page,
      testUsers.accounts.superadmin.email,
      testUsers.accounts.superadmin.password,
    );
    await expect(admin.page.getByRole('heading', { name: 'Panel maestro' })).toBeVisible();
    await login(
      owner.page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await expect(owner.page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
    await login(
      cashier.page,
      testUsers.accounts.cajeroActivo.email,
      testUsers.accounts.cajeroActivo.password,
    );
    await expect(cashier.page.getByTestId(TEST_IDS.payment.amount)).toBeVisible();

    await admin.page
      .getByTestId(TEST_IDS.master.subscription(NEGOCIOS.activo))
      .click();
    const blockedText = 'Suscripción vencida o suspendida';
    await expect(owner.page.getByText(blockedText)).toBeVisible();
    await expect(cashier.page.getByText(blockedText)).toBeVisible();

    const newLogin = await createSession(browser);
    contexts.push(newLogin.context);
    await login(
      newLogin.page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await expect(newLogin.page.getByText(blockedText)).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test('manual reactivation restores open sessions by snapshot and permits a new login', async ({
  browser,
  testUsers,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    const admin = await createSession(browser);
    const owner = await createSession(browser);
    const cashier = await createSession(browser);
    contexts.push(admin.context, owner.context, cashier.context);
    await login(
      admin.page,
      testUsers.accounts.superadmin.email,
      testUsers.accounts.superadmin.password,
    );
    await login(
      owner.page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await login(
      cashier.page,
      testUsers.accounts.cajeroActivo.email,
      testUsers.accounts.cajeroActivo.password,
    );
    await expect(owner.page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
    await expect(cashier.page.getByTestId(TEST_IDS.payment.amount)).toBeVisible();

    const subscriptionButton = admin.page.getByTestId(
      TEST_IDS.master.subscription(NEGOCIOS.activo),
    );
    await subscriptionButton.click();
    await expect(
      owner.page.getByText('Suscripción vencida o suspendida'),
    ).toBeVisible();
    await expect(
      cashier.page.getByText('Suscripción vencida o suspendida'),
    ).toBeVisible();
    await subscriptionButton.click();

    await expect(owner.page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
    await expect(cashier.page.getByTestId(TEST_IDS.payment.amount)).toBeVisible();
    const newLogin = await createSession(browser);
    contexts.push(newLogin.context);
    await login(
      newLogin.page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await expect(newLogin.page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test('expired active business blocks open sessions and a new login', async ({
  browser,
  testUsers,
}) => {
  const contexts: BrowserContext[] = [];
  try {
    const owner = await createSession(browser);
    const cashier = await createSession(browser);
    contexts.push(owner.context, cashier.context);
    await login(
      owner.page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await login(
      cashier.page,
      testUsers.accounts.cajeroActivo.email,
      testUsers.accounts.cajeroActivo.password,
    );
    await expect(owner.page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
    await expect(cashier.page.getByTestId(TEST_IDS.payment.amount)).toBeVisible();

    const expiredAt = Date.now() - 60_000;
    await updateFirestoreDocument(`negocios/${NEGOCIOS.activo}`, {
      activo: true,
      fechaVencimiento: expiredAt,
    });
    await expect(
      owner.page.getByText('Suscripción vencida o suspendida'),
    ).toBeVisible();
    await expect(
      owner.page.getByText(/suscripción venció o fue desactivada/),
    ).toBeVisible();
    await expect(
      cashier.page.getByText('Suscripción vencida o suspendida'),
    ).toBeVisible();

    const newLogin = await createSession(browser);
    contexts.push(newLogin.context);
    await login(
      newLogin.page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await expect(
      newLogin.page.getByText('Suscripción vencida o suspendida'),
    ).toBeVisible();

    const business = await readFirestoreDocument(`negocios/${NEGOCIOS.activo}`);
    expect(persistedBoolean(business?.fields?.activo)).toBe(true);
    expect(persistedNumber(business?.fields?.fechaVencimiento)).toBe(expiredAt);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test('blocks an open session after browser-clock expiry without another Firestore change', async ({
  browser,
  testUsers,
}) => {
  const exactExpiry = Date.now() + 60_000;
  await updateFirestoreDocument(`negocios/${NEGOCIOS.activo}`, {
    activo: true,
    fechaVencimiento: exactExpiry,
  });
  const { context, page } = await createSession(browser);
  try {
    await page.clock.install({ time: new Date(exactExpiry - 60_000) });
    await login(
      page,
      testUsers.accounts.dueno.email,
      testUsers.accounts.dueno.password,
    );
    await expect(page.getByText('Resumen de hoy', { exact: true })).toBeVisible();
    const untilExpiry = exactExpiry - (await page.evaluate(() => Date.now()));

    await page.clock.runFor(untilExpiry + 1);
    await expect(
      page.getByText('Suscripción vencida o suspendida'),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
