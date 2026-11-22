import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { crearCajero } from '../services/authService';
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

  function cerrar() {
    setError(null);
    onClose();
  }

  async function guardar() {
    if (submittingRef.current) return;
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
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
      await onCreated();
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'No se pudo crear el cajero.');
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
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>Nuevo cajero</Text>
          <TextInput
            accessibilityLabel="Nombre del cajero"
            autoCapitalize="words"
            onChangeText={setNombre}
            placeholder="Nombre"
            style={styles.input}
            testID={testIDs.name}
            value={nombre}
          />
          <TextInput
            accessibilityLabel="Correo del cajero"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="Correo electrónico"
            style={styles.input}
            testID={testIDs.email}
            value={email}
          />
          <TextInput
            accessibilityLabel="Contraseña del cajero"
            autoCapitalize="none"
            onChangeText={setPassword}
            placeholder="Contraseña (mínimo 6 caracteres)"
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
              {guardando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveText}>Crear</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
