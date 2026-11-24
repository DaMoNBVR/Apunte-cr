import { Modal, Pressable, Text, View } from 'react-native';
import type { UsuarioGlobal } from '../types/models';
import { styles } from './GestionEmpleadosScreen.styles';

interface Props {
  empleado: UsuarioGlobal | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmarDesactivacionModal({
  empleado,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      transparent
      visible={empleado !== null}
    >
      <View style={styles.overlay}>
        <View style={styles.confirmModal}>
          <Text style={styles.modalTitle}>Desactivar cajero</Text>
          <Text style={styles.confirmText}>
            ¿Desea desactivar a {empleado?.nombre}? Ya no podrá iniciar sesión.
          </Text>
          <View style={styles.confirmActions}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={styles.cancel}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              testID="employees-confirm-deactivate"
              onPress={onConfirm}
              style={styles.confirmButton}
            >
              <Text style={styles.saveText}>Desactivar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
