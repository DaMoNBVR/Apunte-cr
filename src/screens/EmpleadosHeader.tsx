import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Switch, Text, View } from 'react-native';
import type { Negocio } from '../types/models';
import { styles } from './GestionEmpleadosScreen.styles';

interface Props {
  negocio: Negocio | null;
  actualizandoPermiso: boolean;
  error: string | null;
  onPermissionChange: (permitido: boolean) => void;
}

export default function EmpleadosHeader({
  negocio,
  actualizandoPermiso,
  error,
  onPermissionChange,
}: Props) {
  return (
    <View>
      <View style={styles.headingRow}>
        <Ionicons color="#087E75" name="people-outline" size={26} />
        <Text style={styles.heading}>Empleados</Text>
      </View>
      <Text style={styles.subtitle}>Cajeros de este negocio</Text>
      <View style={styles.permissionRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.permissionLabel}>
            Permitir a empleados crear y editar clientes
          </Text>
          <Text style={styles.permissionDescription}>
            Los cajeros podrán registrar y modificar datos de clientes.
          </Text>
        </View>
        {actualizandoPermiso ? (
          <ActivityIndicator accessibilityLabel="Actualizando permiso" />
        ) : (
          <Switch
            accessibilityLabel="Permitir a empleados crear y editar clientes"
            disabled={!negocio || actualizandoPermiso}
            onValueChange={onPermissionChange}
            trackColor={{ false: '#BCCCDC', true: '#087E75' }}
            testID="employees-manage-clients-permission"
            value={negocio?.cajerosPuedenGestionarClientes === true}
          />
        )}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
