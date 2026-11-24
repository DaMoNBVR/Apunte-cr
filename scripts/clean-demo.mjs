import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { applicationDefault, cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const DEMO_EMAIL_SUFFIX = '@apuntecr-demo.test';
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--prod')) {
  throw new Error('Uso: npm run demo:clean [-- --prod]');
}

const emulatorVariables = [
  process.env.FIRESTORE_EMULATOR_HOST,
  process.env.FIREBASE_AUTH_EMULATOR_HOST,
].filter(Boolean);
if (emulatorVariables.length === 1) {
  throw new Error(
    'Configure ambos emuladores (Firestore y Auth) o quite sus variables antes de usar --prod.',
  );
}
const usingEmulators = emulatorVariables.length === 2;
if (!usingEmulators && !args.includes('--prod')) {
  throw new Error('Fuera de los emuladores, use --prod para confirmar la eliminación.');
}
if (usingEmulators && args.includes('--prod')) {
  throw new Error('Quite --prod cuando se conecte a los emuladores.');
}

function createAdminApp() {
  const serviceAccountPath = resolve(process.cwd(), 'serviceAccountKey.json');
  let credential;
  let credentialProjectId;

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    credential = applicationDefault();
  } else if (existsSync(serviceAccountPath)) {
    const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
    credential = cert(serviceAccount);
    credentialProjectId = serviceAccount.project_id;
  } else if (!usingEmulators) {
    throw new Error(
      'Configure GOOGLE_APPLICATION_CREDENTIALS o coloque serviceAccountKey.json en la raíz.',
    );
  }

  const projectId =
    process.env.GCLOUD_PROJECT ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    credentialProjectId ||
    (usingEmulators ? 'demo-apuntecr' : undefined);
  return initializeApp({
    ...(credential ? { credential } : {}),
    ...(projectId ? { projectId } : {}),
  });
}

const app = createAdminApp();
const auth = getAuth(app);
const firestore = getFirestore(app);
const businessesSnapshot = await firestore.collection('negocios').get();
const demoBusinesses = businessesSnapshot.docs.filter((doc) =>
  doc.id.startsWith('seed_'),
);
const demoBusinessIds = new Set(demoBusinesses.map((doc) => doc.id));
const realBusinessIds = new Set(
  businessesSnapshot.docs.filter((doc) => !doc.id.startsWith('seed_')).map((doc) => doc.id),
);
const usersSnapshot = await firestore.collection('usuarios_globales').get();
const superadminIds = new Set(
  usersSnapshot.docs
    .filter((doc) => doc.data().rol === 'superadmin')
    .map((doc) => doc.id),
);
const demoUsers = usersSnapshot.docs.filter((doc) => {
  const user = doc.data();
  const belongsToSeedBusiness = demoBusinessIds.has(user.negocioId);
  const hasDemoEmail =
    typeof user.email === 'string' && user.email.endsWith(DEMO_EMAIL_SUFFIX);
  return user.rol !== 'superadmin' && (belongsToSeedBusiness || hasDemoEmail);
});

const authUids = [...new Set(demoUsers.map((doc) => doc.id))];
for (let offset = 0; offset < authUids.length; offset += 1000) {
  const result = await auth.deleteUsers(authUids.slice(offset, offset + 1000));
  const failures = result.errors.filter(
    ({ error }) => error.code !== 'auth/user-not-found',
  );
  if (failures.length > 0) {
    const details = failures
      .map(({ index, error }) => `${authUids[offset + index]}: ${error.message}`)
      .join('; ');
    throw new Error(`No se pudieron eliminar algunas cuentas de Auth: ${details}`);
  }
}

for (let offset = 0; offset < demoUsers.length; offset += 500) {
  const batch = firestore.batch();
  for (const userDoc of demoUsers.slice(offset, offset + 500)) {
    batch.delete(userDoc.ref);
  }
  await batch.commit();
}

for (const businessDoc of demoBusinesses) {
  await firestore.recursiveDelete(businessDoc.ref);
}

const [remainingBusinessesSnapshot, remainingUsersSnapshot] = await Promise.all([
  firestore.collection('negocios').get(),
  firestore.collection('usuarios_globales').get(),
]);
const remainingSeedBusinesses = remainingBusinessesSnapshot.docs.filter((doc) =>
  doc.id.startsWith('seed_'),
);
const remainingDemoUsers = remainingUsersSnapshot.docs.filter((doc) => {
  const user = doc.data();
  const hasDemoEmail =
    typeof user.email === 'string' && user.email.endsWith(DEMO_EMAIL_SUFFIX);
  const referencesSeedBusiness =
    typeof user.negocioId === 'string' && user.negocioId.startsWith('seed_');
  return user.rol !== 'superadmin' && (hasDemoEmail || referencesSeedBusiness);
});
const remainingSuperadminIds = new Set(
  remainingUsersSnapshot.docs
    .filter((doc) => doc.data().rol === 'superadmin')
    .map((doc) => doc.id),
);
const realBusinessCount =
  remainingBusinessesSnapshot.size - remainingSeedBusinesses.length;
const remainingRealBusinessIds = new Set(
  remainingBusinessesSnapshot.docs
    .filter((doc) => !doc.id.startsWith('seed_'))
    .map((doc) => doc.id),
);
const superadminsIntact =
  superadminIds.size === remainingSuperadminIds.size &&
  [...superadminIds].every((uid) => {
    const before = usersSnapshot.docs.find((doc) => doc.id === uid);
    const after = remainingUsersSnapshot.docs.find((doc) => doc.id === uid);
    return (
      remainingSuperadminIds.has(uid) &&
      isDeepStrictEqual(before.data(), after.data())
    );
  });
const realBusinessesIntact =
  realBusinessIds.size === remainingRealBusinessIds.size &&
  [...realBusinessIds].every((id) => {
    const before = businessesSnapshot.docs.find((doc) => doc.id === id);
    const after = remainingBusinessesSnapshot.docs.find((doc) => doc.id === id);
    return (
      remainingRealBusinessIds.has(id) &&
      isDeepStrictEqual(before.data(), after.data())
    );
  });

console.log('Limpieza demo verificada:');
console.log(`- Cuentas superadmin intactas: ${superadminsIntact ? superadminIds.size : 'NO'}`);
console.log(`- Usuarios demo no superadmin restantes: ${remainingDemoUsers.length}`);
console.log(`- Negocios seed_ restantes: ${remainingSeedBusinesses.length}`);
console.log(`- Negocios reales intactos: ${realBusinessesIntact ? realBusinessCount : 'NO'}`);

if (
  remainingDemoUsers.length > 0 ||
  remainingSeedBusinesses.length > 0 ||
  !superadminsIntact ||
  !realBusinessesIntact
) {
  throw new Error('La verificación encontró datos demo que no se eliminaron.');
}
