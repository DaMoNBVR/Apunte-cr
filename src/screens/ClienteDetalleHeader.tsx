import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text, View } from 'react-native';
import type { Cliente } from '../types/models';
import { gradients } from '../theme/colors';
import { formatearColones } from '../utils/formatters';
import styles from './DetalleClienteScreen.styles';

interface Props {
  cliente: Cliente;
  error: string | null;
  onRecordatorio: () => void;
  onAbono: () => void;
}

export default function ClienteDetalleHeader({
  cliente,
  error,
  onRecordatorio,
  onAbono,
}: Props) {
  const cercaDelLimite =
    cliente.limiteCredito > 0 &&
    cliente.saldoActual >= cliente.limiteCredito * 0.8;
  const alDia = cliente.saldoActual <= 0;

  return (
    <>
      <View style={styles.summary}>
        <View style={styles.nameRow}>
          <Ionicons color="#087E75" name="person-circle-outline" size={28} />
          <Text style={styles.name}>{cliente.nombre}</Text>
        </View>
        <Text style={styles.phone}>{cliente.telefono}</Text>
        <View
          style={[
            styles.balanceBadge,
            alDia
              ? styles.balanceClear
              : cercaDelLimite
                ? styles.balanceNearLimit
                : styles.balanceDebt,
          ]}
        >
          <Ionicons
            color={alDia ? '#067647' : '#B42318'}
            name={alDia ? 'checkmark-circle' : 'alert-circle'}
            size={15}
          />
          <Text style={styles.balanceBadgeText}>
            {alDia ? 'Al día' : cercaDelLimite ? 'Cerca del límite' : 'Con deuda'}
          </Text>
        </View>
        <Text style={styles.balanceLabel}>Saldo pendiente</Text>
        <Text style={styles.balance}>{formatearColones(cliente.saldoActual)}</Text>
        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            disabled={alDia}
            onPress={onRecordatorio}
            style={[styles.button, styles.whatsapp, alDia && styles.disabled]}
          >
            <Text style={[styles.buttonText, alDia && styles.disabledText]}>
              Recordar por WhatsApp
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={alDia}
            onPress={onAbono}
            style={[styles.button, styles.abono, alDia && styles.disabled]}
          >
            {alDia ? (
              <Text style={[styles.buttonText, styles.disabledText]}>
                Registrar abono
              </Text>
            ) : (
              <LinearGradient
                colors={gradients.primary}
                style={styles.abonoGradient}
              >
                <Text style={styles.buttonText}>Registrar abono</Text>
              </LinearGradient>
            )}
          </Pressable>
        </View>
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Text style={styles.historyTitle}>Historial de movimientos</Text>
    </>
  );
}
