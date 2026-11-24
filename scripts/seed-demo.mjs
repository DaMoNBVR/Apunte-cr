import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applicationDefault, cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const DEMO_PASSWORD = 'Demo1234!';
const DEMO_EMAIL_SUFFIX = '@apuntecr-demo.test';
const DAY_MS = 24 * 60 * 60 * 1000;
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--prod')) {
  throw new Error('Uso: npm run demo:seed [-- --prod]');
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
  throw new Error('Fuera de los emuladores, use --prod para confirmar la escritura.');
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
const now = Date.now();

function costaRicaDay(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Costa_Rica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function dayAtNoon(dayOffset = 0, minute = 0) {
  const [year, month, day] = costaRicaDay(new Date()).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - dayOffset, 18, minute, 0));
  return { date, fechaDia: costaRicaDay(date) };
}

const stores = [
  {
    id: 'seed_soda_el_parque',
    nombreComercial: 'Soda El Parque',
    tipoNegocio: 'soda',
    plan: 'mensual',
    diasPlan: 30,
    dayOffset: 0,
    users: [
      { email: 'dueno.soda@apuntecr-demo.test', nombre: 'María Fernanda Solís', rol: 'dueno' },
      { email: 'cajero1.soda@apuntecr-demo.test', nombre: 'Andrés Rojas', rol: 'cajero' },
      { email: 'cajero2.soda@apuntecr-demo.test', nombre: 'Valeria Jiménez', rol: 'cajero' },
    ],
    customers: [
      { id: 'cliente_ana', nombre: 'Ana Morales', telefono: '8888-1201', limiteCredito: 30000, saldoInicial: 10000 },
      { id: 'cliente_luis', nombre: 'Luis Vargas', telefono: '8888-1202', limiteCredito: 15000, saldoInicial: 0 },
      { id: 'cliente_carlos', nombre: 'Carlos Quesada', telefono: '8888-1203', limiteCredito: 20000, saldoInicial: 4400 },
      { id: 'cliente_maria', nombre: 'María Chacón', telefono: '8888-1204', limiteCredito: 10000, saldoInicial: 0 },
      { id: 'cliente_jose', nombre: 'José Araya', telefono: '8888-1205', limiteCredito: 0, saldoInicial: 7600 },
      { id: 'cliente_sofia', nombre: 'Sofía Brenes', telefono: '8888-1206', limiteCredito: 5000, saldoInicial: 1200 },
    ],
    movements: [
      { id: 'venta_contado_efectivo', tipo: 'venta_contado', monto: 6500, metodoPago: 'efectivo', detalle: '2 casados y 2 frescos', user: 1 },
      { id: 'venta_contado_sinpe', tipo: 'venta_contado', monto: 4200, metodoPago: 'sinpe', detalle: 'Almuerzo ejecutivo y fresco', user: 2 },
      { id: 'venta_contado_tarjeta', tipo: 'venta_contado', monto: 3000, metodoPago: 'tarjeta', detalle: 'Hamburguesa y bebidas', user: 1 },
      { id: 'venta_credito_ana', tipo: 'venta_credito', monto: 5000, metodoPago: 'credito', clienteId: 'cliente_ana', detalle: 'Almuerzo para la familia', user: 1 },
      { id: 'venta_credito_luis', tipo: 'venta_credito', monto: 4500, metodoPago: 'credito', clienteId: 'cliente_luis', detalle: 'Compra de la semana', user: 2 },
      { id: 'abono_ana', tipo: 'abono', monto: 1500, metodoPago: 'efectivo', clienteId: 'cliente_ana', detalle: 'Abono a cuenta', user: 2 },
      { id: 'abono_carlos', tipo: 'abono', monto: 2000, metodoPago: 'sinpe', clienteId: 'cliente_carlos', detalle: 'Abono por SINPE', user: 1 },
    ],
  },
  {
    id: 'seed_pulperia_esquina',
    nombreComercial: 'Pulpería La Esquina',
    tipoNegocio: 'pulperia',
    plan: 'prueba',
    diasPlan: 7,
    dayOffset: 1,
    users: [
      { email: 'dueno.pulperia@apuntecr-demo.test', nombre: 'Óscar Calderón', rol: 'dueno' },
      { email: 'cajero.pulperia@apuntecr-demo.test', nombre: 'Daniela Mora', rol: 'cajero' },
    ],
    customers: [
      { id: 'cliente_pedro', nombre: 'Pedro Alfaro', telefono: '8777-2301', limiteCredito: 15000, saldoInicial: 0 },
      { id: 'cliente_elena', nombre: 'Elena Castro', telefono: '8777-2302', limiteCredito: 10000, saldoInicial: 2400 },
      { id: 'cliente_raul', nombre: 'Raúl Navarro', telefono: '8777-2303', limiteCredito: 20000, saldoInicial: 6000 },
      { id: 'cliente_lucia', nombre: 'Lucía Soto', telefono: '8777-2304', limiteCredito: 0, saldoInicial: 0 },
    ],
    movements: [
      { id: 'venta_contado_efectivo', tipo: 'venta_contado', monto: 1800, metodoPago: 'efectivo', detalle: 'Pan, leche y huevos', user: 1 },
      { id: 'venta_contado_sinpe', tipo: 'venta_contado', monto: 2600, metodoPago: 'sinpe', detalle: 'Artículos de limpieza', user: 1 },
      { id: 'venta_credito_pedro', tipo: 'venta_credito', monto: 3200, metodoPago: 'credito', clienteId: 'cliente_pedro', detalle: 'Compra de abarrotes', user: 1 },
      { id: 'venta_credito_elena', tipo: 'venta_credito', monto: 2400, metodoPago: 'credito', clienteId: 'cliente_elena', detalle: 'Víveres para la semana', user: 1 },
      { id: 'abono_elena', tipo: 'abono', monto: 1000, metodoPago: 'sinpe', clienteId: 'cliente_elena', detalle: 'Abono a cuenta', user: 1 },
    ],
  },
];

