import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { formatearColones } from '../utils/formatters';
import styles from './DashboardDuenoScreen.styles';

type Props = {
  label: string;
  amount: number;
  icon: 'cash-outline' | 'book-outline' | 'wallet-outline';
  tone: 'cash' | 'credit' | 'payment';
};

export default function DashboardMetricCard({
  label,
  amount,
  icon,
  tone,
}: Props) {
  const toneStyle =
    tone === 'cash'
      ? styles.cashCard
      : tone === 'credit'
        ? styles.creditCard
        : styles.paymentCard;

  return (
    <View style={[styles.card, toneStyle]}>
      <View style={styles.metricLabel}>
        <Ionicons color="#087E75" name={icon} size={20} />
        <Text style={styles.label}>{label}</Text>
      </View>
      <Text style={styles.amount}>{formatearColones(amount)}</Text>
    </View>
  );
}
