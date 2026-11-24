import {
  CLIENTES,
  E2E_PROJECT_ID,
  FIRESTORE_EMULATOR_HOST,
  FIRESTORE_EMULATOR_PORT,
  NEGOCIOS,
  type TestRole,
} from './constants';
import type { TestUsers } from './auth';

const firestoreEmulatorUrl = (projectId: string) =>
  `http://${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/emulator/v1/projects/${projectId}/databases/(default)/documents`;

type FirestoreScalar = string | number | boolean | null;
type FirestoreDocument = Record<string, FirestoreScalar>;
export type FirestoreRestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { booleanValue: boolean }
  | { nullValue: null };

export interface FirestoreRestDocument {
  name: string;
  fields?: Record<string, FirestoreRestValue>;
}

function encodeValue(value: FirestoreScalar): FirestoreRestValue {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  return Number.isInteger(value)
    ? { integerValue: String(value) }
    : { doubleValue: value };
}

async function writeFirestoreDocument(
  projectId: string,
  path: string,
  document: FirestoreDocument,
  merge = false,
): Promise<void> {
  const fields: Record<string, FirestoreRestValue> = {};
  for (const [key, value] of Object.entries(document)) {
    fields[key] = encodeValue(value);
  }

  const updateMask = merge
    ? `?${Object.keys(document)
        .map((key) => `updateMask.fieldPaths=${encodeURIComponent(key)}`)
        .join('&')}`
    : '';
  const response = await fetch(
    `http://${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/v1/projects/${projectId}/databases/(default)/documents/${path}${updateMask}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer owner',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    },
  );
  if (!response.ok) {
    throw new Error(
      `No se pudo sembrar ${path} en Firestore Emulator (${response.status}): ${await response.text()}`,
    );
  }
}

export async function updateFirestoreDocument(
  path: string,
  fields: FirestoreDocument,
  projectId = E2E_PROJECT_ID,
): Promise<void> {
  await writeFirestoreDocument(projectId, path, fields, true);
}

export async function readFirestoreDocument(
  path: string,
  projectId = E2E_PROJECT_ID,
): Promise<FirestoreRestDocument | null> {
  const response = await fetch(
    `http://${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/v1/projects/${projectId}/databases/(default)/documents/${path}`,
    { headers: { Authorization: 'Bearer owner' } },
  );
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(
      `No se pudo leer ${path} en Firestore Emulator (${response.status}): ${await response.text()}`,
    );
  }
  return (await response.json()) as FirestoreRestDocument;
}

export async function listFirestoreDocuments(
  path: string,
  projectId = E2E_PROJECT_ID,
): Promise<FirestoreRestDocument[]> {
  const response = await fetch(
    `http://${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/v1/projects/${projectId}/databases/(default)/documents/${path}`,
    { headers: { Authorization: 'Bearer owner' } },
  );
  if (!response.ok) {
    throw new Error(
      `No se pudieron listar ${path} en Firestore Emulator (${response.status}): ${await response.text()}`,
    );
  }
  const result = (await response.json()) as {
    documents?: FirestoreRestDocument[];
  };
  return result.documents ?? [];
}

export async function deleteFirestoreDocument(
  path: string,
  projectId = E2E_PROJECT_ID,
): Promise<void> {
  const response = await fetch(
    `http://${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/v1/projects/${projectId}/databases/(default)/documents/${path}`,
    {
      method: 'DELETE',
      headers: { Authorization: 'Bearer owner' },
    },
  );
  if (!response.ok) {
    throw new Error(
      `No se pudo eliminar ${path} en Firestore Emulator (${response.status}): ${await response.text()}`,
    );
  }
}

