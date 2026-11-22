import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Cliente, UsuarioGlobal } from '../types/models';

function validarNegocioId(negocioId: string): void {
  if (!negocioId.trim()) {
    throw new Error('El negocioId es obligatorio.');
  }
}

async function validarOperadorActivo(
  negocioId: string,
  requiereGestionClientes = false,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debe iniciar sesión.');
  }

  const usuarioSnapshot = await getDoc(doc(db, 'usuarios_globales', uid));
  if (!usuarioSnapshot.exists()) {
    throw new Error('El perfil del usuario no existe.');
  }

  const usuario = usuarioSnapshot.data() as UsuarioGlobal;
  if (
    !usuario.activo ||
    (usuario.rol !== 'dueno' && usuario.rol !== 'cajero') ||
    usuario.negocioId !== negocioId
  ) {
    throw new Error('No tiene permisos para operar este negocio.');
  }

  const negocioSnapshot = await getDoc(doc(db, 'negocios', negocioId));
  const negocio = negocioSnapshot.data();
  if (!negocioSnapshot.exists() || negocio?.activo !== true) {
    throw new Error('El negocio no está activo.');
  }
  if (
    requiereGestionClientes &&
    usuario.rol === 'cajero' &&
    negocio.cajerosPuedenGestionarClientes !== true
  ) {
    throw new Error('El dueño no ha permitido gestionar clientes a los cajeros.');
  }
}

export async function crearCliente(
  negocioId: string,
  nombre: string,
  telefono: string,
  limiteCredito: number = 0,
): Promise<Cliente> {
  validarNegocioId(negocioId);
  await validarOperadorActivo(negocioId, true);

  const nombreNormalizado = nombre.trim();
  const telefonoNormalizado = telefono.trim();
  if (!nombreNormalizado) {
    throw new Error('El nombre del cliente es obligatorio.');
  }
  if (!telefonoNormalizado) {
    throw new Error('El teléfono del cliente es obligatorio.');
  }
  if (!Number.isSafeInteger(limiteCredito) || limiteCredito < 0) {
    throw new Error('El límite de crédito debe ser un entero no negativo.');
  }

  const referencia = doc(collection(db, 'negocios', negocioId, 'clientes'));
  const ahora = Date.now();
  const cliente: Cliente = {
    id: referencia.id,
    nombre: nombreNormalizado,
    telefono: telefonoNormalizado,
    limiteCredito,
    saldoActual: 0,
    ultimaActividad: ahora,
    activo: true,
  };

  await setDoc(referencia, cliente);
  return cliente;
}

export async function listarClientesActivos(
  negocioId: string,
): Promise<Cliente[]> {
  validarNegocioId(negocioId);
  await validarOperadorActivo(negocioId);

  const clientesRef = collection(db, 'negocios', negocioId, 'clientes');
  const consulta = query(clientesRef, where('activo', '==', true));
  const snapshot = await getDocs(consulta);

  return snapshot.docs.map((documento) => documento.data() as Cliente);
}

export async function actualizarLimiteCredito(
  negocioId: string,
  clienteId: string,
  nuevoLimite: number,
): Promise<void> {
  validarNegocioId(negocioId);
  await validarOperadorActivo(negocioId, true);

  if (!clienteId.trim()) {
    throw new Error('El clienteId es obligatorio.');
  }
  if (!Number.isSafeInteger(nuevoLimite) || nuevoLimite < 0) {
    throw new Error('El límite de crédito debe ser un entero no negativo.');
  }

  await updateDoc(
    doc(db, 'negocios', negocioId, 'clientes', clienteId),
    { limiteCredito: nuevoLimite },
  );
}

export async function obtenerCliente(
  negocioId: string,
  clienteId: string,
): Promise<Cliente> {
  validarNegocioId(negocioId);
  await validarOperadorActivo(negocioId);
  if (!clienteId.trim()) {
    throw new Error('El clienteId es obligatorio.');
  }

  const snapshot = await getDoc(
    doc(db, 'negocios', negocioId, 'clientes', clienteId),
  );
  if (!snapshot.exists()) {
    throw new Error('El cliente no existe.');
  }
  return snapshot.data() as Cliente;
}

export async function actualizarCliente(
  negocioId: string,
  clienteId: string,
  nombre: string,
  telefono: string,
  limiteCredito: number,
): Promise<void> {
  validarNegocioId(negocioId);
  await validarOperadorActivo(negocioId, true);
  if (!clienteId.trim()) {
    throw new Error('El clienteId es obligatorio.');
  }

  const nombreNormalizado = nombre.trim();
  const telefonoNormalizado = telefono.trim();
  if (!nombreNormalizado) {
    throw new Error('El nombre del cliente es obligatorio.');
  }
  if (!telefonoNormalizado) {
    throw new Error('El teléfono del cliente es obligatorio.');
  }
  if (!Number.isSafeInteger(limiteCredito) || limiteCredito < 0) {
    throw new Error('El límite de crédito debe ser un entero no negativo.');
  }

  await updateDoc(
    doc(db, 'negocios', negocioId, 'clientes', clienteId),
    {
      nombre: nombreNormalizado,
      telefono: telefonoNormalizado,
      limiteCredito,
    },
  );
}
