import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Negocio } from '../types/models';
import { colors, gradients } from '../theme/colors';
import OpcionNegocio from './OpcionNegocio';
import { styles } from './PanelMaestroScreen.styles';
import SelectorPlanNegocio from './SelectorPlanNegocio';

const testIDs = {
  businessName: 'business-name',
  expiration: 'business-expiration',
  ownerName: 'business-owner-name',
  ownerEmail: 'business-owner-email',
  ownerPassword: 'business-owner-password',
  cancel: 'business-cancel',
  save: 'business-save',
};

const tiposNegocio: { value: Negocio['tipoNegocio']; label: string }[] = [
  { value: 'soda', label: 'Soda' },
  { value: 'pulperia', label: 'Pulpería' },
  { value: 'licorera', label: 'Licorera' },
  { value: 'bazar', label: 'Bazar' },
  { value: 'otro', label: 'Otro' },
];

interface Props {
  nombreComercial: string;
  tipoNegocio: Negocio['tipoNegocio'];
  plan: Negocio['plan'];
  fechaBase: string;
  nombreDueno: string;
  emailDueno: string;
  passwordDueno: string;
  error: string | null;
  guardando: boolean;
  onNombreComercialChange: (value: string) => void;
  onTipoNegocioChange: (value: Negocio['tipoNegocio']) => void;
  onPlanChange: (value: Negocio['plan']) => void;
  onFechaBaseChange: (value: string) => void;
  onNombreDuenoChange: (value: string) => void;
  onEmailDuenoChange: (value: string) => void;
  onPasswordDuenoChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export default function CrearNegocioForm(props: Props) {
  return (
    <>
      <Text style={styles.modalTitle}>Nuevo negocio y dueño</Text>
      <TextInput
        accessibilityLabel="Nombre comercial"
        onChangeText={props.onNombreComercialChange}
        placeholder="Nombre comercial"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.businessName}
        value={props.nombreComercial}
      />
      <Text style={styles.label}>Tipo de negocio</Text>
      <View style={styles.options}>
        {tiposNegocio.map((tipo) => (
          <OpcionNegocio
            key={tipo.value}
            label={tipo.label}
            onPress={() => props.onTipoNegocioChange(tipo.value)}
            selected={props.tipoNegocio === tipo.value}
          />
        ))}
      </View>
      <SelectorPlanNegocio onChange={props.onPlanChange} plan={props.plan} />
      <TextInput
        accessibilityLabel="Fecha base del plan"
        onChangeText={props.onFechaBaseChange}
        placeholder="Fecha base AAAA-MM-DD"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.expiration}
        value={props.fechaBase}
      />
      <TextInput
        accessibilityLabel="Nombre del dueño"
        autoCapitalize="words"
        onChangeText={props.onNombreDuenoChange}
        placeholder="Nombre del dueño"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.ownerName}
        value={props.nombreDueno}
      />
      <TextInput
        accessibilityLabel="Correo del dueño"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onChangeText={props.onEmailDuenoChange}
        placeholder="Correo del dueño"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.ownerEmail}
        value={props.emailDueno}
      />
      <TextInput
        accessibilityLabel="Contraseña inicial del dueño"
        autoCapitalize="none"
        onChangeText={props.onPasswordDuenoChange}
        placeholder="Contraseña (mínimo 6 caracteres)"
        placeholderTextColor={colors.placeholder}
        secureTextEntry
        style={styles.input}
        testID={testIDs.ownerPassword}
        value={props.passwordDueno}
      />
      {props.error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {props.error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={props.guardando}
          onPress={props.onCancel}
          style={styles.cancel}
          testID={testIDs.cancel}
        >
          <Text style={styles.cancelText}>Cancelar</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={props.guardando}
          onPress={props.onSubmit}
          style={styles.save}
          testID={testIDs.save}
        >
          <LinearGradient colors={gradients.primary} style={styles.saveGradient}>
            {props.guardando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveText}>Crear</Text>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </>
  );
}
