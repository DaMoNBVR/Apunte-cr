import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import {
  crearNegocioConDueno,
  type DatosNuevoNegocio,
} from '../services/adminService';
import type { Negocio } from '../types/models';
import { fechaBasePorDefecto } from './negocioFormUtils';
import { styles } from './PanelMaestroScreen.styles';
import { obtenerMensajeErrorLogin } from '../utils/authErrors';
import {
  mostrarAlertaValidacion,
  mostrarConfirmacion,
  mostrarError,
} from '../utils/feedback';
import CrearNegocioForm from './CrearNegocioForm';

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}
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
    if (!nombreComercial.trim()) {
      reportarValidacion('Ingrese el nombre comercial.');
      return;
    }
    if (!nombreDueno.trim()) {
      reportarValidacion('Ingrese el nombre del dueño.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDueno.trim())) {
      reportarValidacion('Ingrese un correo electrónico válido.');
      return;
    }
    if (passwordDueno.length < 6) {
      reportarValidacion('La contraseña debe tener al menos 6 caracteres.');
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
      mostrarConfirmacion(
        'Negocio creado',
        'El comercio y la cuenta de su dueño se crearon correctamente.',
      );
      await onCreated();
    } catch (saveError: unknown) {
      const mensajeLogin = obtenerMensajeErrorLogin(saveError);
      const message =
        mensajeLogin !==
        'No se pudo iniciar sesión. Revise sus datos e inténtelo de nuevo.'
          ? mensajeLogin
          : saveError instanceof Error
            ? saveError.message
            : 'No se pudo crear el negocio.';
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
            <CrearNegocioForm
              emailDueno={emailDueno}
              error={error}
              fechaBase={fechaBase}
              guardando={guardando}
              nombreComercial={nombreComercial}
              nombreDueno={nombreDueno}
              onCancel={cerrar}
              onEmailDuenoChange={setEmailDueno}
              onFechaBaseChange={setFechaBase}
              onNombreComercialChange={setNombreComercial}
              onNombreDuenoChange={setNombreDueno}
              onPasswordDuenoChange={setPasswordDueno}
              onPlanChange={setPlan}
              onSubmit={() => void guardar()}
              onTipoNegocioChange={setTipoNegocio}
              passwordDueno={passwordDueno}
              plan={plan}
              tipoNegocio={tipoNegocio}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
