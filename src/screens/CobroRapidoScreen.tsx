import { useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CobroRapidoForm from '../components/CobroRapidoForm';
import { useAuth } from '../context/AuthContext';
import {
  registrarAbono,
  registrarVentaContado,
  registrarVentaCredito,
} from '../services/movimientosService';
import type { Cliente, Movimiento } from '../types/models';
import { mensajeDeErrorMovimiento } from '../utils/movimientoErrors';
import {
  mostrarAlertaValidacion,
  mostrarConfirmacion,
  mostrarError,
} from '../utils/feedback';
import { useClientesCobroRapido } from './useClientesCobroRapido';
import { validarAbono, validarLimiteCredito } from '../utils/validators';
import { colors } from '../theme/colors';

type TipoOperacion = Movimiento['tipo'];
type MetodoPago = 'efectivo' | 'sinpe';

export default function CobroRapidoScreen() {
  const { usuario, negocio } = useAuth();
  const navigation = useNavigation<
    NativeStackNavigationProp<{ ClientesFiados: undefined }>
  >();
  const submittingRef = useRef(false);
  const negocioId = usuario?.negocioId ?? null;
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [tipo, setTipo] = useState<TipoOperacion>('venta_contado');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo');
  const [monto, setMonto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const necesitaCliente = tipo !== 'venta_contado';
  const {
    actualizarClienteEnCache,
    cargandoClientes,
    clientes,
    errorClientes,
    reintentar,
  } = useClientesCobroRapido(negocioId, necesitaCliente);

  function reportarValidacion(mensaje: string) {
    setError(mensaje);
    mostrarAlertaValidacion(mensaje);
  }

  function cambiarTipo(nuevoTipo: TipoOperacion) {
    setTipo(nuevoTipo);
    setCliente(null);
    setError(null);
    setExito(null);
  }

  async function registrarOperacion() {
    if (submittingRef.current) return;
    if (!negocioId) {
      reportarValidacion('No se pudo identificar el comercio. Vuelva a iniciar sesión.');
      return;
    }
    if (!/^\d+$/.test(monto.trim())) {
      reportarValidacion('Ingrese un monto entero en colones.');
      return;
    }
    const cantidad = Number(monto);
    if (!Number.isSafeInteger(cantidad)) {
      reportarValidacion('El monto está fuera del rango permitido en colones.');
      return;
    }
    if (cantidad <= 0) {
      reportarValidacion('El monto debe ser mayor que cero.');
      return;
    }
    if (tipo !== 'venta_contado' && !cliente) {
      reportarValidacion('Seleccione un cliente para continuar.');
      return;
    }
    if (
      tipo === 'venta_credito' &&
      cliente &&
      !validarLimiteCredito(cantidad, cliente.saldoActual, cliente.limiteCredito)
    ) {
      reportarValidacion('La venta supera el crédito disponible del cliente.');
      return;
    }
    if (tipo === 'abono' && cliente && !validarAbono(cantidad, cliente.saldoActual)) {
      reportarValidacion('El abono no puede ser mayor que el saldo pendiente.');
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
        mostrarConfirmacion('Venta registrada', 'Venta de contado registrada correctamente.');
      } else if (tipo === 'venta_credito' && cliente) {
        await registrarVentaCredito(negocioId, cliente.id, cantidad);
        setExito('Venta a crédito registrada correctamente.');
        mostrarConfirmacion('Fiado registrado', 'Venta a crédito registrada correctamente.');
      } else if (tipo === 'abono' && cliente) {
        await registrarAbono(negocioId, cliente.id, cantidad, metodoPago);
        setExito('Abono registrado correctamente.');
        mostrarConfirmacion('Abono recibido', 'Abono registrado correctamente.');
      }

      if (cliente && tipo !== 'venta_contado') {
        const variacion = tipo === 'abono' ? -cantidad : cantidad;
        const actualizado = { ...cliente, saldoActual: cliente.saldoActual + variacion };
        setCliente(actualizado);
        actualizarClienteEnCache(actualizado);
      }
      setMonto('');
    } catch (errorOperacion: unknown) {
      const message = mensajeDeErrorMovimiento(errorOperacion);
      setError(message);
      mostrarError(message);
    } finally {
      submittingRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
            reintentar();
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
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
});
