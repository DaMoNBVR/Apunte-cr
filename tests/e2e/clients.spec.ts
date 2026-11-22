import type { Page } from '@playwright/test';
import { CLIENTES, E2E_PROJECT_ID, TEST_IDS } from './helpers/constants';
import {
  listFirestoreDocuments,
  readFirestoreDocument,
} from './helpers/firestore';
import { expect, test } from './helpers/fixtures';

async function openClients(page: Page) {
  await page.getByRole('button', { name: 'Clientes y fiados' }).click();
  await expect(page.getByTestId(TEST_IDS.clients.create)).toBeVisible();
}

test('validates client creation and editing and persists zero as no limit', async ({
  ownerPage,
}) => {
  await openClients(ownerPage);
  const clientCollection = 'negocios/negocio-a/clientes';
  const baselineClients = await listFirestoreDocuments(clientCollection, E2E_PROJECT_ID);
  const nameInput = ownerPage.getByTestId(TEST_IDS.clients.name);
  const phoneInput = ownerPage.getByTestId(TEST_IDS.clients.phone);
  const limitInput = ownerPage.getByTestId(TEST_IDS.clients.limit);
  const error = ownerPage.getByRole('alert').last();

  await ownerPage.getByTestId(TEST_IDS.clients.create).click();

  async function reject(name: string, phone: string, limit: string) {
    await nameInput.fill(name);
    await phoneInput.fill(phone);
    await limitInput.fill(limit);
    await ownerPage.getByTestId(TEST_IDS.clients.save).click();
    await expect(error).toBeVisible();
    await expect(nameInput).toBeVisible();
    expect(await listFirestoreDocuments(clientCollection, E2E_PROJECT_ID)).toHaveLength(
      baselineClients.length,
    );
  }

  await reject('', '88887777', '0');
  await reject('   ', '88887777', '0');
  await reject('Cliente E2E', '', '0');
  await reject('Cliente E2E', '   ', '0');
  for (const limit of ['', '-1', 'letras', '1.0', '1,5', '1.5']) {
    await reject('Cliente E2E', '88887777', limit);
  }

  await nameInput.fill('Cliente E2E');
  await phoneInput.fill('88887777');
  await limitInput.fill('0');
  await ownerPage.getByTestId(TEST_IDS.clients.save).click();
  await expect(nameInput).toHaveCount(0);

  let clients = await listFirestoreDocuments(clientCollection, E2E_PROJECT_ID);
  expect(clients).toHaveLength(baselineClients.length + 1);
  let createdClient = clients.find(
    (client) => !baselineClients.some((baselineClient) => baselineClient.name === client.name),
  );
  if (!createdClient) throw new Error('No se creó el cliente E2E.');
  expect(createdClient.fields?.limiteCredito).toEqual({ integerValue: '0' });
  const clientId = createdClient.name.split('/').pop();
  if (!clientId) throw new Error('El cliente creado no tiene ID.');

  await ownerPage.getByTestId(TEST_IDS.clients.detail(clientId)).getByText('Editar').click();
  await nameInput.fill('   ');
  await ownerPage.getByTestId(TEST_IDS.clients.save).click();
  await expect(error).toBeVisible();
  await nameInput.fill('Cliente E2E editado');
  await phoneInput.fill('   ');
  await ownerPage.getByTestId(TEST_IDS.clients.save).click();
  await expect(error).toBeVisible();
  await phoneInput.fill('88887777');
  await limitInput.fill('1.5');
  await ownerPage.getByTestId(TEST_IDS.clients.save).click();
  await expect(error).toBeVisible();

  await limitInput.fill('0');
  await ownerPage.getByTestId(TEST_IDS.clients.save).click();
  await expect(nameInput).toHaveCount(0);
  clients = await listFirestoreDocuments(clientCollection, E2E_PROJECT_ID);
  createdClient = clients.find((client) => client.name.endsWith(`/${clientId}`));
  expect(createdClient?.fields?.nombre).toEqual({ stringValue: 'Cliente E2E editado' });
  expect(createdClient?.fields?.limiteCredito).toEqual({ integerValue: '0' });
});

test('rejects invalid quick payments and accepts partial and exact balance', async ({
  ownerPage,
}) => {
  await openClients(ownerPage);
  await ownerPage.getByTestId(TEST_IDS.clients.detail(CLIENTES.conSaldo)).click();
  await expect(ownerPage.getByText('Registrar abono', { exact: true })).toBeVisible();

  const clientPath = `negocios/negocio-a/clientes/${CLIENTES.conSaldo}`;
  const movementPath = 'negocios/negocio-a/movimientos';
  const originalMovements = await listFirestoreDocuments(movementPath, E2E_PROJECT_ID);
  const amountInput = ownerPage.getByTestId(TEST_IDS.clients.paymentAmount);
  const saveButton = ownerPage.getByTestId(TEST_IDS.clients.paymentSave);
  const error = ownerPage.getByRole('alert').last();

  await ownerPage.getByText('Registrar abono', { exact: true }).click();
  for (const amount of ['', ' ', '0', '-1', '1.5', 'texto', '5001']) {
    await amountInput.fill(amount);
    await saveButton.click();
    await expect(error).toBeVisible();
    expect((await readFirestoreDocument(clientPath, E2E_PROJECT_ID))?.fields?.saldoActual)
      .toEqual({ integerValue: '5000' });
    expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
      originalMovements.length,
    );
  }

  await amountInput.fill('2000');
  await saveButton.click();
  await expect(amountInput).toHaveCount(0);
  expect((await readFirestoreDocument(clientPath, E2E_PROJECT_ID))?.fields?.saldoActual)
    .toEqual({ integerValue: '3000' });

  await ownerPage.getByText('Registrar abono', { exact: true }).click();
  await amountInput.fill('3000');
  await saveButton.click();
  await expect(amountInput).toHaveCount(0);
  expect((await readFirestoreDocument(clientPath, E2E_PROJECT_ID))?.fields?.saldoActual)
    .toEqual({ integerValue: '0' });
  expect(await listFirestoreDocuments(movementPath, E2E_PROJECT_ID)).toHaveLength(
    originalMovements.length + 2,
  );
});
