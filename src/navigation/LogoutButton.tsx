import { useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

export default function LogoutButton() {
  const { logout } = useAuth();
  const [confirmVisible, setConfirmVisible] = useState(false);

  function cerrarSesion() {
    void logout().catch((error: unknown) => {
      const message =
        error instanceof Error ? error.message : 'Inténtelo de nuevo.';
      if (Platform.OS === 'web' && typeof window.alert === 'function') {
        window.alert(`No se pudo cerrar sesión.\n\n${message}`);
      } else {
        Alert.alert('No se pudo cerrar sesión', message);
      }
    });
  }

  function confirmarCierreSesion() {
    setConfirmVisible(true);
  }

  return (
    <>
      <Pressable
        accessibilityLabel="Cerrar sesión"
        accessibilityRole="button"
        hitSlop={8}
        onPress={confirmarCierreSesion}
        style={styles.button}
        testID="header-logout"
      >
        <Ionicons color={colors.coral} name="log-out-outline" size={21} />
      </Pressable>
      <Modal
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
        transparent
        visible={confirmVisible}
      >
        <View style={styles.overlay}>
          <View style={styles.confirmModal}>
            <Text style={styles.title} testID="header-logout-title">
              Cerrar sesión
            </Text>
            <Text style={styles.message}>¿Desea salir de su cuenta?</Text>
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmVisible(false)}
                style={styles.cancel}
                testID="header-logout-cancel"
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setConfirmVisible(false);
                  cerrarSesion();
                }}
                style={styles.confirm}
                testID="header-logout-confirm"
              >
                <Text style={styles.confirmText}>Cerrar sesión</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(252,165,165,0.16)',
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(16,42,67,0.45)',
  },
  confirmModal: {
    width: '90%',
    maxWidth: 420,
    padding: 20,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  title: { marginBottom: 10, color: '#172B4D', fontSize: 20, fontWeight: '700' },
  message: { color: '#52606D', lineHeight: 21 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  cancelText: { color: '#52606D', fontWeight: '700' },
  confirm: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#B91C1C',
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700' },
});