async function ensureDemoUser(user) {
  if (!user.email.endsWith(DEMO_EMAIL_SUFFIX)) {
    throw new Error(`Email fuera del dominio demo: ${user.email}`);
  }

  let authUser;
  try {
    authUser = await auth.getUserByEmail(user.email);
  } catch (error) {
    if (error.code !== 'auth/user-not-found') {
      throw error;
    }
  }

  if (authUser) {
    const profile = await firestore
      .collection('usuarios_globales')
      .doc(authUser.uid)
      .get();
    if (profile.exists && profile.data()?.rol === 'superadmin') {
      throw new Error(`Se rehúsa modificar el perfil superadmin ${user.email}.`);
    }
  }

  const savedUser = authUser
    ? await auth.updateUser(authUser.uid, {
        password: DEMO_PASSWORD,
        displayName: user.nombre,
        disabled: false,
      })
    : await auth.createUser({
        email: user.email,
        password: DEMO_PASSWORD,
        displayName: user.nombre,
      });

  return {
    uid: savedUser.uid,
    email: user.email,
    nombre: user.nombre,
    negocioId: user.negocioId,
    rol: user.rol,
    activo: true,
    creadoEn: now,
  };
}

for (const store of stores) {
  const userProfiles = await Promise.all(
    store.users.map((user) => ensureDemoUser({ ...user, negocioId: store.id })),
  );
  const movementData = store.movements.map((movement, index) => {
    const { date, fechaDia } = dayAtNoon(store.dayOffset, index);
    const user = userProfiles[movement.user];
    const customer = store.customers.find(({ id }) => id === movement.clienteId);
    return {
      id: movement.id,
      tipo: movement.tipo,
      monto: movement.monto,
      metodoPago: movement.metodoPago,
      clienteId: movement.clienteId ?? null,
      clienteNombre: customer?.nombre ?? null,
      detalle: movement.detalle,
      creadoPorUid: user.uid,
      creadoPorNombre: user.nombre,
      fecha: date.getTime(),
      fechaDia,
    };
  });

  const balances = new Map(
    store.customers.map((customer) => [customer.id, customer.saldoInicial]),
  );
  const summaries = new Map();
  for (const movement of movementData) {
    if (movement.clienteId) {
      const currentBalance = balances.get(movement.clienteId);
      balances.set(
        movement.clienteId,
        currentBalance + (movement.tipo === 'venta_credito' ? movement.monto : -movement.monto),
      );
    }

    const summary = summaries.get(movement.fechaDia) ?? {
      fechaDia: movement.fechaDia,
      totalVentasContado: 0,
      totalVentasCredito: 0,
      totalAbonosRecibidos: 0,
      totalEfectivo: 0,
      totalSinpe: 0,
      totalTarjeta: 0,
      cantidadTransacciones: 0,
    };
    if (movement.tipo === 'venta_contado') summary.totalVentasContado += movement.monto;
    if (movement.tipo === 'venta_credito') summary.totalVentasCredito += movement.monto;
    if (movement.tipo === 'abono') summary.totalAbonosRecibidos += movement.monto;
    if (movement.metodoPago === 'efectivo') summary.totalEfectivo += movement.monto;
    if (movement.metodoPago === 'sinpe') summary.totalSinpe += movement.monto;
    if (movement.metodoPago === 'tarjeta') summary.totalTarjeta += movement.monto;
    summary.cantidadTransacciones += 1;
    summaries.set(movement.fechaDia, summary);
  }

  const businessRef = firestore.collection('negocios').doc(store.id);
  const batch = firestore.batch();
  batch.set(businessRef, {
    id: store.id,
    nombreComercial: store.nombreComercial,
    tipoNegocio: store.tipoNegocio,
    activo: true,
    cajerosPuedenGestionarClientes: false,
    plan: store.plan,
    fechaVencimiento: now + store.diasPlan * DAY_MS,
    creadoEn: now,
  });
  for (const profile of userProfiles) {
    batch.set(firestore.collection('usuarios_globales').doc(profile.uid), profile);
  }
  for (const customer of store.customers) {
    batch.set(businessRef.collection('clientes').doc(customer.id), {
      id: customer.id,
      nombre: customer.nombre,
      telefono: customer.telefono,
      limiteCredito: customer.limiteCredito,
      saldoActual: balances.get(customer.id),
      ultimaActividad: now,
      activo: true,
    });
  }
  for (const movement of movementData) {
    batch.set(businessRef.collection('movimientos').doc(movement.id), movement);
  }
  for (const summary of summaries.values()) {
    batch.set(businessRef.collection('resumenes_diarios').doc(summary.fechaDia), summary);
  }

  await batch.commit();
  console.log(`Listo: ${store.id} (${store.users.length} usuarios, ${store.customers.length} clientes).`);
}

console.log(`Contraseña común de demo: ${DEMO_PASSWORD}`);
