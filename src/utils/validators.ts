function esEnteroSeguroNoNegativo(valor: number): boolean {
  return Number.isSafeInteger(valor) && valor >= 0;
}

function esMontoPositivo(valor: number): boolean {
  return Number.isSafeInteger(valor) && valor > 0;
}

export function validarAbono(monto: number, saldoActual: number): boolean {
  return (
    esMontoPositivo(monto) &&
    esEnteroSeguroNoNegativo(saldoActual) &&
    monto <= saldoActual
  );
}

export function validarLimiteCredito(
  monto: number,
  saldoActual: number,
  limiteCredito: number,
): boolean {
  if (
    !esMontoPositivo(monto) ||
    !esEnteroSeguroNoNegativo(saldoActual) ||
    !esEnteroSeguroNoNegativo(limiteCredito)
  ) {
    return false;
  }

  const nuevoSaldo = saldoActual + monto;
  return (
    Number.isSafeInteger(nuevoSaldo) &&
    (limiteCredito === 0 || nuevoSaldo <= limiteCredito)
  );
}
