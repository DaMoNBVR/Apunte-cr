import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import type { Cliente } from '../types/models';
import { formatearColones } from '../utils/formatters';
import styles from './ClientesScreen.styles';

interface Props {
  cliente: Cliente;
  onOpen: () => void;
  onEdit: () => void;
}

export default function ClienteListaItem({ cliente, onOpen, onEdit }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={styles.card}
      testID={`client-detail-${cliente.id}`}
    >
      <View style={styles.cardRow}>
        <Ionicons
          color="#087E75"
          name="person-circle-outline"
          size={28}
          style={styles.clientIcon}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{cliente.nombre}</Text>
          <Text style={styles.phone}>{cliente.telefono}</Text>
          {cliente.limiteCredito > 0 &&
          cliente.saldoActual >= cliente.limiteCredito * 0.8 ? (
            <View style={styles.limitBadge}>
              <Ionicons color="#B54708" name="warning-outline" size={13} />
              <Text style={styles.limitText}>Cerca del límite</Text>
            </View>
          ) : null}
        </View>
        <View
          style={[
            styles.debt,
            cliente.saldoActual > 0 ? styles.debtActive : styles.debtClear,
          ]}
        >
          <Text style={styles.debtText}>
            {cliente.saldoActual > 0
              ? `Debe ${formatearColones(cliente.saldoActual)}`
              : 'Al día'}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onEdit}
        style={styles.edit}
      >
        <Text style={styles.editText}>Editar</Text>
      </Pressable>
    </Pressable>
  );
}
