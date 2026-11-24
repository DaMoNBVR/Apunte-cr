import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import {
  actualizarCliente,
  crearCliente,
} from '../services/clientesService';
import type { Cliente } from '../types/models';
import {
  mostrarAlertaValidacion,
  mostrarConfirmacion,
  mostrarError,
} from '../utils/feedback';
import ClienteFormCampos from './ClienteFormCampos';
import styles from './ClientesScreen.styles';

const testIDs = {
  save: 'client-save',
  cancel: 'client-cancel',
};

interface Props {
  negocioId: string | null;
  cliente: Cliente | null;
  nombre: string;
  telefono: string;
  limite: string;
  error: string | null;
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNombreChange: (value: string) => void;
  onTelefonoChange: (value: string) => void;
  onLimiteChange: (value: string) => void;
  onErrorChange: (value: string | null) => void;
}

export default function ClienteFormModal({
  negocioId,
  cliente,
  nombre,
  telefono,
  limite,
  error,
  visible,
  onClose,
  onSaved,
  onNombreChange,
  onTelefonoChange,
  onLimiteChange,
  onErrorChange,
}: Props) {
  const submittingRef = useRef(false);
  const [guardando, setGuardando] = useState(false);

  function reportarValidacion(mensaje: string) {
    onErrorChange(mensaje);
    mostrarAlertaValidacion(mensaje);
  }

  async function guardar() {
    if (submittingRef.current) return;
    if (!negocioId) {
      reportarValidacion('No se pudo identificar el negocio de esta cuenta.');
      return;
    }
    if (!nombre.trim() || !telefono.trim()) {
      reportarValidacion('Complete nombre y teléfono.');
      return;
    }
    if (!/^\d{8}$/.test(telefono)) {
      reportarValidacion('El teléfono debe tener exactamente 8 dígitos.');
      return;
    }
    if (!/^\d+$/.test(limite.trim())) {
      reportarValidacion('El límite debe ser un entero en colones.');
      return;
    }
    const limiteCredito = Number(limite);
    if (!Number.isSafeInteger(limiteCredito)) {
      reportarValidacion('El límite está fuera del rango permitido.');
      return;
    }

    submittingRef.current = true;
    setGuardando(true);
    try {
      if (cliente) {
        await actualizarCliente(
          negocioId,
          cliente.id,
          nombre,
          telefono,
          limiteCredito,
        );
      } else {
        await crearCliente(negocioId, nombre, telefono, limiteCredito);
      }
      onClose();
      mostrarConfirmacion(
        cliente ? 'Cliente actualizado' : 'Cliente creado',
        cliente
          ? 'Los datos del cliente se actualizaron correctamente.'
          : 'El cliente se agregó correctamente.',
      );
      await onSaved();
    } catch (saveError: unknown) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : 'No se pudo guardar el cliente.';
      onErrorChange(message);
      mostrarError(message);
    } finally {
      submittingRef.current = false;
      setGuardando(false);
    }
  }

  function cerrar() {
    onErrorChange(null);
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
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <Text style={styles.modalTitle}>
              {cliente ? 'Editar cliente' : 'Nuevo cliente'}
            </Text>
            <ClienteFormCampos
              error={error}
              limite={limite}
              nombre={nombre}
              onLimiteChange={(value) => {
                onLimiteChange(value);
                onErrorChange(null);
              }}
              onNombreChange={(value) => {
                onNombreChange(value);
                onErrorChange(null);
              }}
              onTelefonoChange={(value) => {
                onTelefonoChange(value.replace(/\D/g, '').slice(0, 8));
                onErrorChange(null);
              }}
              telefono={telefono}
            />
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={guardando}
                onPress={cerrar}
                style={styles.cancel}
                testID={testIDs.cancel}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={guardando}
                onPress={guardar}
                style={styles.save}
                testID={testIDs.save}
              >
                {guardando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Guardar</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
