import { randomUUID } from 'node:crypto';
import {
  deleteApp,
  FirebaseError,
  initializeApp,
  type FirebaseApp,
} from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  AUTH_EMULATOR_URL,
  E2E_PROJECT_ID,
  ROLES,
  TEST_PASSWORD,
  type TestRole,
} from './constants';

export interface TestAccount {
  uid: string;
  email: string;
  password: string;
}

export interface TestUsers {
  app: FirebaseApp;
  auth: Auth;
  accounts: Record<TestRole, TestAccount>;
  projectId: string;
}

export async function clearAuthEmulator(
  projectId = E2E_PROJECT_ID,
): Promise<void> {
  const response = await fetch(
    `${AUTH_EMULATOR_URL}/emulator/v1/projects/${projectId}/accounts`,
    { method: 'DELETE' },
  );
  if (!response.ok) {
    throw new Error(
      `No se pudieron limpiar cuentas de Auth Emulator (${response.status}): ${await response.text()}`,
    );
  }
}

export async function assertAuthAccountAbsent(
  users: TestUsers,
  email: string,
  password: string,
): Promise<void> {
  try {
    const credential = await signInWithEmailAndPassword(users.auth, email, password);
    await signOut(users.auth);
    throw new Error(`La cuenta ${credential.user.uid} no debía existir.`);
  } catch (error: unknown) {
    if (
      error instanceof FirebaseError &&
      [
        'auth/invalid-credential',
        'auth/invalid-email',
        'auth/missing-email',
        'auth/missing-password',
        'auth/user-not-found',
      ].includes(error.code)
    ) {
      return;
    }
    throw error;
  }
}

export async function assertAuthAccountPresent(
  users: TestUsers,
  email: string,
  password: string,
): Promise<void> {
  await signInWithEmailAndPassword(users.auth, email, password);
  await signOut(users.auth);
}

export async function createTestUsers(
  projectId = E2E_PROJECT_ID,
): Promise<TestUsers> {
  const app = initializeApp(
    {
      apiKey: 'fake-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
    },
    `e2e-auth-${randomUUID()}`,
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, AUTH_EMULATOR_URL, { disableWarnings: true });
  const runId = randomUUID();
  const accounts = {} as Record<TestRole, TestAccount>;

  try {
    for (const role of ROLES) {
      const email = `${role}.${runId}@e2e.apuntecr.test`;
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        TEST_PASSWORD,
      );
      accounts[role] = { uid: credential.user.uid, email, password: TEST_PASSWORD };
    }
    return { app, auth, accounts, projectId };
  } catch (error: unknown) {
    for (const role of ROLES) {
      const account = accounts[role];
      if (account) {
        const credential = await signInWithEmailAndPassword(
          auth,
          account.email,
          account.password,
        );
        await deleteUser(credential.user);
      }
    }
    await deleteApp(app);
    throw error;
  }
}

export async function signInTestUser(
  users: TestUsers,
  role: TestRole,
): Promise<void> {
  const account = users.accounts[role];
  await signInWithEmailAndPassword(users.auth, account.email, account.password);
}

export async function signOutTestUser(users: TestUsers): Promise<void> {
  await signOut(users.auth);
}

export async function cleanupTestUsers(users: TestUsers): Promise<void> {
  const errors: unknown[] = [];
  for (const role of ROLES) {
    try {
      await signInTestUser(users, role);
      if (users.auth.currentUser) await deleteUser(users.auth.currentUser);
    } catch (error: unknown) {
      errors.push(error);
    }
  }
  await deleteApp(users.app);
  if (errors.length > 0) {
    throw new AggregateError(errors, 'No se pudieron eliminar todas las cuentas E2E.');
  }
}
