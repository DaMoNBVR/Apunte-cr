import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { registrarAbono } from '../services/movimientosService';
import type { Cliente } from '../types/models';
import { colors, gradients } from '../theme/colors';
import {
  mostrarAlertaValidacion,
  mostrarConfirmacion,
  mostrarError,
} from '../utils/feedback';
import styles from './DetalleClienteScreen.styles';

const testIDs = {
  paymentAmount: 'client-payment-amount',
  paymentSave: 'client-payment-save',
  paymentError: 'detalle-abono-error',
};

interface Props {
  negocioId: string | null;
  cliente: Cliente;
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export default function DetalleClienteAbonoModal({
  negocioId,
  cliente,
  visible,
  onClose,
  onSaved,
}: Props) {
  const submittingRef = useRef(false);
  const [monto, setMonto] = useState('');
  const [metodo, setMetodo] = useState<'efectivo' | 'sinpe'>('efectivo');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (submittingRef.current) return;
    if (!negocioId) return;
    if (!/^\d+$/.test(monto.trim())) {
      setError('Ingrese un monto entero.');
      mostrarAlertaValidacion('Ingrese un monto entero.');
      return;
    }
    const cantidad = Number(monto);
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
      setError('El monto no es válido.');
      mostrarAlertaValidacion('El monto no es válido.');
      return;
    }
    if (cantidad > cliente.saldoActual) {
      setError('El abono no puede exceder el saldo pendiente.');
      mostrarAlertaValidacion('El abono no puede exceder el saldo pendiente.');
      return;
    }

    submittingRef.current = true;
    setGuardando(true);
    try {
      await registrarAbono(
        negocioId,
        cliente.id,
        cantidad,
        metodo,
        'Abono desde detalle del cliente',
      );
      setMonto('');
      onClose();
      await onSaved();
      mostrarConfirmacion('Abono recibido', 'El abono se registró correctamente.');
    } catch (abonoError: unknown) {
      const message =
        abonoError instanceof Error
          ? abonoError.message
          : 'No se pudo registrar el abono.';
      setError(message);
      mostrarError(message);
    } finally {
      submittingRef.current = false;
      setGuardando(false);
    }
  }

  function cerrar() {
    setError(null);
    onClose();
  }

  return (
    <Modal
      animationType="slide"
      onRequestClose={cerrar}
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modal}
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Registrar abono rápido</Text>
            <TextInput
              accessibilityLabel="Monto del abono"
              editable={!guardando}
              keyboardType="number-pad"
              onChangeText={(value) => {
                setMonto(value);
                setError(null);
              }}
              placeholder="Monto en colones"
              placeholderTextColor={colors.placeholder}
              style={styles.input}
              testID={testIDs.paymentAmount}
              value={monto}
            />
            <View style={styles.methodRow}>
              {(['efectivo', 'sinpe'] as const).map((opcion) => (
                <Pressable
                  accessibilityRole="button"
                  disabled={guardando}
                  key={opcion}
                  onPress={() => setMetodo(opcion)}
                  style={[
                    styles.method,
                    metodo === opcion && styles.methodActive,
                  ]}
                >
                  <Text style={styles.methodText}>
                    <Ionicons
                      color={metodo === opcion ? '#06665F' : '#52606D'}
                      name={
                        opcion === 'efectivo'
                          ? 'cash-outline'
                          : 'phone-portrait-outline'
                      }
                      size={16}
                    />{' '}
                    {opcion === 'efectivo' ? 'Efectivo' : 'SINPE'}
                  </Text>
                </Pressable>
              ))}
            </View>
            {error ? (
              <Text
                accessibilityRole="alert"
                style={styles.error}
                testID={testIDs.paymentError}
              >
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={guardando}
              onPress={() => void guardar()}
              style={styles.save}
              testID={testIDs.paymentSave}
            >
              <LinearGradient colors={gradients.primary} style={styles.saveGradient}>
                {guardando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Guardar abono</Text>
                )}
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
