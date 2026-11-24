import type { Cliente } from '../types/models';

function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

export function filtrarClientesPorBusqueda(
  clientes: readonly Cliente[],
  busqueda: string,
): Cliente[] {
  const fragmentos = normalizarTexto(busqueda)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return clientes.filter((cliente) => {
    const texto = normalizarTexto(`${cliente.nombre} ${cliente.telefono}`);
    return fragmentos.every((fragmento) => texto.includes(fragmento));
  });
}
