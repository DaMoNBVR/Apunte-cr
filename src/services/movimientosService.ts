import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Cliente, Movimiento, UsuarioGlobal } from '../types/models';
import { obtenerFechaDia } from '../utils/formatters';
import { crearMovimiento } from '../utils/movimientos';
import { validarAbono, validarLimiteCredito } from '../utils/validators';

type MetodoPago = 'efectivo' | 'sinpe' | 'tarjeta';

function validarNegocioId(negocioId: string): void {
  if (!negocioId.trim()) {
    throw new Error('El negocioId es obligatorio.');
  }
}

function validarMonto(monto: number): void {
  if (!Number.isSafeInteger(monto) || monto <= 0) {
    throw new Error('El monto debe ser un entero positivo en colones.');
  }
}

async function validarOperadorActivo(
  negocioId: string,
): Promise<UsuarioGlobal> {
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
  if (!negocioSnapshot.exists() || negocioSnapshot.data()?.activo !== true) {
    throw new Error('El negocio no está activo.');
  }

  return usuario;
}

async function leerCliente(
  negocioId: string,
  clienteId: string,
): Promise<Cliente> {
  if (!clienteId.trim()) {
    throw new Error('El clienteId es obligatorio.');
  }

  const referencia = doc(db, 'negocios', negocioId, 'clientes', clienteId);
  const snapshot = await getDoc(referencia);
  if (!snapshot.exists()) {
    throw new Error('El cliente no existe.');
  }

  const cliente = snapshot.data() as Cliente;
  if (!cliente.activo) {
    throw new Error('El cliente se encuentra inactivo.');
  }
  return cliente;
}

export async function registrarVentaContado(
  negocioId: string,
  monto: number,
  metodoPago: MetodoPago,
  detalle: string = '',
): Promise<Movimiento> {
  validarNegocioId(negocioId);
  validarMonto(monto);
  const usuario = await validarOperadorActivo(negocioId);
  const fecha = Date.now();
  const fechaDia = obtenerFechaDia(fecha);
  const movimientoRef = doc(collection(db, 'negocios', negocioId, 'movimientos'));
  const resumenRef = doc(db, 'negocios', negocioId, 'resumenes_diarios', fechaDia);
  const movimiento = crearMovimiento(
    movimientoRef.id,
    'venta_contado',
    monto,
    metodoPago,
    null,
    detalle,
    usuario,
    fecha,
    fechaDia,
  );

  const batch = writeBatch(db);
  batch.set(movimientoRef, movimiento);
  batch.set(resumenRef, {
      fechaDia,
      totalVentasContado: increment(monto),
      totalVentasCredito: increment(0),
      totalAbonosRecibidos: increment(0),
      totalEfectivo: increment(metodoPago === 'efectivo' ? monto : 0),
      totalSinpe: increment(metodoPago === 'sinpe' ? monto : 0),
      totalTarjeta: increment(metodoPago === 'tarjeta' ? monto : 0),
      cantidadTransacciones: increment(1),
    }, { merge: true });
  await batch.commit();
  return movimiento;
}

export async function registrarVentaCredito(
  negocioId: string,
  clienteId: string,
  monto: number,
  detalle: string = '',
): Promise<Movimiento> {
  validarNegocioId(negocioId);
  validarMonto(monto);
  const usuario = await validarOperadorActivo(negocioId);
  const cliente = await leerCliente(negocioId, clienteId);
  if (!validarLimiteCredito(monto, cliente.saldoActual, cliente.limiteCredito)) {
    throw new Error('La venta excede el límite de crédito del cliente.');
  }

  const fecha = Date.now();
  const fechaDia = obtenerFechaDia(fecha);
  const movimientoRef = doc(collection(db, 'negocios', negocioId, 'movimientos'));
  const resumenRef = doc(db, 'negocios', negocioId, 'resumenes_diarios', fechaDia);
  const movimiento = crearMovimiento(
    movimientoRef.id,
    'venta_credito',
    monto,
    'credito',
    cliente,
    detalle,
    usuario,
    fecha,
    fechaDia,
  );

  const batch = writeBatch(db);
  batch.set(movimientoRef, movimiento);
  batch.update(doc(db, 'negocios', negocioId, 'clientes', cliente.id), {
    saldoActual: increment(monto),
    ultimaActividad: fecha,
  });
  batch.set(resumenRef, {
      fechaDia,
      totalVentasContado: increment(0),
      totalVentasCredito: increment(monto),
      totalAbonosRecibidos: increment(0),
      totalEfectivo: increment(0),
      totalSinpe: increment(0),
      totalTarjeta: increment(0),
      cantidadTransacciones: increment(1),
    }, { merge: true });
  await batch.commit();
  return movimiento;
}

export async function registrarAbono(
  negocioId: string,
  clienteId: string,
  monto: number,
  metodoPago: MetodoPago,
  detalle: string = '',
): Promise<Movimiento> {
  validarNegocioId(negocioId);
  validarMonto(monto);
  const usuario = await validarOperadorActivo(negocioId);
  const cliente = await leerCliente(negocioId, clienteId);
  if (!validarAbono(monto, cliente.saldoActual)) {
    throw new Error('El abono no puede exceder el saldo actual del cliente.');
  }

  const fecha = Date.now();
  const fechaDia = obtenerFechaDia(fecha);
  const movimientoRef = doc(collection(db, 'negocios', negocioId, 'movimientos'));
  const resumenRef = doc(db, 'negocios', negocioId, 'resumenes_diarios', fechaDia);
  const movimiento = crearMovimiento(
    movimientoRef.id,
    'abono',
    monto,
    metodoPago,
    cliente,
    detalle,
    usuario,
    fecha,
    fechaDia,
  );

  const batch = writeBatch(db);
  batch.set(movimientoRef, movimiento);
  batch.update(doc(db, 'negocios', negocioId, 'clientes', cliente.id), {
    saldoActual: increment(-monto),
    ultimaActividad: fecha,
  });
  batch.set(resumenRef, {
      fechaDia,
      totalVentasContado: increment(0),
      totalVentasCredito: increment(0),
      totalAbonosRecibidos: increment(monto),
      totalEfectivo: increment(metodoPago === 'efectivo' ? monto : 0),
      totalSinpe: increment(metodoPago === 'sinpe' ? monto : 0),
      totalTarjeta: increment(metodoPago === 'tarjeta' ? monto : 0),
      cantidadTransacciones: increment(1),
    }, { merge: true });
  await batch.commit();
  return movimiento;
}

export async function listarMovimientosCliente(
  negocioId: string,
  clienteId: string,
): Promise<Movimiento[]> {
  validarNegocioId(negocioId);
  await validarOperadorActivo(negocioId);
  if (!clienteId.trim()) {
    throw new Error('El clienteId es obligatorio.');
  }

  const movimientosRef = collection(
    db,
    'negocios',
    negocioId,
    'movimientos',
  );
  const snapshot = await getDocs(
    query(movimientosRef, where('clienteId', '==', clienteId)),
  );

  return snapshot.docs
    .map((documento) => documento.data() as Movimiento)
    .sort((a, b) => b.fecha - a.fecha);
}
