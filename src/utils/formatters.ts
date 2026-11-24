const formatterColones = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatearColones(monto: number): string {
  if (!Number.isSafeInteger(monto)) {
    throw new RangeError('El monto debe ser un entero seguro en colones.');
  }

  return formatterColones.format(monto);
}

export function obtenerFechaDia(fecha: number | Date = Date.now()): string {
  const date = typeof fecha === 'number' ? new Date(fecha) : fecha;
  const parts: Record<string, string> = {};

  for (const part of new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Costa_Rica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)) {
    parts[part.type] = part.value;
  }

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function formatearFechaHoraMovimiento(fecha: number | Date): string {
  const date = typeof fecha === 'number' ? new Date(fecha) : fecha;
  return new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
