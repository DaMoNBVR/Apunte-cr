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
  telefono: "",
  limiteCredito: 0,
  saldoActual: 0,
  ultimaActividad: 0,
  activo: true,
};

async function seedData(): Promise<void> {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, "negocios", "negocioA"), { activo: true }),
      setDoc(doc(db, "negocios", "negocioB"), { activo: true }),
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
      setDoc(doc(db, "negocios/negocioA/clientes/cliente1"), customerData),
      setDoc(doc(db, "negocios/negocioB/clientes/cliente1"), customerData),
      setDoc(doc(db, "negocios/negocioA/movimientos/movimiento1"), {
        id: "movimiento1",
        monto: 1000,
        creadoPorUid: "cajeroA",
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
});