export async function clearFirestore(projectId = E2E_PROJECT_ID): Promise<void> {
  const response = await fetch(firestoreEmulatorUrl(projectId), {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(
      `No se pudo limpiar Firestore Emulator (${response.status}): ${await response.text()}`,
    );
  }
}

export async function seedFirestore(users: TestUsers): Promise<void> {
  const now = '2026-01-15T12:00:00.000Z';
  const vencimiento = '2030-12-31T23:59:59.999-06:00';
  const perfilNegocio: Record<TestRole, string | null> = {
    superadmin: null,
    dueno: NEGOCIOS.activo,
    cajeroActivo: NEGOCIOS.activo,
    cajeroInactivo: NEGOCIOS.activo,
  };
  const documents: { path: string; fields: FirestoreDocument }[] = [];

  for (const role of Object.keys(users.accounts) as TestRole[]) {
    const account = users.accounts[role];
    documents.push({
      path: `usuarios_globales/${account.uid}`,
      fields: {
        uid: account.uid,
        nombre: role,
        email: account.email,
        rol: role === 'cajeroActivo' || role === 'cajeroInactivo' ? 'cajero' : role,
        negocioId: perfilNegocio[role],
        activo: role !== 'cajeroInactivo',
        fechaCreacion: now,
      },
    });
  }

  documents.push(
    {
      path: `negocios/${NEGOCIOS.activo}`,
      fields: {
        id: NEGOCIOS.activo,
        nombreComercial: 'Negocio de prueba A',
        tipoNegocio: 'pulperia',
        plan: 'prueba',
        fechaVencimiento: vencimiento,
        activo: true,
        cajerosPuedenGestionarClientes: true,
        fechaCreacion: now,
      },
    },
    {
      path: `negocios/${NEGOCIOS.inactivo}`,
      fields: {
        id: NEGOCIOS.inactivo,
        nombreComercial: 'Negocio de prueba B',
        tipoNegocio: 'soda',
        plan: 'mensual',
        fechaVencimiento: vencimiento,
        activo: false,
        cajerosPuedenGestionarClientes: false,
        fechaCreacion: now,
      },
    },
  );

  const clientes = [
    [CLIENTES.sinSaldo, 'Cliente sin saldo', 0, 0],
    [CLIENTES.conSaldo, 'Cliente con saldo', 5000, 0],
    [CLIENTES.limiteCero, 'Cliente sin límite', 0, 0],
    [CLIENTES.limitePositivo, 'Cliente con límite', 1000, 10000],
  ] as const;
  for (const [id, nombre, saldoActual, limiteCredito] of clientes) {
    documents.push({
      path: `negocios/${NEGOCIOS.activo}/clientes/${id}`,
      fields: {
        id,
        nombre,
        telefono: '88880000',
        saldoActual,
        limiteCredito,
        activo: true,
        fechaCreacion: now,
      },
    });
  }

  const movimientos = [
    ['movimiento-contado', 'venta_contado', 2500, 'efectivo', null],
    ['movimiento-fiado', 'venta_credito', 5000, null, CLIENTES.conSaldo],
    ['movimiento-abono', 'abono', 1000, 'sinpe', CLIENTES.conSaldo],
  ] as const;
  for (const [id, tipo, monto, metodoPago, clienteId] of movimientos) {
    documents.push({
      path: `negocios/${NEGOCIOS.activo}/movimientos/${id}`,
      fields: {
        id,
        tipo,
        monto,
        metodoPago,
        clienteId,
        fecha: Date.parse(now),
        detalle: 'Movimiento de prueba',
      },
    });
  }
  documents.push({
    path: `negocios/${NEGOCIOS.activo}/resumenes_diarios/2026-01-15`,
    fields: {
      fecha: '2026-01-15',
      totalContado: 2500,
      totalFiado: 5000,
      totalAbonos: 1000,
      totalEfectivo: 2500,
      totalSinpe: 1000,
      cantidadTransacciones: 3,
    },
  });

  for (const document of documents) {
    await writeFirestoreDocument(users.projectId, document.path, document.fields);
  }
}

export async function resetAndSeedFirestore(users: TestUsers): Promise<void> {
  await clearFirestore(users.projectId);
  await seedFirestore(users);
}
