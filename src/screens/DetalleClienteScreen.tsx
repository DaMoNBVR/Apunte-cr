import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { obtenerCliente } from '../services/clientesService';
import { listarMovimientosCliente } from '../services/movimientosService';
import type { Cliente, Movimiento } from '../types/models';
import { formatearColones } from '../utils/formatters';
import ClienteDetalleHeader from './ClienteDetalleHeader';
import DetalleClienteAbonoModal from './DetalleClienteAbonoModal';
import MovimientoClienteItem from './MovimientoClienteItem';
import styles from './DetalleClienteScreen.styles';

type Props = NativeStackScreenProps<
  { DetalleCliente: { clienteId: string } },
  'DetalleCliente'
>;

export default function DetalleClienteScreen({ route }: Props) {
  const { usuario } = useAuth();
  const negocioId = usuario?.negocioId ?? null;
  const { clienteId } = route.params;
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const solicitudRef = useRef(0);

  const cargarDatos = useCallback(async () => {
    if (!negocioId) {
      throw new Error('No se pudo identificar el negocio de esta cuenta.');
    }

    return Promise.all([
      obtenerCliente(negocioId, clienteId),
      listarMovimientosCliente(negocioId, clienteId),
    ]);
  }, [clienteId, negocioId]);

  const cargar = useCallback(async (refrescar = false) => {
    const solicitud = ++solicitudRef.current;
    if (refrescar) {
      setRefrescando(true);
      setError(null);
    }
    try {
      const [clienteActual, historial] = await cargarDatos();
      if (solicitud === solicitudRef.current) {
        setCliente(clienteActual);
        setMovimientos(historial);
      }
    } catch {
      if (solicitud === solicitudRef.current) {
        setError('No se pudieron cargar los datos del cliente.');
      }
    } finally {
      if (solicitud === solicitudRef.current) {
        setCargando(false);
        if (refrescar) setRefrescando(false);
      }
    }
  }, [cargarDatos]);

  useEffect(() => {
    let vigente = true;
    const solicitud = ++solicitudRef.current;
    void cargarDatos()
      .then(([clienteActual, historial]) => {
        if (vigente && solicitud === solicitudRef.current) {
          setCliente(clienteActual);
          setMovimientos(historial);
          setError(null);
        }
      })
      .catch(() => {
        if (vigente && solicitud === solicitudRef.current) {
          setError('No se pudieron cargar los datos del cliente.');
        }
      })
      .finally(() => {
        if (vigente && solicitud === solicitudRef.current) {
          setCargando(false);
        }
      });
    return () => {
      vigente = false;
      solicitudRef.current += 1;
    };
  }, [cargarDatos]);

  function recordatorioWhatsApp() {
    if (!cliente) return;
    const digitos = cliente.telefono.replace(/\D/g, '');
    const telefono = digitos.startsWith('506') ? digitos : `506${digitos}`;
    const texto =
      `Hola ${cliente.nombre}, le recordamos que su saldo pendiente es ` +
      `${formatearColones(cliente.saldoActual)}. Gracias por su preferencia.`;
    void Linking.openURL(
      `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`,
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {cargando ? (
        <ActivityIndicator style={styles.loading} />
      ) : cliente ? (
        <FlatList
          contentContainerStyle={styles.list}
          data={movimientos}
          keyExtractor={(movimiento) => movimiento.id}
          refreshControl={
            <RefreshControl
              onRefresh={() => void cargar(true)}
              refreshing={refrescando}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>No hay movimientos registrados.</Text>
          }
          ListHeaderComponent={
            <ClienteDetalleHeader
              cliente={cliente}
              error={error}
              onAbono={() => setModal(true)}
              onRecordatorio={recordatorioWhatsApp}
            />
          }
          renderItem={({ item }) => (
            <MovimientoClienteItem movimiento={item} />
          )}
        />
      ) : (
        <Text style={styles.error}>
          {error ?? 'No se pudo cargar el cliente.'}
        </Text>
      )}
      {cliente ? (
        <DetalleClienteAbonoModal
          cliente={cliente}
          negocioId={negocioId}
          onClose={() => setModal(false)}
          onSaved={cargar}
          visible={modal}
        />
      ) : null}
    </SafeAreaView>
  );
}
