import { Text, View } from 'react-native';
import type { Movimiento } from '../types/models';
import {
  formatearColones,
  formatearFechaHoraMovimiento,
} from '../utils/formatters';
import styles from './DetalleClienteScreen.styles';

export default function MovimientoClienteItem({
  movimiento,
}: {
  movimiento: Movimiento;
}) {
  return (
    <View style={styles.movement}>
      <View style={{ flex: 1 }}>
        <Text style={styles.movementType}>
          {movimiento.tipo === 'abono'
            ? 'Abono'
            : movimiento.tipo === 'venta_credito'
              ? 'Venta a crédito'
              : 'Venta de contado'}
        </Text>
        <Text style={styles.movementDetail}>
          {movimiento.detalle || movimiento.metodoPago}
        </Text>
        <Text style={styles.movementDate}>
          {formatearFechaHoraMovimiento(movimiento.fecha)}
        </Text>
        <Text style={styles.movementDate}>
          Registrado por {movimiento.creadoPorNombre || 'usuario'}
        </Text>
      </View>
      <Text
        style={[
          styles.amount,
          movimiento.tipo === 'abono' ? styles.credit : styles.debit,
        ]}
      >
        {movimiento.tipo === 'abono' ? '-' : '+'}
        {formatearColones(movimiento.monto)}
      </Text>
    </View>
  );
}
