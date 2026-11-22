import { randomUUID } from 'node:crypto';
import {
  assertAuthAccountAbsent,
  assertAuthAccountPresent,
} from './helpers/auth';
import { E2E_PROJECT_ID, TEST_IDS, TEST_PASSWORD } from './helpers/constants';
import { listFirestoreDocuments } from './helpers/firestore';
import { expect, test } from './helpers/fixtures';

test('validates cashier fields and accepts a six-character password', async ({
  ownerPage,
  testUsers,
}) => {
  await ownerPage.getByRole('button', { name: 'Gestionar empleados' }).click();
  await ownerPage.getByTestId(TEST_IDS.employees.create).click();

  const baselineProfiles = await listFirestoreDocuments('usuarios_globales', E2E_PROJECT_ID);
  const error = ownerPage.getByRole('alert').last();
  const nameInput = ownerPage.getByTestId(TEST_IDS.employees.name);
  const emailInput = ownerPage.getByTestId(TEST_IDS.employees.email);
  const passwordInput = ownerPage.getByTestId(TEST_IDS.employees.password);
  const validEmail = `cashier-${randomUUID()}@e2e.apuntecr.test`;

  async function reject(name: string, email: string, password: string) {
    await nameInput.fill(name);
    await emailInput.fill(email);
    await passwordInput.fill(password);
    await ownerPage.getByTestId(TEST_IDS.employees.save).click();
    await expect(error).toBeVisible();
    await expect(nameInput).toBeVisible();
    await assertAuthAccountAbsent(testUsers, email, password);
    expect(await listFirestoreDocuments('usuarios_globales', E2E_PROJECT_ID)).toHaveLength(
      baselineProfiles.length,
    );
  }

  await reject('', '', '');
  await reject('   ', validEmail, TEST_PASSWORD);
  await reject('Cajero E2E', '', TEST_PASSWORD);
  await reject('Cajero E2E', 'correo-invalido', TEST_PASSWORD);
  await reject('Cajero E2E', validEmail, '');
  for (const password of ['1', '1234', '12345']) {
    await reject('Cajero E2E', validEmail, password);
  }

  await nameInput.fill('Cajero E2E');
  await emailInput.fill(validEmail);
  await passwordInput.fill('Abc123');
  await ownerPage.getByTestId(TEST_IDS.employees.save).click();
  await expect(nameInput).toHaveCount(0);
  await assertAuthAccountPresent(testUsers, validEmail, 'Abc123');
  expect(await listFirestoreDocuments('usuarios_globales', E2E_PROJECT_ID)).toHaveLength(
    baselineProfiles.length + 1,
  );
});
