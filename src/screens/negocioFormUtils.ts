export function fechaPorDefecto(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function timestampFinDia(fecha: string): number {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!partes) {
    throw new Error('Ingrese la fecha de vencimiento con formato AAAA-MM-DD.');
  }
  const [, anio, mes, dia] = partes;
  const fechaUTC = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia)));
  if (
    fechaUTC.getUTCFullYear() !== Number(anio) ||
    fechaUTC.getUTCMonth() !== Number(mes) - 1 ||
    fechaUTC.getUTCDate() !== Number(dia)
  ) {
    throw new Error('La fecha de vencimiento no es válida.');
  }

  return Date.parse(`${fecha}T23:59:59-06:00`);
}
