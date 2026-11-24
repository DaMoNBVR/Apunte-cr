import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import SuscripcionVencidaScreen from '../screens/SuscripcionVencidaScreen';
import CobroRapidoScreen from '../screens/CobroRapidoScreen';
import ClientesScreen from '../screens/ClientesScreen';
import DetalleClienteScreen from '../screens/DetalleClienteScreen';
import DashboardDuenoScreen from '../screens/DashboardDuenoScreen';
import GestionEmpleadosScreen from '../screens/GestionEmpleadosScreen';
import PanelMaestroScreen from '../screens/PanelMaestroScreen';

type PublicRoutes = { Login: undefined };
type CashierRoutes = {
  CobroRapido: undefined;
  ClientesFiados: undefined;
  DetalleCliente: { clienteId: string };
};
type OwnerRoutes = {
  CobroRapido: undefined;
  ClientesFiados: undefined;
  DetalleCliente: { clienteId: string };
  ResumenContable: undefined;
  GestionEmpleados: undefined;
};
type SuperAdminRoutes = { PanelMaestro: undefined };

const PublicStack = createNativeStackNavigator<PublicRoutes>();
const CashierStack = createNativeStackNavigator<CashierRoutes>();
const OwnerStack = createNativeStackNavigator<OwnerRoutes>();
const SuperAdminStack = createNativeStackNavigator<SuperAdminRoutes>();

function LogoutButton() {
  const { logout } = useAuth();

  function cerrarSesion() {
    void logout().catch((error: unknown) => {
      const message =
        error instanceof Error ? error.message : 'Inténtelo de nuevo.';
      if (
        Platform.OS === 'web' &&
        typeof window.alert === 'function'
      ) {
        window.alert(`No se pudo cerrar sesión.\n\n${message}`);
      } else {
        Alert.alert('No se pudo cerrar sesión', message);
      }
    });
  }

  function confirmarCierreSesion() {
    if (
      Platform.OS === 'web' &&
      typeof window.confirm === 'function'
    ) {
      if (window.confirm('Cerrar sesión\n\n¿Desea salir de su cuenta?')) {
        cerrarSesion();
      }
      return;
    }

    Alert.alert('Cerrar sesión', '¿Desea salir de su cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: cerrarSesion },
    ]);
  }

  return (
    <Pressable
      accessibilityLabel="Cerrar sesión"
      accessibilityRole="button"
      hitSlop={8}
      onPress={confirmarCierreSesion}
      style={styles.logoutButton}
    >
      <Text style={styles.logoutButtonText}>Cerrar sesión</Text>
    </Pressable>
  );
}

function LoadingScreen() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator accessibilityLabel="Cargando sesión" />
    </View>
  );
}

function PublicNavigator() {
  return (
    <PublicStack.Navigator>
      <PublicStack.Screen
        component={LoginScreen}
        name="Login"
        options={{ headerShown: false }}
      />
    </PublicStack.Navigator>
  );
}

function CashierNavigator({
  puedeGestionarClientes,
}: {
  puedeGestionarClientes: boolean;
}) {
  return (
    <CashierStack.Navigator screenOptions={{ headerRight: () => <LogoutButton /> }}>
      <CashierStack.Screen
        component={CobroRapidoScreen}
        name="CobroRapido"
        options={{ title: 'Cobro rápido' }}
      />
      {puedeGestionarClientes ? (
        <>
          <CashierStack.Screen
            component={ClientesScreen}
            name="ClientesFiados"
            options={{ title: 'Clientes y fiados' }}
          />
          <CashierStack.Screen
            component={DetalleClienteScreen}
            name="DetalleCliente"
            options={{ title: 'Detalle del cliente' }}
          />
        </>
      ) : null}
    </CashierStack.Navigator>
  );
}

function OwnerNavigator() {
  return (
    <OwnerStack.Navigator screenOptions={{ headerRight: () => <LogoutButton /> }}>
      <OwnerStack.Screen
        component={DashboardDuenoScreen}
        name="ResumenContable"
        options={{ title: 'Resumen contable' }}
      />
      <OwnerStack.Screen
        component={CobroRapidoScreen}
        name="CobroRapido"
        options={{ title: 'Cobro rápido' }}
      />
      <OwnerStack.Screen
        component={ClientesScreen}
        name="ClientesFiados"
        options={{ title: 'Clientes y fiados' }}
      />
      <OwnerStack.Screen
        component={DetalleClienteScreen}
        name="DetalleCliente"
        options={{ title: 'Detalle del cliente' }}
      />
      <OwnerStack.Screen
        component={GestionEmpleadosScreen}
        name="GestionEmpleados"
        options={{ title: 'Gestión de empleados' }}
      />
    </OwnerStack.Navigator>
  );
}

function SuperAdminNavigator() {
  return (
    <SuperAdminStack.Navigator screenOptions={{ headerRight: () => <LogoutButton /> }}>
      <SuperAdminStack.Screen
        component={PanelMaestroScreen}
        name="PanelMaestro"
        options={{ title: 'Panel maestro' }}
      />
    </SuperAdminStack.Navigator>
  );
}

export default function AppNavigator() {
  const { firebaseUser, usuario, rol, loading, negocioActivo, negocio } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!firebaseUser || !usuario) {
    return (
      <NavigationContainer key="public">
        <PublicNavigator />
      </NavigationContainer>
    );
  }
  if (rol !== 'superadmin' && (!negocio || !negocioActivo)) {
    return <SuscripcionVencidaScreen />;
  }

  if (rol === 'cajero') {
    return (
      <NavigationContainer key="cajero">
        <CashierNavigator
          puedeGestionarClientes={negocio?.cajerosPuedenGestionarClientes === true}
        />
      </NavigationContainer>
    );
  }
  if (rol === 'dueno') {
    return (
      <NavigationContainer key="dueno">
        <OwnerNavigator />
      </NavigationContainer>
    );
  }
  if (rol === 'superadmin') {
    return (
      <NavigationContainer key="superadmin">
        <SuperAdminNavigator />
      </NavigationContainer>
    );
  }
  return <LoadingScreen />;
}

const styles = StyleSheet.create({
  logoutButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  logoutButtonText: {
    color: '#B42318',
    fontSize: 14,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
