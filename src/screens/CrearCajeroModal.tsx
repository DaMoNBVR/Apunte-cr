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
import { LinearGradient } from 'expo-linear-gradient';
import { crearCajero } from '../services/authService';
import { colors, gradients } from '../theme/colors';
import { obtenerMensajeErrorLogin } from '../utils/authErrors';
import {
  mostrarAlertaValidacion,
  mostrarConfirmacion,
  mostrarError,
} from '../utils/feedback';
import { styles } from './GestionEmpleadosScreen.styles';

const testIDs = {
  name: 'cashier-name',
  email: 'cashier-email',
  password: 'cashier-password',
  cancel: 'cashier-cancel',
  save: 'cashier-save',
};

interface Props {
  negocioId: string | null;
  visible: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export default function CrearCajeroModal({
  negocioId,
  visible,
  onClose,
  onCreated,
}: Props) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const submittingRef = useRef(false);

  function reportarValidacion(mensaje: string) {
    setError(mensaje);
    mostrarAlertaValidacion(mensaje);
  }

  function cerrar() {
    setError(null);
    onClose();
  }

  async function guardar() {
    if (submittingRef.current) return;
    if (!negocioId) {
      reportarValidacion('No se pudo identificar el negocio de esta cuenta.');
      return;
    }
    if (!nombre.trim()) {
      reportarValidacion('Ingrese el nombre del cajero.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      reportarValidacion('Ingrese un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      reportarValidacion('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setError(null);
    submittingRef.current = true;
    setGuardando(true);
    try {
      await crearCajero(negocioId, nombre, email, password);
      setNombre('');
      setEmail('');
      setPassword('');
      onClose();
      mostrarConfirmacion('Cajero creado', 'El cajero ya puede iniciar sesión.');
      await onCreated();
    } catch (saveError: unknown) {
      const message = obtenerMensajeErrorLogin(saveError);
      setError(message);
      mostrarError(message);
    } finally {
      submittingRef.current = false;
      setGuardando(false);
    }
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
          <Text style={styles.modalTitle}>Nuevo cajero</Text>
          <TextInput
            accessibilityLabel="Nombre del cajero"
            autoCapitalize="words"
            onChangeText={(value) => {
              setNombre(value);
              setError(null);
            }}
            placeholder="Nombre"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            testID={testIDs.name}
            value={nombre}
          />
          <TextInput
            accessibilityLabel="Correo del cajero"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={(value) => {
              setEmail(value);
              setError(null);
            }}
            placeholder="Correo electrónico"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            testID={testIDs.email}
            value={email}
          />
          <TextInput
            accessibilityLabel="Contraseña del cajero"
            autoCapitalize="none"
            onChangeText={(value) => {
              setPassword(value);
              setError(null);
            }}
            placeholder="Contraseña (mínimo 6 caracteres)"
            placeholderTextColor={colors.placeholder}
            secureTextEntry
            style={styles.input}
            testID={testIDs.password}
            value={password}
          />
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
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
              onPress={() => void guardar()}
              style={styles.save}
              testID={testIDs.save}
            >
              <LinearGradient colors={gradients.primary} style={styles.saveGradient}>
                {guardando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Crear</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
    </Modal>
  );
}
