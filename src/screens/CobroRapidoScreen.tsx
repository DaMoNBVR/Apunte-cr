import { useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CobroRapidoForm from '../components/CobroRapidoForm';
import { useAuth } from '../context/AuthContext';
import { listarClientesActivos } from '../services/clientesService';
import {
  registrarAbono,
  registrarVentaContado,
  registrarVentaCredito,
} from '../services/movimientosService';
import type { Cliente, Movimiento } from '../types/models';
import { mensajeDeErrorMovimiento } from '../utils/movimientoErrors';
import { validarAbono, validarLimiteCredito } from '../utils/validators';

type TipoOperacion = Movimiento['tipo'];
type MetodoPago = 'efectivo' | 'sinpe';

interface EstadoClientes {
  negocioId: string;
  clientes: Cliente[];
  error: string | null;
}

export default function CobroRapidoScreen() {
  const { usuario, negocio } = useAuth();
  const navigation = useNavigation<
    NativeStackNavigationProp<{ ClientesFiados: undefined }>
  >();
  const submittingRef = useRef(false);
  const negocioId = usuario?.negocioId ?? null;
  const [estadoClientes, setEstadoClientes] = useState<EstadoClientes | null>(null);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [tipo, setTipo] = useState<TipoOperacion>('venta_contado');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo');
  const [monto, setMonto] = useState('');
  const [reintento, setReintento] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const necesitaCliente = tipo !== 'venta_contado';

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
  const cargandoClientes =
    Boolean(negocioId) && necesitaCliente && estadoActual === null;
  const clientes = estadoActual?.clientes ?? [];
  const errorClientes = negocioId
    ? estadoActual?.error ?? null
    : 'No se pudo identificar el comercio de esta cuenta.';

  function cambiarTipo(nuevoTipo: TipoOperacion) {
    setTipo(nuevoTipo);
    setCliente(null);
    setError(null);
    setExito(null);
  }

  async function registrarOperacion() {
    if (submittingRef.current) return;
    if (!negocioId) {
      setError('No se pudo identificar el comercio. Vuelva a iniciar sesión.');
      return;
    }
    if (!/^\d+$/.test(monto.trim())) {
      setError('Ingrese un monto entero en colones.');
      return;
    }
    const cantidad = Number(monto);
    if (!Number.isSafeInteger(cantidad)) {
      setError('El monto está fuera del rango permitido en colones.');
      return;
    }
    if (cantidad <= 0) {
      setError('El monto debe ser mayor que cero.');
      return;
    }
    if (tipo !== 'venta_contado' && !cliente) {
      setError('Seleccione un cliente para continuar.');
      return;
    }
    if (
      tipo === 'venta_credito' &&
      cliente &&
      !validarLimiteCredito(cantidad, cliente.saldoActual, cliente.limiteCredito)
    ) {
      setError('La venta supera el crédito disponible del cliente.');
      return;
    }
    if (tipo === 'abono' && cliente && !validarAbono(cantidad, cliente.saldoActual)) {
      setError('El abono no puede ser mayor que el saldo pendiente.');
      return;
    }

    setError(null);
    setExito(null);
    submittingRef.current = true;
    setEnviando(true);
    try {
      if (tipo === 'venta_contado') {
        await registrarVentaContado(negocioId, cantidad, metodoPago);
        setExito('Venta de contado registrada correctamente.');
      } else if (tipo === 'venta_credito' && cliente) {
        await registrarVentaCredito(negocioId, cliente.id, cantidad);
        setExito('Venta a crédito registrada correctamente.');
      } else if (tipo === 'abono' && cliente) {
        await registrarAbono(negocioId, cliente.id, cantidad, metodoPago);
        setExito('Abono registrado correctamente.');
      }

      if (cliente && tipo !== 'venta_contado') {
        const variacion = tipo === 'abono' ? -cantidad : cantidad;
        const actualizado = { ...cliente, saldoActual: cliente.saldoActual + variacion };
        setCliente(actualizado);
        setEstadoClientes((actual) =>
          actual
            ? {
                ...actual,
                clientes: actual.clientes.map((item) =>
                  item.id === cliente.id ? actualizado : item,
                ),
              }
            : actual,
        );
      }
      setMonto('');
    } catch (errorOperacion: unknown) {
      setError(mensajeDeErrorMovimiento(errorOperacion));
    } finally {
      submittingRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <CobroRapidoForm
          cargandoClientes={cargandoClientes}
          cliente={cliente}
          clientes={clientes}
          error={error}
          errorClientes={errorClientes}
          enviando={enviando}
          exito={exito}
          metodoPago={metodoPago}
          monto={monto}
          onClienteChange={(nuevoCliente) => {
            setCliente(nuevoCliente);
            setError(null);
            setExito(null);
          }}
          onMetodoPagoChange={(nuevoMetodo) => {
            setMetodoPago(nuevoMetodo);
            setError(null);
            setExito(null);
          }}
          onMontoChange={(nuevoMonto) => {
            setMonto(nuevoMonto);
            setError(null);
            setExito(null);
          }}
          onRetry={() => {
            setEstadoClientes(null);
            setReintento((actual) => actual + 1);
          }}
          onSubmit={registrarOperacion}
          onManageClients={
            usuario?.rol === 'cajero' &&
            negocio?.cajerosPuedenGestionarClientes === true
              ? () => navigation.navigate('ClientesFiados')
              : undefined
          }
          onTipoChange={cambiarTipo}
          tipo={tipo}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F6F8',
  },
  flex: {
    flex: 1,
  },
});
