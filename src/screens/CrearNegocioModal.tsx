import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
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
import { fechaPorDefecto, timestampFinDia } from './negocioFormUtils';
import OpcionNegocio from './OpcionNegocio';
import { styles } from './PanelMaestroScreen.styles';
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

const planes: { value: Negocio['plan']; label: string }[] = [
  { value: 'prueba', label: 'Prueba' },
  { value: 'mensual', label: 'Mensual' },
  { value: 'anual', label: 'Anual' },
];
export default function CrearNegocioModal({ visible, onClose, onCreated }: Props) {
  const [nombreComercial, setNombreComercial] = useState('');
  const [tipoNegocio, setTipoNegocio] = useState<Negocio['tipoNegocio']>('soda');
  const [plan, setPlan] = useState<Negocio['plan']>('prueba');
  const [fechaVencimiento, setFechaVencimiento] = useState(fechaPorDefecto);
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
    submittingRef.current = true;
    setError(null);
    setGuardando(true);
    try {
      const datos: DatosNuevoNegocio = {
        nombreComercial,
        tipoNegocio,
        plan,
        fechaVencimiento: timestampFinDia(fechaVencimiento),
        nombreDueno,
        emailDueno,
        passwordDueno,
      };
      await crearNegocioConDueno(datos);
      setNombreComercial('');
      setTipoNegocio('soda');
      setPlan('prueba');
      setFechaVencimiento(fechaPorDefecto());
      setNombreDueno('');
      setEmailDueno('');
      setPasswordDueno('');
      onClose();
      await onCreated();
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'No se pudo crear el negocio.');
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
        <ScrollView
          contentContainerStyle={styles.modal}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.modalTitle}>Nuevo negocio y dueño</Text>
          <TextInput
            accessibilityLabel="Nombre comercial"
            onChangeText={setNombreComercial}
            placeholder="Nombre comercial"
            style={styles.input}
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
          <Text style={styles.label}>Plan</Text>
          <View style={styles.options}>
            {planes.map((opcion) => (
              <OpcionNegocio
                key={opcion.value}
                label={opcion.label}
                onPress={() => setPlan(opcion.value)}
                selected={plan === opcion.value}
              />
            ))}
          </View>
          <TextInput
            accessibilityLabel="Fecha de vencimiento"
            onChangeText={setFechaVencimiento}
            placeholder="Vencimiento AAAA-MM-DD"
            style={styles.input}
            value={fechaVencimiento}
          />
          <TextInput
            accessibilityLabel="Nombre del dueño"
            autoCapitalize="words"
            onChangeText={setNombreDueno}
            placeholder="Nombre del dueño"
            style={styles.input}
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
            value={emailDueno}
          />
          <TextInput
            accessibilityLabel="Contraseña inicial del dueño"
            autoCapitalize="none"
            onChangeText={setPasswordDueno}
            placeholder="Contraseña (mínimo 6 caracteres)"
            secureTextEntry
            style={styles.input}
            value={passwordDueno}
          />
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={guardando}
              onPress={cerrar}
              style={styles.cancel}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={guardando}
              onPress={() => void guardar()}
              style={styles.save}
            >
              {guardando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveText}>Crear</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
