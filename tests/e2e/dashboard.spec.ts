import type { Page } from '@playwright/test';
import { E2E_PROJECT_ID, TEST_IDS } from './helpers/constants';
import { readFirestoreDocument } from './helpers/firestore';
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

async function submit(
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
  await page.getByTestId(TEST_IDS.payment.operationOption(operation)).click();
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
  await expect(page.getByRole('alert').last()).toBeVisible();
}

test('T3.4: daily summary contains exact cash, SINPE, credit and payment totals', async ({
  ownerPage,
}) => {
  await submit(ownerPage, '100', 'venta_contado', 'efectivo');
  await submit(ownerPage, '200', 'venta_contado', 'sinpe');
  await submit(ownerPage, '1500', 'venta_credito', undefined, 'cliente-saldo-cero');
  await submit(ownerPage, '400', 'abono', 'efectivo', 'cliente-saldo-cero');
  await submit(ownerPage, '500', 'abono', 'sinpe', 'cliente-saldo-cero');

  const today = costaRicaToday();
  const summaryPath = `negocios/negocio-a/resumenes_diarios/${today}`;

  await expect
    .poll(async () =>
      restInteger(
        await readFirestoreDocument(summaryPath, E2E_PROJECT_ID),
        'cantidadTransacciones',
      ),
    )
    .toBe(5);

  const summary = await readFirestoreDocument(summaryPath, E2E_PROJECT_ID);
  expect(restInteger(summary, 'totalVentasContado')).toBe(300);
  expect(restInteger(summary, 'totalVentasCredito')).toBe(1500);
  expect(restInteger(summary, 'totalAbonosRecibidos')).toBe(900);
  expect(restInteger(summary, 'totalEfectivo')).toBe(500);
  expect(restInteger(summary, 'totalSinpe')).toBe(700);
});
