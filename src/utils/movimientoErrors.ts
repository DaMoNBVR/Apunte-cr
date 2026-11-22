export function mensajeDeErrorMovimiento(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'No se pudo registrar la operación. Inténtelo de nuevo.';
  }
  if (error.message === 'El negocio no está activo.') {
    return 'El comercio está suspendido y no puede registrar operaciones.';
  }
  if (error.message === 'La venta excede el límite de crédito del cliente.') {
    return 'La venta supera el crédito disponible del cliente.';
  }
  if (error.message === 'El abono no puede exceder el saldo actual del cliente.') {
    return 'El abono supera el saldo pendiente del cliente.';
  }
  return 'No se pudo registrar la operación. Revise su conexión e inténtelo de nuevo.';
}
