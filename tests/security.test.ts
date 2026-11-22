/// <reference types="node" />

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  it,
} from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  getDoc,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { readFileSync } from "node:fs";

const projectId = "apunte-cr-security-tests";
let testEnv: RulesTestEnvironment;

const customerData = {
  id: "cliente1",
  nombre: "Cliente de prueba",
  telefono: "88880000",
  limiteCredito: 0,
  saldoActual: 0,
  ultimaActividad: 0,
  activo: true,
};

const movementData = {
  id: "movimiento-nuevo",
  tipo: "venta_credito",
  monto: 1000,
  metodoPago: "credito",
  clienteId: "cliente1",
  clienteNombre: "Cliente de prueba",
  detalle: "Venta de prueba",
  creadoPorUid: "cajeroA",
  creadoPorNombre: "Cajero A",
  fecha: 1700000000000,
  fechaDia: "2026-11-21",
};

const summaryData = {
  fechaDia: "2026-11-21",
  totalVentasContado: 1000,
  totalVentasCredito: 500,
  totalAbonosRecibidos: 250,
  totalEfectivo: 1000,
  totalSinpe: 500,
  totalTarjeta: 0,
  cantidadTransacciones: 3,
};

const futureExpiration = Date.now() + 365 * 24 * 60 * 60 * 1000;

async function seedData(): Promise<void> {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, "negocios", "negocioA"), {
        id: "negocioA",
        activo: true,
        cajerosPuedenGestionarClientes: true,
        fechaVencimiento: futureExpiration,
      }),
      setDoc(doc(db, "negocios", "negocioB"), {
        id: "negocioB",
        activo: true,
        cajerosPuedenGestionarClientes: false,
        fechaVencimiento: futureExpiration,
      }),
      setDoc(doc(db, "usuarios_globales", "superadmin"), {
        uid: "superadmin",
        negocioId: null,
        rol: "superadmin",
        activo: true,
      }),
      setDoc(doc(db, "usuarios_globales", "cajeroA"), {
        uid: "cajeroA",
        negocioId: "negocioA",
        rol: "cajero",
        activo: true,
      }),
      setDoc(doc(db, "usuarios_globales", "duenoA"), {
        uid: "duenoA",
        negocioId: "negocioA",
        rol: "dueno",
        activo: true,
      }),
      setDoc(doc(db, "usuarios_globales", "cajeroB"), {
        uid: "cajeroB",
        negocioId: "negocioB",
        rol: "cajero",
        activo: true,
      }),
      setDoc(doc(db, "usuarios_globales", "cajeroInactivo"), {
        uid: "cajeroInactivo",
        negocioId: "negocioA",
        rol: "cajero",
        activo: false,
      }),
      setDoc(doc(db, "negocios/negocioA/clientes/cliente1"), customerData),
      setDoc(doc(db, "negocios/negocioB/clientes/cliente1"), customerData),
      setDoc(doc(db, "negocios/negocioA/movimientos/movimiento1"), {
        ...movementData,
        id: "movimiento1",
      }),
      setDoc(doc(db, "negocios/negocioA/movimientos/movimiento2"), {
        ...movementData,
        id: "movimiento2",
        creadoPorUid: "duenoA",
        creadoPorNombre: "Dueño A",
      }),
      setDoc(doc(db, "negocios/negocioA/resumenes_diarios/2026-11-21"), {
        ...summaryData,
      }),
    ]);
  });
}

