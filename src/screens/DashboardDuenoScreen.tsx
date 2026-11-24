import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import {
  obtenerDashboardDueno,
  type DashboardDueno,
} from '../services/dashboardService';
import { formatearColones } from '../utils/formatters';
import { gradients } from '../theme/colors';
import styles from './DashboardDuenoScreen.styles';
import DashboardMetricCard from './DashboardMetricCard';

type Props = NativeStackScreenProps<
  {
    ResumenContable: undefined;
    CobroRapido: undefined;
    ClientesFiados: undefined;
    GestionEmpleados: undefined;
  },
  'ResumenContable'
>;

export default function DashboardDuenoScreen({ navigation }: Props) {
  const { usuario } = useAuth();
  const negocioId = usuario?.negocioId ?? null;
  const [dashboard, setDashboard] = useState<DashboardDueno | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (refrescar = false) => {
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
      setCargando(false);
      return;
    }

    if (refrescar) setRefrescando(true);
    setError(null);
    try {
      setDashboard(await obtenerDashboardDueno(negocioId));
    } catch {
      setError('No se pudo cargar el resumen. Revise su conexión e inténtelo de nuevo.');
    } finally {
      setCargando(false);
      if (refrescar) setRefrescando(false);
    }
  }, [negocioId]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void cargar(true)}
            refreshing={refrescando}
          />
        }
      >
        <View style={styles.headingRow}>
          <Image
            accessibilityLabel="Isotipo ApunteCR"
            source={require('../../assets/isotipo.png')}
            style={styles.logo}
          />
          <Text style={styles.heading}>Resumen contable</Text>
        </View>
        <Text style={styles.subtitle}>Resumen de hoy</Text>
        <Text style={styles.date}>
          {dashboard?.resumen.fechaDia ?? 'Cargando fecha...'}
        </Text>
        {error ? (
          <View>
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void cargar()}>
              <Text style={styles.retry}>Reintentar</Text>
            </Pressable>
          </View>
        ) : null}
        {cargando && !dashboard ? (
          <ActivityIndicator accessibilityLabel="Cargando resumen" style={styles.loading} />
        ) : dashboard ? (
          <>
            <LinearGradient
              colors={gradients.hero}
              end={{ x: 1, y: 1 }}
              start={{ x: 0, y: 0 }}
              style={styles.hero}
            >
              <View style={styles.heroCopy}>
                <Text style={styles.heroLabel}>Total por cobrar en la calle</Text>
                <Text style={styles.heroAmount}>
                  {formatearColones(dashboard.totalPorCobrar)}
                </Text>
                <Text style={styles.heroCaption}>Saldo pendiente de clientes</Text>
              </View>
              <Ionicons color="#D7FFF4" name="trending-up-outline" size={34} />
            </LinearGradient>
            <View style={styles.metrics}>
              <View style={styles.metricsRow}>
                <View style={styles.metricCell}>
                  <DashboardMetricCard
                    icon="cash-outline"
                    label="Ventas de contado"
                    amount={dashboard.resumen.totalVentasContado}
                    tone="cash"
                  />
                </View>
                <View style={styles.metricCell}>
                  <DashboardMetricCard
                    icon="book-outline"
                    label="Ventas a crédito"
                    amount={dashboard.resumen.totalVentasCredito}
                    tone="credit"
                  />
                </View>
              </View>
              <DashboardMetricCard
                icon="wallet-outline"
                label="Abonos recibidos"
                amount={dashboard.resumen.totalAbonosRecibidos}
                tone="payment"
              />
            </View>
          </>
        ) : null}
        <View style={styles.actions}>
          <Pressable
            accessibilityLabel="Registrar operación"
            accessibilityRole="button"
            onPress={() => navigation.navigate('CobroRapido')}
            style={styles.action}
          >
            <LinearGradient colors={gradients.primary} style={styles.actionGradient}>
              <View style={styles.actionContent}>
                <Ionicons color="#FFFFFF" name="add-circle-outline" size={20} />
                <Text style={styles.actionText}>Registrar operación</Text>
              </View>
            </LinearGradient>
          </Pressable>
          <Pressable
            accessibilityLabel="Clientes y fiados"
            accessibilityRole="button"
            onPress={() => navigation.navigate('ClientesFiados')}
            style={[styles.action, styles.secondaryAction]}
          >
            <View style={styles.actionContent}>
              <Ionicons color="#087E75" name="people-outline" size={20} />
              <Text style={[styles.actionText, styles.secondaryText]}>
                Clientes y fiados
              </Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityLabel="Gestionar empleados"
            accessibilityRole="button"
            onPress={() => navigation.navigate('GestionEmpleados')}
            style={[styles.action, styles.secondaryAction]}
          >
            <View style={styles.actionContent}>
              <Ionicons color="#087E75" name="person-add-outline" size={20} />
              <Text style={[styles.actionText, styles.secondaryText]}>
                Gestionar empleados
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
