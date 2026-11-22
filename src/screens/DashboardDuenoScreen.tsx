import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import {
  obtenerDashboardDueno,
  type DashboardDueno,
} from '../services/dashboardService';
import { formatearColones } from '../utils/formatters';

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
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);
    setDashboard(null);
    try {
      setDashboard(await obtenerDashboardDueno(negocioId));
    } catch {
      setError('No se pudo cargar el resumen. Revise su conexión e inténtelo de nuevo.');
    } finally {
      setCargando(false);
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
          <RefreshControl onRefresh={() => void cargar()} refreshing={cargando} />
        }
      >
        <Text style={styles.heading}>Resumen de hoy</Text>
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
            <MetricCard
              label="Ventas de contado"
              amount={dashboard.resumen.totalVentasContado}
            />
            <MetricCard
              label="Ventas a crédito"
              amount={dashboard.resumen.totalVentasCredito}
            />
            <MetricCard
              label="Abonos recibidos"
              amount={dashboard.resumen.totalAbonosRecibidos}
            />
            <MetricCard
              label="Total por cobrar en la calle"
              amount={dashboard.totalPorCobrar}
              prominent
            />
          </>
        ) : null}
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('CobroRapido')}
            style={styles.action}
          >
            <Text style={styles.actionText}>Registrar operación</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('ClientesFiados')}
            style={[styles.action, styles.secondaryAction]}
          >
            <Text style={[styles.actionText, styles.secondaryText]}>
              Clientes y fiados
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('GestionEmpleados')}
            style={[styles.action, styles.secondaryAction]}
          >
            <Text style={[styles.actionText, styles.secondaryText]}>
              Gestionar empleados
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricCard({
  label,
  amount,
  prominent = false,
}: {
  label: string;
  amount: number;
  prominent?: boolean;
}) {
  return (
    <View style={[styles.card, prominent && styles.prominentCard]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.amount, prominent && styles.prominentAmount]}>
        {formatearColones(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F3F6F8' },
  content: { padding: 16, paddingBottom: 28 },
  heading: { color: '#172B4D', fontSize: 24, fontWeight: '800' },
  date: { marginTop: 4, marginBottom: 16, color: '#627D98' },
  loading: { marginTop: 24 },
  card: {
    marginBottom: 10,
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  prominentCard: { backgroundColor: '#E3F7F5' },
  label: { color: '#52606D', fontSize: 14, fontWeight: '600' },
  amount: { marginTop: 6, color: '#172B4D', fontSize: 23, fontWeight: '800' },
  prominentAmount: { color: '#087E75', fontSize: 28 },
  error: { marginBottom: 8, color: '#B42318' },
  retry: { marginBottom: 12, color: '#087E75', fontWeight: '700' },
  actions: { gap: 10, marginTop: 8 },
  action: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: '#087E75',
  },
  secondaryAction: { borderWidth: 1, borderColor: '#087E75', backgroundColor: '#FFFFFF' },
  actionText: { color: '#FFFFFF', fontWeight: '700' },
  secondaryText: { color: '#087E75' },
});
