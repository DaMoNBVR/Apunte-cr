import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';
import type { UsuarioGlobal } from '../types/models';
import { styles } from './GestionEmpleadosScreen.styles';

interface Props {
  empleado: UsuarioGlobal;
  ocupado: boolean;
  onToggle: () => void;
}

export default function EmpleadoListaItem({
  empleado,
  ocupado,
  onToggle,
}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.employeeName}>{empleado.nombre}</Text>
          <Text style={styles.employeeEmail}>{empleado.email}</Text>
          <View
            style={[
              styles.statusBadge,
              empleado.activo ? styles.statusActive : styles.statusInactive,
            ]}
          >
            <Ionicons
              color={empleado.activo ? '#067647' : '#B42318'}
              name={empleado.activo ? 'checkmark-circle' : 'close-circle'}
              size={15}
            />
            <Text style={styles.status}>
              {empleado.activo ? 'Activo' : 'Inactivo'}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={ocupado}
          onPress={onToggle}
          style={[
            styles.toggle,
            empleado.activo ? styles.toggleDanger : styles.toggleActivate,
            ocupado && styles.toggleDisabled,
          ]}
          testID={`employee-toggle-${empleado.uid}`}
        >
          {ocupado ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.toggleText}>
              {empleado.activo ? 'Desactivar' : 'Activar'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
