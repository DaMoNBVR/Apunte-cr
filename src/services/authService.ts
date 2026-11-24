import {
  createUserWithEmailAndPassword,
  connectAuthEmulator,
  initializeAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { deleteApp, initializeApp } from 'firebase/app';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { auth, db, firebaseApp } from '../config/firebase';
import type { UsuarioGlobal } from '../types/models';

function validarNegocioId(negocioId: string): void {
  if (!negocioId.trim()) {
    throw new Error('El negocioId es obligatorio.');
  }
}

export async function login(email: string, password: string): Promise<void> {
  const emailNormalizado = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
    throw new Error('Ingrese un correo electrónico válido.');
  }
  if (password.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }
  await signInWithEmailAndPassword(auth, emailNormalizado, password);
}

export function esRolAutorizado(
  rol: unknown,
): rol is UsuarioGlobal['rol'] {
  return rol === 'superadmin' || rol === 'dueno' || rol === 'cajero';
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export async function leerUsuarioGlobal(
  uid: string,
): Promise<UsuarioGlobal | null> {
  if (!uid.trim()) {
    throw new Error('El uid es obligatorio.');
  }

  const snapshot = await getDoc(doc(db, 'usuarios_globales', uid));
  console.info(`[authService] Lectura de usuarios_globales/${uid}`, {
    exists: snapshot.exists(),
    data: snapshot.exists() ? snapshot.data() : null,
  });
  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as UsuarioGlobal;
}

export async function crearCajero(
  negocioId: string,
  nombre: string,
  email: string,
  password: string,
): Promise<UsuarioGlobal> {
  validarNegocioId(negocioId);

  const nombreNormalizado = nombre.trim();
  const emailNormalizado = email.trim();
  if (!nombreNormalizado) {
    throw new Error('El nombre del cajero es obligatorio.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
    throw new Error('Ingrese un correo electrónico válido.');
  }
  if (password.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }

  const duenioUid = auth.currentUser?.uid;
  if (!duenioUid) {
    throw new Error('Debe iniciar sesión como dueño.');
  }

  const duenio = await leerUsuarioGlobal(duenioUid);
  if (
    !duenio ||
    !duenio.activo ||
    duenio.rol !== 'dueno' ||
    duenio.negocioId !== negocioId
  ) {
    throw new Error('No tiene permisos para crear cajeros en este negocio.');
  }

  const secondaryName = `SecondaryCajero-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseApp.options, secondaryName);
  const secondaryAuth = initializeAuth(secondaryApp);

  if (__DEV__ && process.env.EXPO_PUBLIC_USE_EMULATOR === 'true') {
    const emulatorHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
    connectAuthEmulator(secondaryAuth, `http://${emulatorHost}:9099`, {
      disableWarnings: true,
    });
  }

  try {
    const credencial = await createUserWithEmailAndPassword(
      secondaryAuth,
      emailNormalizado,
      password,
    );
    const cajero: UsuarioGlobal = {
      uid: credencial.user.uid,
      email: emailNormalizado,
      nombre: nombreNormalizado,
      negocioId,
      rol: 'cajero',
      activo: true,
      creadoEn: Date.now(),
    };

    await setDoc(doc(db, 'usuarios_globales', cajero.uid), cajero);
    await signOut(secondaryAuth);
    return cajero;
  } finally {
    await deleteApp(secondaryApp);
  }
}
