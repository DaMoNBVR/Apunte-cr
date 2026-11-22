import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { leerUsuarioGlobal } from './authService';
import type { UsuarioGlobal } from '../types/models';

function validarNegocioId(negocioId: string): void {
  if (!negocioId.trim()) {
    throw new Error('El negocioId es obligatorio.');
  }
}

async function validarDueno(negocioId: string): Promise<string> {
  validarNegocioId(negocioId);
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debe iniciar sesión como dueño.');
  }

  const dueno = await leerUsuarioGlobal(uid);
  if (!dueno || !dueno.activo || dueno.rol !== 'dueno' || dueno.negocioId !== negocioId) {
    throw new Error('No tiene permisos para gestionar empleados en este negocio.');
  }
  return uid;
}

export async function listarEmpleados(negocioId: string): Promise<UsuarioGlobal[]> {
  await validarDueno(negocioId);
  const empleadosQuery = query(
    collection(db, 'usuarios_globales'),
    where('negocioId', '==', negocioId),
  );
  const snapshot = await getDocs(empleadosQuery);

  return snapshot.docs
    .map((empleado) => empleado.data() as UsuarioGlobal)
    .filter((empleado) => empleado.rol === 'cajero')
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export async function alternarActivoEmpleado(
  negocioId: string,
  empleadoUid: string,
  activo: boolean,
): Promise<void> {
  await validarDueno(negocioId);
  if (!empleadoUid.trim() || typeof activo !== 'boolean') {
    throw new Error('El empleado y su estado son obligatorios.');
  }

  const empleadoRef = doc(db, 'usuarios_globales', empleadoUid);
  const snapshot = await getDoc(empleadoRef);
  if (!snapshot.exists()) {
    throw new Error('El empleado no existe.');
  }

  const empleado = snapshot.data() as UsuarioGlobal;
  if (empleado.rol !== 'cajero' || empleado.negocioId !== negocioId) {
    throw new Error('El empleado no pertenece a este negocio.');
  }
  await updateDoc(empleadoRef, { activo });
}

export async function actualizarPermisoGestionClientes(
  negocioId: string,
  permitido: boolean,
): Promise<void> {
  await validarDueno(negocioId);
  if (typeof permitido !== 'boolean') {
    throw new Error('El permiso de gestión de clientes debe ser booleano.');
  }

  await updateDoc(doc(db, 'negocios', negocioId), {
    cajerosPuedenGestionarClientes: permitido,
  });
}
