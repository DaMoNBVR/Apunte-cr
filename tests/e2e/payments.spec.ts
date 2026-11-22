import type { Page } from '@playwright/test';
import { E2E_PROJECT_ID, TEST_IDS } from './helpers/constants';
import { listFirestoreDocuments, readFirestoreDocument } from './helpers/firestore';
import { expect, test } from './helpers/fixtures';

function costaRicaToday(): string {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Costa_Rica',
  });
}

function restInteger(
  document: Awaited<ReturnType<typeof readFirestoreDocument>>,
  field: string,
): number {
  const value = document?.fields?.[field];
  if (!value) return 0;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  return 0;
}

async function submitPayment(
  page: Page,
  amount: string,
  operation: 'venta_contado' | 'venta_credito' | 'abono',
  method?: 'efectivo' | 'sinpe',
  clientId?: string,
): Promise<void> {
  const amountInput = page.getByTestId(TEST_IDS.payment.amount);
  if (!(await amountInput.isVisible())) {
    await page.getByRole('button', { name: 'Registrar operación' }).click();
  }
  await amountInput.fill(amount);
  await page
    .getByTestId(TEST_IDS.payment.operationOption(operation))
    .click();
  if (method) {
    await page.getByTestId(TEST_IDS.payment.cashOption(method)).click();
  }
  if (clientId) {
    await page.getByTestId(TEST_IDS.payment.client).click();
    const clientSearch = page.getByTestId(TEST_IDS.payment.clientSearch);
    if (await clientSearch.isVisible()) {
      await clientSearch.fill('');
    }
    await page.getByTestId(TEST_IDS.payment.clientOption(clientId)).click();
  }
  await page.getByTestId(TEST_IDS.payment.submit).click();
}

test('rejects invalid quick-payment amounts and accepts a positive safe integer', async ({
  ownerPage,
}) => {
  const amountInput = ownerPage.getByTestId(TEST_IDS.payment.amount);
  await ownerPage.getByRole('button', { name: 'Registrar operación' }).click();
  await expect(amountInput).toBeVisible();
  await ownerPage
    .getByTestId(TEST_IDS.payment.operationOption('venta_contado'))
    .click();

  const movementPath = 'negocios/negocio-a/movimientos';
  const summaryPath = 'negocios/negocio-a/resumenes_diarios';
  const initialMovements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);
  const initialSummaries = await listFirestoreDocuments(summaryPath, E2E_PROJECT_ID);
  const error = ownerPage.getByRole('alert').last();

  for (const amount of [
    '',
    '   ',
    '0',
    '-1',
    '1.5',
    'texto',
    'Infinity',
    'NaN',
    '9007199254740992',
  ]) {
    await amountInput.fill(amount);
    await ownerPage.getByTestId(TEST_IDS.payment.submit).click();
    await expect(error).toBeVisible();
    expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
      initialMovements.length,
    );
    expect(await listFirestoreDocuments(summaryPath, E2E_PROJECT_ID)).toEqual(
      initialSummaries,
    );
  }

  await amountInput.fill('1');
  await ownerPage.getByTestId(TEST_IDS.payment.submit).click();
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
    initialMovements.length + 1,
  );
  expect(await listFirestoreDocuments(summaryPath, E2E_PROJECT_ID)).toHaveLength(
    initialSummaries.length + 1,
  );
  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Costa_Rica',
  });
  const summary = await readFirestoreDocument(
    `${summaryPath}/${today}`,
    E2E_PROJECT_ID,
  );
  expect(
    summary?.fields?.totalVentasContado &&
      'integerValue' in summary.fields.totalVentasContado
      ? Number(summary.fields.totalVentasContado.integerValue)
      : Number.NaN,
  ).toBeGreaterThan(0);
});

test('T3.1: cash sales update daily cash and SINPE totals and transaction count', async ({
  ownerPage,
}) => {
  const movementPath = 'negocios/negocio-a/movimientos';
  const summaryPath = 'negocios/negocio-a/resumenes_diarios';
  const initialMovements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);

  await submitPayment(ownerPage, '1000', 'venta_contado', 'efectivo');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();

  await submitPayment(ownerPage, '2000', 'venta_contado', 'sinpe');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();

  await submitPayment(ownerPage, '1', 'venta_contado', 'efectivo');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();

  const today = costaRicaToday();
  await expect
    .poll(async () =>
      (await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).length,
    )
    .toBe(initialMovements.length + 3);

  const movements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);
  const todayMovements = movements.filter((movement) => {
    const fechaDia = movement.fields?.fechaDia;
    return (
      fechaDia &&
      'stringValue' in fechaDia &&
      fechaDia.stringValue === today
    );
  });
  expect(todayMovements).toHaveLength(3);
  for (const movement of todayMovements) {
    expect(
      movement.fields?.tipo &&
        'stringValue' in movement.fields.tipo
        ? movement.fields.tipo.stringValue
        : null,
    ).toBe('venta_contado');
  }

  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(`${summaryPath}/${today}`, E2E_PROJECT_ID),
        'totalVentasContado',
      ),
    )
    .toBe(3001);

  const summary = await readFirestoreDocument(
    `${summaryPath}/${today}`,
    E2E_PROJECT_ID,
  );
  expect(
    restInteger(summary, 'totalVentasContadoEfectivo') +
      restInteger(summary, 'totalEfectivo'),
  ).toBeGreaterThanOrEqual(1001);
  expect(restInteger(summary, 'totalSinpe')).toBeGreaterThanOrEqual(2000);
  expect(restInteger(summary, 'cantidadTransacciones')).toBeGreaterThanOrEqual(3);
});

