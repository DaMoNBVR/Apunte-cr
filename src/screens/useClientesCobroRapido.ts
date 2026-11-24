import { useEffect, useState } from 'react';
import { listarClientesActivos } from '../services/clientesService';
import type { Cliente } from '../types/models';

interface EstadoClientes {
  negocioId: string;
  clientes: Cliente[];
  error: string | null;
}

export function useClientesCobroRapido(
  negocioId: string | null,
  necesitaCliente: boolean,
) {
  const [estadoClientes, setEstadoClientes] = useState<EstadoClientes | null>(
    null,
  );
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    let vigente = true;
    if (
      negocioId &&
      necesitaCliente &&
      estadoClientes?.negocioId !== negocioId
    ) {
      void (async () => {
        try {
          const resultado = await listarClientesActivos(negocioId);
          if (vigente) {
            setEstadoClientes({ negocioId, clientes: resultado, error: null });
          }
        } catch {
          if (vigente) {
            setEstadoClientes({
              negocioId,
              clientes: [],
              error: 'No se pudieron cargar los clientes. Revise su conexión.',
            });
          }
        }
      })();
    }

    return () => {
      vigente = false;
    };
  }, [negocioId, necesitaCliente, estadoClientes, reintento]);

  const estadoActual =
    estadoClientes?.negocioId === negocioId ? estadoClientes : null;

  return {
    cargandoClientes:
      Boolean(negocioId) && necesitaCliente && estadoActual === null,
    clientes: estadoActual?.clientes ?? [],
    errorClientes: negocioId
      ? estadoActual?.error ?? null
      : 'No se pudo identificar el comercio de esta cuenta.',
    actualizarClienteEnCache: (clienteActualizado: Cliente) => {
      setEstadoClientes((actual) =>
        actual
          ? {
              ...actual,
              clientes: actual.clientes.map((item) =>
                item.id === clienteActualizado.id ? clienteActualizado : item,
              ),
            }
          : actual,
      );
    },
    reintentar: () => {
      setEstadoClientes(null);
      setReintento((actual) => actual + 1);
    },
  };
}
