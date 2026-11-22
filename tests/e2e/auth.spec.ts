import { TEST_PASSWORD } from './helpers/constants';
import { deleteFirestoreDocument } from './helpers/firestore';
import { expect, test, TEST_IDS } from './helpers/fixtures';

test('rejects invalid login input and keeps the email on screen', async ({
  page,
  testUsers,
}) => {
  const error = page.getByTestId(TEST_IDS.login.error);
  const emailInput = page.getByTestId(TEST_IDS.login.email);
  const passwordInput = page.getByTestId(TEST_IDS.login.password);

  await page.goto('/');

  async function submit(email: string, password: string, expected?: string) {
    await emailInput.fill(email);
    await passwordInput.fill(password);
    const enteredEmail = await emailInput.inputValue();
    await page.getByTestId(TEST_IDS.login.submit).click();
    await expect(error).toBeVisible();
    if (expected) await expect(error).toHaveText(expected);
    await expect(emailInput).toHaveValue(enteredEmail);
  }

  await submit('', '', 'Ingrese su correo electrónico.');
  await submit('   ', TEST_PASSWORD, 'Ingrese su correo electrónico.');
  await submit(testUsers.accounts.dueno.email, '', 'Ingrese su contraseña.');
  await submit(testUsers.accounts.dueno.email, '   ', 'Ingrese su contraseña.');

  for (const invalidEmail of ['sin-arroba', 'usuario@', '@dominio.com', 'usuario@.com']) {
    await submit(invalidEmail, TEST_PASSWORD);
  }

  await submit(testUsers.accounts.dueno.email, '12345');
  await submit('no-existe@e2e.apuntecr.test', TEST_PASSWORD);

  const missingProfileUser = testUsers.accounts.dueno;
  await deleteFirestoreDocument(`usuarios_globales/${missingProfileUser.uid}`);
  await submit(missingProfileUser.email, missingProfileUser.password);

  const inactiveUser = testUsers.accounts.cajeroInactivo;
  await submit(inactiveUser.email, inactiveUser.password);
});