test('T3.2: credit sales respect debt and credit limits', async ({
  ownerPage,
}) => {
  const movementPath = 'negocios/negocio-a/movimientos';
  const initialMovements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);
  const sinSaldo = 'cliente-saldo-cero';
  const conSaldo = 'cliente-saldo-positivo';
  const limiteCero = 'cliente-limite-cero';
  const limitePositivo = 'cliente-limite-positivo';

  await submitPayment(ownerPage, '1000', 'venta_credito', undefined, sinSaldo);
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(
          `negocios/negocio-a/clientes/${sinSaldo}`,
          E2E_PROJECT_ID,
        ),
        'saldoActual',
      ),
    )
    .toBe(1000);

  await submitPayment(ownerPage, '2500', 'venta_credito', undefined, conSaldo);
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(
          `negocios/negocio-a/clientes/${conSaldo}`,
          E2E_PROJECT_ID,
        ),
        'saldoActual',
      ),
    )
    .toBe(7500);

  await submitPayment(ownerPage, '8000', 'venta_credito', undefined, limitePositivo);
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(
          `negocios/negocio-a/clientes/${limitePositivo}`,
          E2E_PROJECT_ID,
        ),
        'saldoActual',
      ),
    )
    .toBe(9000);

  await submitPayment(ownerPage, '1000', 'venta_credito', undefined, limitePositivo);
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(
          `negocios/negocio-a/clientes/${limitePositivo}`,
          E2E_PROJECT_ID,
        ),
        'saldoActual',
      ),
    )
    .toBe(10000);

  await submitPayment(ownerPage, '1', 'venta_credito', undefined, limitePositivo);
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  expect(
    restInteger(
      await readFirestoreDocument(
        `negocios/negocio-a/clientes/${limitePositivo}`,
        E2E_PROJECT_ID,
      ),
      'saldoActual',
    ),
  ).toBe(10000);

  await submitPayment(ownerPage, '500', 'venta_credito', undefined, limiteCero);
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(
          `negocios/negocio-a/clientes/${limiteCero}`,
          E2E_PROJECT_ID,
        ),
        'saldoActual',
      ),
    )
    .toBe(500);

  expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
    initialMovements.length + 5,
  );
});

test('T3.3: partial and total payments reduce debt and reject invalid amounts', async ({
  ownerPage,
}) => {
  const movementPath = 'negocios/negocio-a/movimientos';
  const clientPath = 'negocios/negocio-a/clientes/cliente-saldo-cero';
  const initialMovements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);

  await submitPayment(ownerPage, '10000', 'venta_credito', undefined, 'cliente-saldo-cero');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () => restInteger(await readFirestoreDocument(clientPath, E2E_PROJECT_ID), 'saldoActual'))
    .toBe(10000);

  await submitPayment(ownerPage, '2500', 'abono', 'efectivo', 'cliente-saldo-cero');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () => restInteger(await readFirestoreDocument(clientPath, E2E_PROJECT_ID), 'saldoActual'))
    .toBe(7500);

  await submitPayment(ownerPage, '7500', 'abono', 'efectivo', 'cliente-saldo-cero');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  await expect
    .poll(async () => restInteger(await readFirestoreDocument(clientPath, E2E_PROJECT_ID), 'saldoActual'))
    .toBe(0);

  for (const invalidAmount of ['100', '0']) {
    const before = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);
    await submitPayment(ownerPage, invalidAmount, 'abono', 'efectivo');
    await expect(ownerPage.getByRole('alert').last()).toBeVisible();
    expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toEqual(before);
  }
  expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
    initialMovements.length + 3,
  );
});

test('T3.5: financial writes are atomic on failure and coherent on success', async ({
  ownerPage,
}) => {
  const movementPath = 'negocios/negocio-a/movimientos';
  const clientPath =
    'negocios/negocio-a/clientes/cliente-limite-positivo';
  const summaryPath = 'negocios/negocio-a/resumenes_diarios';
  const today = costaRicaToday();
  const initialMovements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);
  const initialClient = await readFirestoreDocument(clientPath, E2E_PROJECT_ID);
  const initialBalance = restInteger(initialClient, 'saldoActual');

  await submitPayment(ownerPage, '10001', 'venta_credito', undefined, 'cliente-limite-positivo');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();
  expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toEqual(initialMovements);
  expect(
    restInteger(
      await readFirestoreDocument(clientPath, E2E_PROJECT_ID),
      'saldoActual',
    ),
  ).toBe(initialBalance);

  await submitPayment(ownerPage, '123', 'venta_credito', undefined, 'cliente-limite-positivo');
  await expect(ownerPage.getByRole('alert').last()).toBeVisible();

  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(clientPath, E2E_PROJECT_ID),
        'saldoActual',
      ),
    )
    .toBe(initialBalance + 123);
  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(`${summaryPath}/${today}`, E2E_PROJECT_ID),
        'cantidadTransacciones',
      ),
    )
    .toBeGreaterThan(0);
  expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
    initialMovements.length + 1,
  );
  const summary = await readFirestoreDocument(
    `${summaryPath}/${today}`,
    E2E_PROJECT_ID,
  );
  expect(
    Math.max(
      restInteger(summary, 'totalVentasFiado'),
      restInteger(summary, 'totalVentasCredito'),
      restInteger(summary, 'totalFiado'),
    ),
  ).toBeGreaterThanOrEqual(123);
});
