import { Text, TextInput } from 'react-native';
import { colors } from '../theme/colors';
import styles from './ClientesScreen.styles';

const testIDs = {
  name: 'client-name',
  phone: 'client-phone',
  limit: 'client-credit-limit',
};

interface Props {
  nombre: string;
  telefono: string;
  limite: string;
  error: string | null;
  onNombreChange: (value: string) => void;
  onTelefonoChange: (value: string) => void;
  onLimiteChange: (value: string) => void;
}

export default function ClienteFormCampos({
  nombre,
  telefono,
  limite,
  error,
  onNombreChange,
  onTelefonoChange,
  onLimiteChange,
}: Props) {
  return (
    <>
      <TextInput
        accessibilityLabel="Nombre del cliente"
        onChangeText={onNombreChange}
        placeholder="Nombre"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.name}
        value={nombre}
      />
      <TextInput
        accessibilityLabel="Teléfono del cliente"
        keyboardType="number-pad"
        maxLength={8}
        onChangeText={onTelefonoChange}
        placeholder="Teléfono"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.phone}
        value={telefono}
      />
      <TextInput
        accessibilityLabel="Límite de crédito"
        keyboardType="number-pad"
        onChangeText={onLimiteChange}
        placeholder="Límite de crédito"
        placeholderTextColor={colors.placeholder}
        style={styles.input}
        testID={testIDs.limit}
        value={limite}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </>
  );
}
