import { expect, test, TEST_IDS } from './helpers/fixtures';

test('owner fixture signs in through Expo Web', async ({ ownerPage }) => {
  await expect(ownerPage.getByText('Resumen de hoy', { exact: true })).toBeVisible();
  await expect(ownerPage.getByTestId(TEST_IDS.login.email)).toHaveCount(0);
});

test('superadmin fixture signs in through Expo Web', async ({ superadminPage }) => {
  await expect(
    superadminPage.getByRole('heading', { name: 'Panel maestro' }),
  ).toBeVisible();
});
