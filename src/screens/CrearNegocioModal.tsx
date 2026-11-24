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
import {
  crearNegocioConDueno,
  type DatosNuevoNegocio,
} from '../services/adminService';
import type { Negocio } from '../types/models';
import { fechaBasePorDefecto } from './negocioFormUtils';
import OpcionNegocio from './OpcionNegocio';
import { styles } from './PanelMaestroScreen.styles';
import SelectorPlanNegocio from './SelectorPlanNegocio';
import { obtenerMensajeErrorLogin } from '../utils/authErrors';

const testIDs = {
  businessName: 'business-name',
  expiration: 'business-expiration',
  ownerName: 'business-owner-name',
  ownerEmail: 'business-owner-email',
  ownerPassword: 'business-owner-password',
  cancel: 'business-cancel',
  save: 'business-save',
};

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}
const tiposNegocio: { value: Negocio['tipoNegocio']; label: string }[] = [
  { value: 'soda', label: 'Soda' },
  { value: 'pulperia', label: 'Pulpería' },
  { value: 'licorera', label: 'Licorera' },
  { value: 'bazar', label: 'Bazar' },
  { value: 'otro', label: 'Otro' },
];

export default function CrearNegocioModal({ visible, onClose, onCreated }: Props) {
  const [nombreComercial, setNombreComercial] = useState('');
  const [tipoNegocio, setTipoNegocio] = useState<Negocio['tipoNegocio']>('soda');
  const [plan, setPlan] = useState<Negocio['plan']>('prueba');
  const [fechaBase, setFechaBase] = useState(fechaBasePorDefecto);
  const [nombreDueno, setNombreDueno] = useState('');
  const [emailDueno, setEmailDueno] = useState('');
  const [passwordDueno, setPasswordDueno] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const submittingRef = useRef(false);

  function cerrar() {
    setError(null);
    onClose();
  }

  async function guardar() {
    if (submittingRef.current) return;
    if (!nombreComercial.trim()) {
      setError('Ingrese el nombre comercial.');
      return;
    }
    if (!nombreDueno.trim()) {
      setError('Ingrese el nombre del dueño.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDueno.trim())) {
      setError('Ingrese un correo electrónico válido.');
      return;
    }
    if (passwordDueno.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    submittingRef.current = true;
    setError(null);
    setGuardando(true);
    try {
      const datos: DatosNuevoNegocio = {
        nombreComercial,
        tipoNegocio,
        plan,
        fechaBase,
        nombreDueno,
        emailDueno,
        passwordDueno,
      };
      await crearNegocioConDueno(datos);
      setNombreComercial('');
      setTipoNegocio('soda');
      setPlan('prueba');
      setFechaBase(fechaBasePorDefecto());
      setNombreDueno('');
      setEmailDueno('');
      setPasswordDueno('');
      onClose();
      await onCreated();
    } catch (saveError: unknown) {
      setError(
        obtenerMensajeErrorLogin(saveError) !== 'No se pudo iniciar sesión. Revise sus datos e inténtelo de nuevo.'
          ? obtenerMensajeErrorLogin(saveError)
          : saveError instanceof Error
            ? saveError.message
            : 'No se pudo crear el negocio.',
      );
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
          <Text style={styles.modalTitle}>Nuevo negocio y dueño</Text>
          <TextInput
            accessibilityLabel="Nombre comercial"
            onChangeText={setNombreComercial}
            placeholder="Nombre comercial"
            style={styles.input}
            testID={testIDs.businessName}
            value={nombreComercial}
          />
          <Text style={styles.label}>Tipo de negocio</Text>
          <View style={styles.options}>
            {tiposNegocio.map((tipo) => (
              <OpcionNegocio
                key={tipo.value}
                label={tipo.label}
                onPress={() => setTipoNegocio(tipo.value)}
                selected={tipoNegocio === tipo.value}
              />
            ))}
          </View>
          <SelectorPlanNegocio onChange={setPlan} plan={plan} />
          <TextInput
            accessibilityLabel="Fecha base del plan"
            onChangeText={setFechaBase}
            placeholder="Fecha base AAAA-MM-DD"
            style={styles.input}
            testID={testIDs.expiration}
            value={fechaBase}
          />
          <TextInput
            accessibilityLabel="Nombre del dueño"
            autoCapitalize="words"
            onChangeText={setNombreDueno}
            placeholder="Nombre del dueño"
            style={styles.input}
            testID={testIDs.ownerName}
            value={nombreDueno}
          />
          <TextInput
            accessibilityLabel="Correo del dueño"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmailDueno}
            placeholder="Correo del dueño"
            style={styles.input}
            testID={testIDs.ownerEmail}
            value={emailDueno}
          />
          <TextInput
            accessibilityLabel="Contraseña inicial del dueño"
            autoCapitalize="none"
            onChangeText={setPasswordDueno}
            placeholder="Contraseña (mínimo 6 caracteres)"
            secureTextEntry
            style={styles.input}
            testID={testIDs.ownerPassword}
            value={passwordDueno}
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
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
