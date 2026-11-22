import type { Cliente, Movimiento, UsuarioGlobal } from '../types/models';

export function crearMovimiento(
  referenciaId: string,
  tipo: Movimiento['tipo'],
  monto: number,
  metodoPago: Movimiento['metodoPago'],
  cliente: Cliente | null,
  detalle: string,
  usuario: UsuarioGlobal,
  fecha: number,
  fechaDia: string,
): Movimiento {
  return {
    id: referenciaId,
    tipo,
    monto,
    metodoPago,
    clienteId: cliente?.id ?? null,
    clienteNombre: cliente?.nombre ?? null,
    detalle: detalle.trim(),
    creadoPorUid: usuario.uid,
    creadoPorNombre: usuario.nombre,
    fecha,
    fechaDia,
  };
}
