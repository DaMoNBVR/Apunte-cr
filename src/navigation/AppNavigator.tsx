import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import LogoutButton from './LogoutButton';
import { colors } from '../theme/colors';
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

function LoadingScreen() {
  return (
    <View style={styles.centered}>
      <Image
        accessibilityLabel="ApunteCR"
        resizeMode="contain"
        source={require('../../assets/splash-icon.png')}
        style={styles.splashLogo}
      />
      <ActivityIndicator
        accessibilityLabel="Cargando sesión"
        color="#FFFFFF"
        style={styles.loadingIndicator}
      />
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
    <CashierStack.Navigator
      screenOptions={{
        headerRight: () => <LogoutButton />,
        headerStyle: styles.header,
        headerTintColor: '#FFFFFF',
        headerTitleStyle: styles.headerTitle,
      }}
    >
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
    <OwnerStack.Navigator
      screenOptions={{
        headerRight: () => <LogoutButton />,
        headerStyle: styles.header,
        headerTintColor: '#FFFFFF',
        headerTitleStyle: styles.headerTitle,
      }}
    >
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
    <SuperAdminStack.Navigator
      screenOptions={{
        headerRight: () => <LogoutButton />,
        headerStyle: styles.header,
        headerTintColor: '#FFFFFF',
        headerTitleStyle: styles.headerTitle,
      }}
    >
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.navy,
  },
  splashLogo: { width: 220, height: 220 },
  loadingIndicator: { marginTop: 4 },
  header: { backgroundColor: colors.navy },
  headerTitle: { color: '#FFFFFF' },
});