describe("seguridad de Firestore", () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId,
      firestore: {
        host: "127.0.0.1",
        port: 8080,
        rules: readFileSync(
          new URL("../firebase/firestore.rules", import.meta.url),
          "utf8",
        ),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await seedData();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it("aísla los datos de negocioA de negocioB", async () => {
    const db = testEnv.authenticatedContext("cajeroA").firestore();

    await assertSucceeds(
      getDoc(doc(db, "negocios/negocioA/clientes/cliente1")),
    );
    await assertFails(
      getDoc(doc(db, "negocios/negocioB/clientes/cliente1")),
    );
    await assertSucceeds(
      setDoc(
        doc(db, "negocios/negocioA/clientes/clienteA"),
        { ...customerData, id: "clienteA" },
      ),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioB/clientes/clienteB"),
        { ...customerData, id: "clienteB" },
      ),
    );
    await assertFails(
      updateDoc(doc(db, "negocios/negocioB/clientes/cliente1"), {
        nombre: "Cambio ajeno",
      }),
    );
  });

  it("permite al superadmin cruzar negocios y al dueño leer solo su negocio", async () => {
    const superadminDb = testEnv.authenticatedContext("superadmin").firestore();
    await assertSucceeds(
      getDoc(doc(superadminDb, "negocios/negocioA/clientes/cliente1")),
    );
    await assertSucceeds(
      getDoc(doc(superadminDb, "negocios/negocioB/clientes/cliente1")),
    );
    await assertSucceeds(
      setDoc(
        doc(superadminDb, "negocios/negocioB/movimientos/movimientoB"),
        { ...movementData, id: "movimientoB", creadoPorUid: "superadmin" },
      ),
    );

    const ownerDb = testEnv.authenticatedContext("duenoA").firestore();
    await assertSucceeds(
      getDoc(doc(ownerDb, "negocios/negocioA/clientes/cliente1")),
    );
    await assertFails(
      getDoc(doc(ownerDb, "negocios/negocioB/clientes/cliente1")),
    );
  });

  it("impide movimientos ajenos o modificaciones de movimientos", async () => {
    const cashierDb = testEnv.authenticatedContext("cajeroA").firestore();
    await assertFails(
      setDoc(
        doc(cashierDb, "negocios/negocioA/movimientos/ajeno"),
        { ...movementData, creadoPorUid: "cajeroB" },
      ),
    );
    await assertFails(
      setDoc(
        doc(cashierDb, "negocios/negocioB/movimientos/ajeno"),
        { ...movementData, creadoPorUid: "cajeroA" },
      ),
    );
    await assertFails(
      updateDoc(doc(cashierDb, "negocios/negocioA/movimientos/movimiento1"), {
        monto: 2000,
      }),
    );
    await assertFails(
      deleteDoc(doc(cashierDb, "negocios/negocioA/movimientos/movimiento1")),
    );
  });

  it("impide que un cajero elimine movimientos", async () => {
    const db = testEnv.authenticatedContext("cajeroA").firestore();

    await assertFails(
      deleteDoc(doc(db, "negocios/negocioA/movimientos/movimiento1")),
    );
  });

  it("bloquea operaciones cuando el negocio esta inactivo", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), "negocios/negocioA"), {
        activo: false,
      });
    });
    const db = testEnv.authenticatedContext("cajeroA").firestore();

    await assertSucceeds(getDoc(doc(db, "negocios/negocioA")));
    await assertFails(
      getDoc(doc(db, "negocios/negocioA/clientes/cliente1")),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/clientes/cliente2"),
        { ...customerData, id: "cliente2" },
      ),
    );
  });

  it("bloquea operaciones cuando el negocio esta vencido aunque siga activo", async () => {
    const db = testEnv.authenticatedContext("cajeroA").firestore();
    await assertSucceeds(
      getDoc(doc(db, "negocios/negocioA/clientes/cliente1")),
    );
    await assertSucceeds(
      getDoc(doc(db, "negocios/negocioA/movimientos/movimiento1")),
    );
    await assertSucceeds(
      getDoc(doc(db, "negocios/negocioA/resumenes_diarios/2026-11-21")),
    );

    await testEnv.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), "negocios/negocioA"), {
        fechaVencimiento: 1,
      });
    });

    await assertSucceeds(getDoc(doc(db, "negocios/negocioA")));
    await assertFails(
      getDoc(doc(db, "negocios/negocioA/clientes/cliente1")),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/clientes/clienteVencido"),
        { ...customerData, id: "clienteVencido" },
      ),
    );
    await assertFails(
      getDoc(doc(db, "negocios/negocioA/movimientos/movimiento1")),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/movimientos/movimientoVencido"),
        { ...movementData, id: "movimientoVencido" },
      ),
    );
    await assertFails(
      getDoc(doc(db, "negocios/negocioA/resumenes_diarios/2026-11-21")),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/resumenes_diarios/2026-11-22"),
        { ...summaryData, fechaDia: "2026-11-22" },
      ),
    );
  });

  it("prohibe saldos negativos al crear o actualizar clientes", async () => {
    const db = testEnv.authenticatedContext("cajeroA").firestore();

    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/clientes/cliente1"),
        { ...customerData, saldoActual: -1 },
        { merge: true },
      ),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/clientes/cliente2"),
        { ...customerData, id: "cliente2", saldoActual: -1 },
      ),
    );
  });

  it("rechaza límites negativos al crear o actualizar clientes", async () => {
    const db = testEnv.authenticatedContext("cajeroA").firestore();

    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/clientes/clienteLimite"),
        { ...customerData, id: "clienteLimite", limiteCredito: -1 },
      ),
    );
    await assertFails(
      updateDoc(doc(db, "negocios/negocioA/clientes/cliente1"), {
        limiteCredito: -1,
      }),
    );
  });

  it("aplica el permiso de gestión de clientes por rol y negocio", async () => {
    const cashierA = testEnv.authenticatedContext("cajeroA").firestore();
    await assertSucceeds(
      setDoc(
        doc(cashierA, "negocios/negocioA/clientes/clientePermitido"),
        { ...customerData, id: "clientePermitido", limiteCredito: 10000 },
      ),
    );
    await assertSucceeds(
      updateDoc(doc(cashierA, "negocios/negocioA/clientes/cliente1"), {
        limiteCredito: 5000,
      }),
    );

    await testEnv.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), "negocios/negocioA"), {
        cajerosPuedenGestionarClientes: false,
      });
    });
    await assertFails(
      setDoc(
        doc(cashierA, "negocios/negocioA/clientes/clienteBloqueado"),
        { ...customerData, id: "clienteBloqueado" },
      ),
    );
    await assertFails(
      updateDoc(doc(cashierA, "negocios/negocioA/clientes/cliente1"), {
        nombre: "Bloqueado",
      }),
    );

    const ownerDb = testEnv.authenticatedContext("duenoA").firestore();
    await assertSucceeds(
      setDoc(
        doc(ownerDb, "negocios/negocioA/clientes/clienteDueno"),
        { ...customerData, id: "clienteDueno" },
      ),
    );

    const superadminDb = testEnv.authenticatedContext("superadmin").firestore();
    await assertSucceeds(
      setDoc(
        doc(superadminDb, "negocios/negocioB/clientes/clienteSuperadmin"),
        { ...customerData, id: "clienteSuperadmin" },
      ),
    );
  });

  it("rechaza que un cajero modifique perfiles o permisos del negocio", async () => {
    const db = testEnv.authenticatedContext("cajeroA").firestore();

    await assertFails(
      updateDoc(doc(db, "usuarios_globales", "cajeroInactivo"), {
        activo: true,
      }),
    );
    await assertFails(
      updateDoc(doc(db, "usuarios_globales", "cajeroA"), {
        activo: false,
      }),
    );
    await assertFails(
      updateDoc(doc(db, "negocios/negocioA"), {
        cajerosPuedenGestionarClientes: false,
      }),
    );
  });

  it("limita al dueño a sus cajeros y su negocio, y conserva acceso global al superadmin", async () => {
    const ownerDb = testEnv.authenticatedContext("duenoA").firestore();

    await assertSucceeds(
      updateDoc(doc(ownerDb, "usuarios_globales", "cajeroA"), {
        activo: false,
      }),
    );
    await assertFails(
      updateDoc(doc(ownerDb, "usuarios_globales", "cajeroA"), {
        rol: "dueno",
      }),
    );
    await assertFails(
      updateDoc(doc(ownerDb, "usuarios_globales", "cajeroB"), {
        activo: false,
      }),
    );
    await assertSucceeds(
      updateDoc(doc(ownerDb, "negocios/negocioA"), {
        cajerosPuedenGestionarClientes: false,
      }),
    );
    await assertFails(
      updateDoc(doc(ownerDb, "negocios/negocioA"), {
        activo: false,
      }),
    );
    await assertFails(
      updateDoc(doc(ownerDb, "negocios/negocioB"), {
        cajerosPuedenGestionarClientes: true,
      }),
    );

    const superadminDb = testEnv.authenticatedContext("superadmin").firestore();
    await assertSucceeds(
      updateDoc(doc(superadminDb, "usuarios_globales", "cajeroB"), {
        activo: true,
      }),
    );
    await assertSucceeds(
      updateDoc(doc(superadminDb, "negocios/negocioB"), {
        cajerosPuedenGestionarClientes: true,
      }),
    );
    await assertSucceeds(
      getDoc(doc(superadminDb, "negocios/negocioB/clientes/cliente1")),
    );
  });

  it("bloquea las operaciones del cajero inactivo", async () => {
    const db = testEnv.authenticatedContext("cajeroInactivo").firestore();

    await assertFails(
      getDoc(doc(db, "negocios/negocioA/clientes/cliente1")),
    );
    await assertFails(
      setDoc(
        doc(db, "negocios/negocioA/clientes/clienteNuevo"),
        { ...customerData, id: "clienteNuevo" },
      ),
    );
  });

  it("permite al dueño cambiar solo el estado de cajeros de su negocio", async () => {
    const db = testEnv.authenticatedContext("duenoA").firestore();
    const cajeroRef = doc(db, "usuarios_globales", "cajeroA");

    await assertSucceeds(
      getDocs(
        query(
          collection(db, "usuarios_globales"),
          where("negocioId", "==", "negocioA"),
        ),
      ),
    );
    await assertFails(
      getDocs(
        query(
          collection(db, "usuarios_globales"),
          where("negocioId", "==", "negocioB"),
        ),
      ),
    );
    await assertSucceeds(updateDoc(cajeroRef, { activo: false }));
    await assertFails(updateDoc(cajeroRef, { nombre: "Otro nombre" }));
    await assertFails(
      updateDoc(cajeroRef, { activo: true, negocioId: "negocioB" }),
    );
    await assertFails(
      updateDoc(doc(db, "usuarios_globales", "cajeroB"), { activo: false }),
    );
  });

  it("valida movimientos positivos y trazables", async () => {
    const cashierDb = testEnv.authenticatedContext("cajeroA").firestore();
    await assertSucceeds(
      setDoc(
        doc(cashierDb, "negocios/negocioA/movimientos/movimientoPositivo"),
        { ...movementData, id: "movimientoPositivo", monto: 1 },
      ),
    );
    await assertFails(
      setDoc(
        doc(cashierDb, "negocios/negocioA/movimientos/movimientoCero"),
        { ...movementData, id: "movimientoCero", monto: 0 },
      ),
    );
    await assertFails(
      setDoc(
        doc(cashierDb, "negocios/negocioA/movimientos/movimientoNegativo"),
        { ...movementData, id: "movimientoNegativo", monto: -1 },
      ),
    );
    await assertFails(
      setDoc(
        doc(cashierDb, "negocios/negocioA/movimientos/movimientoUidAjeno"),
        { ...movementData, id: "movimientoUidAjeno", creadoPorUid: "cajeroB" },
      ),
    );

    const ownerDb = testEnv.authenticatedContext("duenoA").firestore();
    await assertSucceeds(
      setDoc(
        doc(ownerDb, "negocios/negocioA/movimientos/movimientoDueno"),
        {
          ...movementData,
          id: "movimientoDueno",
          creadoPorUid: "duenoA",
          creadoPorNombre: "Dueño A",
          monto: 750,
        },
      ),
    );
  });

  it("mantiene movimientos inmutables para cajeros y dueños", async () => {
    const ownerDb = testEnv.authenticatedContext("duenoA").firestore();
    await assertSucceeds(
      getDoc(doc(ownerDb, "negocios/negocioA/movimientos/movimiento1")),
    );
    await assertFails(
      updateDoc(doc(ownerDb, "negocios/negocioA/movimientos/movimiento1"), {
        monto: 2000,
      }),
    );
    await assertFails(
      deleteDoc(doc(ownerDb, "negocios/negocioA/movimientos/movimiento1")),
    );

    const superadminDb = testEnv.authenticatedContext("superadmin").firestore();
    await assertSucceeds(
      getDoc(doc(superadminDb, "negocios/negocioA/movimientos/movimiento1")),
    );
    await assertSucceeds(
      updateDoc(doc(superadminDb, "negocios/negocioA/movimientos/movimiento1"), {
        monto: 2000,
      }),
    );
  });

  it("valida lecturas y modificaciones de resúmenes diarios", async () => {
    const cashierDb = testEnv.authenticatedContext("cajeroA").firestore();
    await assertSucceeds(
      getDoc(doc(cashierDb, "negocios/negocioA/resumenes_diarios/2026-11-21")),
    );
    await assertSucceeds(
      setDoc(
        doc(cashierDb, "negocios/negocioA/resumenes_diarios/2026-11-22"),
        { ...summaryData, fechaDia: "2026-11-22" },
      ),
    );
    await assertSucceeds(
      updateDoc(doc(cashierDb, "negocios/negocioA/resumenes_diarios/2026-11-21"), {
        cantidadTransacciones: 4,
      }),
    );
    await assertFails(
      deleteDoc(doc(cashierDb, "negocios/negocioA/resumenes_diarios/2026-11-21")),
    );

    const ownerDb = testEnv.authenticatedContext("duenoA").firestore();
    await assertFails(
      deleteDoc(doc(ownerDb, "negocios/negocioA/resumenes_diarios/2026-11-21")),
    );

    const superadminDb = testEnv.authenticatedContext("superadmin").firestore();
    await assertSucceeds(
      updateDoc(doc(superadminDb, "negocios/negocioA/resumenes_diarios/2026-11-21"), {
        totalVentasContado: 1250,
      }),
    );
    await assertSucceeds(
      deleteDoc(doc(superadminDb, "negocios/negocioA/resumenes_diarios/2026-11-21")),
    );
  });
});
