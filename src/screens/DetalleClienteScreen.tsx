import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { obtenerCliente } from '../services/clientesService';
import {
  listarMovimientosCliente,
  registrarAbono,
} from '../services/movimientosService';
import type { Cliente, Movimiento } from '../types/models';
import {
  formatearColones,
  formatearFechaHoraMovimiento,
} from '../utils/formatters';

const testIDs = {
  paymentAmount: 'client-payment-amount',
  paymentSave: 'client-payment-save',
};

type Props = NativeStackScreenProps<
  { DetalleCliente: { clienteId: string } },
  'DetalleCliente'
>;

export default function DetalleClienteScreen({ route }: Props) {
  const { usuario } = useAuth();
  const submittingRef = useRef(false);
  const negocioId = usuario?.negocioId ?? null;
  const { clienteId } = route.params;
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [monto, setMonto] = useState('');
  const [metodo, setMetodo] = useState<'efectivo' | 'sinpe'>('efectivo');
  const [guardandoAbono, setGuardandoAbono] = useState(false);

  async function cargar() {
    if (!negocioId) return;
    setCargando(true);
    setError(null);
    try {
      const [clienteActual, historial] = await Promise.all([
        obtenerCliente(negocioId, clienteId),
        listarMovimientosCliente(negocioId, clienteId),
      ]);
      setCliente(clienteActual);
      setMovimientos(historial);
    } catch {
      setError('No se pudieron cargar los datos del cliente.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let vigente = true;
    if (!negocioId) {
      return () => {
        vigente = false;
      };
    }

    void (async () => {
      setCargando(true);
      setError(null);
      try {
        const [clienteActual, historial] = await Promise.all([
          obtenerCliente(negocioId, clienteId),
          listarMovimientosCliente(negocioId, clienteId),
        ]);
        if (vigente) {
          setCliente(clienteActual);
          setMovimientos(historial);
        }
      } catch {
        if (vigente) setError('No se pudieron cargar los datos del cliente.');
      } finally {
        if (vigente) setCargando(false);
      }
    })();

    return () => {
      vigente = false;
    };
  }, [negocioId, clienteId]);

  async function registrarAbonoRapido() {
    if (submittingRef.current) return;
    if (!negocioId || !cliente) return;
    if (!/^\d+$/.test(monto.trim())) {
      setError('Ingrese un monto entero.');
      return;
    }
    const cantidad = Number(monto);
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
      setError('El monto no es válido.');
      return;
    }
    if (cantidad > cliente.saldoActual) {
      setError('El abono no puede exceder el saldo pendiente.');
      return;
    }
    submittingRef.current = true;
    setGuardandoAbono(true);
    try {
      await registrarAbono(
        negocioId,
        cliente.id,
        cantidad,
        metodo,
        'Abono desde detalle del cliente',
      );
      setMonto('');
      setModal(false);
      await cargar();
    } catch (abonoError: unknown) {
      setError(
        abonoError instanceof Error
          ? abonoError.message
          : 'No se pudo registrar el abono.',
      );
    } finally {
      submittingRef.current = false;
      setGuardandoAbono(false);
    }
  }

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
          ListEmptyComponent={
            <Text style={styles.empty}>No hay movimientos registrados.</Text>
          }
          ListHeaderComponent={
            <>
              <View style={styles.summary}>
                <Text style={styles.name}>{cliente.nombre}</Text>
                <Text style={styles.phone}>{cliente.telefono}</Text>
                <Text style={styles.balanceLabel}>Saldo pendiente</Text>
                <Text style={styles.balance}>
                  {formatearColones(cliente.saldoActual)}
                </Text>
                <View style={styles.buttons}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={cliente.saldoActual === 0}
                    onPress={recordatorioWhatsApp}
                    style={[
                      styles.button,
                      styles.whatsapp,
                      cliente.saldoActual === 0 && styles.disabled,
                    ]}
                  >
                    <Text style={styles.buttonText}>Recordar por WhatsApp</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={cliente.saldoActual === 0}
                    onPress={() => setModal(true)}
                    style={[
                      styles.button,
                      styles.abono,
                      cliente.saldoActual === 0 && styles.disabled,
                    ]}
                  >
                    <Text style={styles.buttonText}>Registrar abono</Text>
                  </Pressable>
                </View>
              </View>
              {error ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
              ) : null}
              <Text style={styles.historyTitle}>Historial de movimientos</Text>
            </>
          }
          renderItem={({ item }) => (
            <View style={styles.movement}>
              <View style={{ flex: 1 }}>
                <Text style={styles.movementType}>
                  {item.tipo === 'abono'
                    ? 'Abono'
                    : item.tipo === 'venta_credito'
                      ? 'Venta a crédito'
                      : 'Venta de contado'}
                </Text>
                <Text style={styles.movementDetail}>
                  {item.detalle || item.metodoPago}
                </Text>
                <Text style={styles.movementDate}>
                  {formatearFechaHoraMovimiento(item.fecha)}
                </Text>
                <Text style={styles.movementDate}>
                  Registrado por {item.creadoPorNombre || 'usuario'}
                </Text>
              </View>
              <Text
                style={[
                  styles.amount,
                  item.tipo === 'abono' ? styles.credit : styles.debit,
                ]}
              >
                {item.tipo === 'abono' ? '-' : '+'}
                {formatearColones(item.monto)}
              </Text>
            </View>
          )}
        />
      ) : (
        <Text style={styles.error}>
          {error ?? 'No se pudo cargar el cliente.'}
        </Text>
      )}
      <Modal
        animationType="slide"
        onRequestClose={() => setModal(false)}
        transparent
        visible={modal}
      >
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={
              Platform.OS === 'ios'
                ? 'padding'
                : Platform.OS === 'android'
                  ? 'height'
                  : undefined
            }
            style={styles.modal}
          >
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Registrar abono rápido</Text>
              <TextInput
                accessibilityLabel="Monto del abono"
                editable={!guardandoAbono}
                keyboardType="number-pad"
                onChangeText={(value) => {
                  setMonto(value);
                  setError(null);
                }}
                placeholder="Monto en colones"
                style={styles.input}
                testID={testIDs.paymentAmount}
                value={monto}
              />
              <View style={styles.methodRow}>
                {(['efectivo', 'sinpe'] as const).map((opcion) => (
                  <Pressable
                    accessibilityRole="button"
                    disabled={guardandoAbono}
                    key={opcion}
                    onPress={() => setMetodo(opcion)}
                    style={[
                      styles.method,
                      metodo === opcion && styles.methodActive,
                    ]}
                  >
                    <Text style={styles.methodText}>
                      {opcion === 'efectivo' ? 'Efectivo' : 'SINPE'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Pressable
                accessibilityRole="button"
                disabled={guardandoAbono}
                onPress={registrarAbonoRapido}
                style={styles.save}
                testID={testIDs.paymentSave}
              >
                {guardandoAbono ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Guardar abono</Text>
                )}
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F3F6F8' },
  loading: { marginTop: 32 },
  summary: { margin: 16, padding: 18, borderRadius: 14, backgroundColor: '#FFFFFF' },
  name: { color: '#172B4D', fontSize: 22, fontWeight: '700' },
  phone: { marginTop: 4, color: '#627D98' },
  balanceLabel: { marginTop: 18, color: '#52606D' },
  balance: { marginTop: 2, color: '#B42318', fontSize: 30, fontWeight: '800' },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  button: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 8 },
  whatsapp: { backgroundColor: '#16843B' },
  abono: { backgroundColor: '#087E75' },
  disabled: { opacity: 0.45 },
  buttonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  error: { marginHorizontal: 16, marginBottom: 8, color: '#B42318' },
  historyTitle: { marginHorizontal: 16, marginBottom: 8, color: '#243B53', fontSize: 18, fontWeight: '700' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  movement: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, padding: 14, borderRadius: 10, backgroundColor: '#FFFFFF' },
  movementType: { color: '#243B53', fontSize: 15, fontWeight: '700' },
  movementDetail: { marginTop: 3, color: '#627D98' },
  movementDate: { marginTop: 3, color: '#7B8794', fontSize: 12 },
  amount: { fontSize: 15, fontWeight: '800' },
  credit: { color: '#16843B' },
  debit: { color: '#B42318' },
  empty: { padding: 24, color: '#627D98', textAlign: 'center' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16,42,67,0.45)' },
  modal: {
    maxHeight: '90%',
    flexShrink: 1,
    padding: 20,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  modalTitle: { marginBottom: 16, color: '#172B4D', fontSize: 20, fontWeight: '700' },
  input: { minHeight: 46, marginBottom: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: '#BCCCDC', borderRadius: 8 },
  methodRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  method: { flex: 1, minHeight: 42, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#BCCCDC', borderRadius: 8 },
  methodActive: { borderColor: '#087E75', backgroundColor: '#E3F7F5' },
  methodText: { color: '#243B53', fontWeight: '700' },
  save: { minHeight: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 8, backgroundColor: '#087E75' },
  saveText: { color: '#FFFFFF', fontWeight: '700' },
});
