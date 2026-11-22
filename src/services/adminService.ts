import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  connectAuthEmulator,
  getAuth,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Platform } from 'react-native';
import { auth, db, firebaseApp } from '../config/firebase';
import type { Negocio, UsuarioGlobal } from '../types/models';

type TipoNegocio = Negocio['tipoNegocio'];
type PlanNegocio = Negocio['plan'];

export interface DatosNuevoNegocio {
  nombreComercial: string;
  tipoNegocio: TipoNegocio;
  plan: PlanNegocio;
  fechaVencimiento: number;
  nombreDueno: string;
  emailDueno: string;
  passwordDueno: string;
}

async function validarSuperAdmin(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debe iniciar sesión.');
  }

  const usuarioSnapshot = await getDoc(doc(db, 'usuarios_globales', uid));
  if (!usuarioSnapshot.exists()) {
    throw new Error('El perfil del usuario no existe.');
  }

  const usuario = usuarioSnapshot.data() as UsuarioGlobal;
  if (!usuario.activo || usuario.rol !== 'superadmin') {
    throw new Error('Solo un superadministrador puede gestionar negocios.');
  }
}

export async function listarNegocios(): Promise<Negocio[]> {
  await validarSuperAdmin();
  const snapshot = await getDocs(collection(db, 'negocios'));
  return snapshot.docs
    .map((negocio) => negocio.data() as Negocio)
    .sort((a, b) => a.nombreComercial.localeCompare(b.nombreComercial));
}

function validarDatosNegocio(datos: DatosNuevoNegocio): void {
  if (!datos.nombreComercial.trim()) {
    throw new Error('El nombre comercial es obligatorio.');
  }
  if (!datos.nombreDueno.trim()) {
    throw new Error('El nombre del dueño es obligatorio.');
  }
  if (!datos.emailDueno.trim()) {
    throw new Error('El email del dueño es obligatorio.');
  }
  if (datos.passwordDueno.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }
  if (!Number.isSafeInteger(datos.fechaVencimiento) || datos.fechaVencimiento <= 0) {
    throw new Error('La fecha de vencimiento debe ser un timestamp válido.');
  }
}

async function crearDuenoInicial(
  nombre: string,
  email: string,
  password: string,
  negocioId: string,
): Promise<UsuarioGlobal> {
  const secondaryName = `SecondaryDueno-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseApp.options, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  if (__DEV__ && process.env.EXPO_PUBLIC_USE_EMULATOR === 'true') {
    const emulatorHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
    connectAuthEmulator(secondaryAuth, `http://${emulatorHost}:9099`, {
      disableWarnings: true,
    });
  }

  try {
    const credencial = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password,
    );
    return {
      uid: credencial.user.uid,
      email: email.trim(),
      nombre: nombre.trim(),
      negocioId,
      rol: 'dueno',
      activo: true,
      creadoEn: Date.now(),
    };
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
    await deleteApp(secondaryApp);
  }
}

export async function crearNegocioConDueno(
  datos: DatosNuevoNegocio,
): Promise<{ negocio: Negocio; dueno: UsuarioGlobal }> {
  await validarSuperAdmin();
  validarDatosNegocio(datos);

  const negocioRef = doc(collection(db, 'negocios'));
  const dueno = await crearDuenoInicial(
    datos.nombreDueno,
    datos.emailDueno,
    datos.passwordDueno,
    negocioRef.id,
  );
  const negocio: Negocio = {
    id: negocioRef.id,
    nombreComercial: datos.nombreComercial.trim(),
    tipoNegocio: datos.tipoNegocio,
    activo: true,
    cajerosPuedenGestionarClientes: false,
    plan: datos.plan,
    fechaVencimiento: datos.fechaVencimiento,
    creadoEn: Date.now(),
  };

  const batch = writeBatch(db);
  batch.set(negocioRef, negocio);
  batch.set(doc(db, 'usuarios_globales', dueno.uid), dueno);
  await batch.commit();

  return { negocio, dueno };
}

export async function crearNegocio(
  nombreComercial: string,
  tipoNegocio: TipoNegocio,
  plan: PlanNegocio,
  fechaVencimiento: number,
  nombreDueno: string,
  emailDueno: string,
  passwordDueno: string,
): Promise<{ negocio: Negocio; dueno: UsuarioGlobal }> {
  return crearNegocioConDueno({
    nombreComercial,
    tipoNegocio,
    plan,
    fechaVencimiento,
    nombreDueno,
    emailDueno,
    passwordDueno,
  });
}

export async function alternarActivoNegocio(
  negocioId: string,
  activo?: boolean,
): Promise<Negocio> {
  if (!negocioId.trim()) {
    throw new Error('El negocioId es obligatorio.');
  }
  await validarSuperAdmin();

  const negocioRef = doc(db, 'negocios', negocioId);
  const snapshot = await getDoc(negocioRef);
  if (!snapshot.exists()) {
    throw new Error('El negocio no existe.');
  }

  const negocio = snapshot.data() as Negocio;
  const nuevoActivo = activo === undefined ? !negocio.activo : activo;
  await updateDoc(negocioRef, { activo: nuevoActivo });
  return { ...negocio, activo: nuevoActivo };
}
