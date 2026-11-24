import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Cliente } from '../types/models';
import { colors } from '../theme/colors';
import { filtrarClientesPorBusqueda } from '../utils/clientSearch';
import { formatearColones } from '../utils/formatters';
import styles from './SelectorCliente.styles';

const testIDs = {
  selector: 'payment-client-select',
  search: 'payment-client-search',
  option: (id: string) => `payment-client-option-${id}`,
};

type OperacionCliente = 'venta_credito' | 'abono';

interface SelectorClienteProps {
  clientes: Cliente[];
  operacion: OperacionCliente;
  seleccionado: Cliente | null;
  disabled: boolean;
  onSelect: (cliente: Cliente) => void;
}

export default function SelectorCliente({
  clientes,
  operacion,
  seleccionado,
  disabled,
  onSelect,
}: SelectorClienteProps) {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const elegibles = useMemo(
    () =>
      operacion === 'abono'
        ? clientes.filter((cliente) => cliente.saldoActual > 0)
        : clientes,
    [clientes, operacion],
  );
  const filtrados = filtrarClientesPorBusqueda(elegibles, busqueda);

  function seleccionar(cliente: Cliente) {
    onSelect(cliente);
    setModalAbierto(false);
    setBusqueda('');
  }

  const saldoLabel =
    operacion === 'abono'
      ? `Saldo pendiente: ${formatearColones(seleccionado?.saldoActual ?? 0)}`
      : seleccionado?.limiteCredito
        ? `Crédito disponible: ${formatearColones(
            Math.max(0, seleccionado.limiteCredito - seleccionado.saldoActual),
          )}`
        : 'Crédito sin límite establecido';

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Cliente</Text>
      <Pressable
        accessibilityRole="button"
        disabled={disabled || elegibles.length === 0}
        onPress={() => setModalAbierto(true)}
        style={[styles.select, (disabled || elegibles.length === 0) && styles.disabled]}
        testID={testIDs.selector}
      >
        <Text style={seleccionado ? styles.selectedText : styles.placeholder}>
          {seleccionado?.nombre ??
            (elegibles.length === 0
              ? operacion === 'abono'
                ? 'No hay clientes con saldo pendiente'
                : 'No hay clientes activos'
              : 'Seleccione un cliente')}
        </Text>
      </Pressable>
      {seleccionado ? <Text style={styles.balance}>{saldoLabel}</Text> : null}

      <Modal
        animationType="slide"
        onRequestClose={() => setModalAbierto(false)}
        transparent
        visible={modalAbierto}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccione un cliente</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setModalAbierto(false)}
              >
                <Text style={styles.close}>Cerrar</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Buscar cliente"
              autoCapitalize="words"
              onChangeText={setBusqueda}
              placeholder="Buscar por nombre"
              placeholderTextColor={colors.placeholder}
              style={styles.search}
              testID={testIDs.search}
              value={busqueda}
            />
            <FlatList
              data={filtrados}
              keyExtractor={(cliente) => cliente.id}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={styles.empty}>No hay clientes que coincidan.</Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => seleccionar(item)}
                  style={styles.customer}
                  testID={testIDs.option(item.id)}
                >
                  <Text style={styles.customerName}>{item.nombre}</Text>
                  <Text style={styles.customerBalance}>
                    Saldo: {formatearColones(item.saldoActual)}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

