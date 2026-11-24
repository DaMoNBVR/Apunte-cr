import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import SelectorCliente from './SelectorCliente';
import SelectorOpciones from './SelectorOpciones';
import type { Cliente, Movimiento } from '../types/models';
import { metodosPago, tiposOperacion } from './cobroRapidoOpciones';
import { formatearColones } from '../utils/formatters';
import { colors, gradients } from '../theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import styles from './CobroRapidoForm.styles';

const testIDs = {
  amount: 'payment-amount',
  operation: 'payment-operation',
  method: 'payment-method',
  retry: 'payment-retry',
  submit: 'payment-submit',
};

type TipoOperacion = Movimiento['tipo'];
type MetodoPago = 'efectivo' | 'sinpe';

interface CobroRapidoFormProps {
  clientes: Cliente[];
  cliente: Cliente | null;
  tipo: TipoOperacion;
  metodoPago: MetodoPago;
  monto: string;
  cargandoClientes: boolean;
  errorClientes: string | null;
  error: string | null;
  exito: string | null;
  enviando: boolean;
  onTipoChange: (tipo: TipoOperacion) => void;
  onMetodoPagoChange: (metodo: MetodoPago) => void;
  onMontoChange: (monto: string) => void;
  onClienteChange: (cliente: Cliente) => void;
  onRetry: () => void;
  onSubmit: () => void;
  onManageClients?: () => void;
}

export default function CobroRapidoForm({
  clientes,
  cliente,
  tipo,
  metodoPago,
  monto,
  cargandoClientes,
  errorClientes,
  error,
  exito,
  enviando,
  onTipoChange,
  onMetodoPagoChange,
  onMontoChange,
  onClienteChange,
  onRetry,
  onSubmit,
  onManageClients,
}: CobroRapidoFormProps) {
  const tipoCliente = tipo === 'venta_credito' || tipo === 'abono' ? tipo : null;
  const bloqueadoPorClientes =
    tipoCliente !== null && (cargandoClientes || Boolean(errorClientes));
  const montoNumerico = Number(monto);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Image
            accessibilityLabel="Isotipo ApunteCR"
            source={require('../../assets/isotipo.png')}
            style={styles.logo}
          />
          <Text style={styles.title}>Cobro rápido</Text>
        </View>
        <Text style={styles.subtitle}>Registre una venta o reciba un abono.</Text>
        {onManageClients ? (
          <Pressable
            accessibilityRole="button"
            onPress={onManageClients}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Clientes y fiados</Text>
          </Pressable>
        ) : null}

        <SelectorOpciones
          disabled={enviando}
          label="Tipo de operación"
          onChange={onTipoChange}
          opciones={tiposOperacion}
          testID={testIDs.operation}
          valor={tipo}
        />

        {tipoCliente ? (
          cargandoClientes ? (
            <ActivityIndicator
              accessibilityLabel="Cargando clientes"
              style={styles.loader}
            />
          ) : errorClientes ? (
            <View style={styles.loadError}>
              <Text style={styles.error}>{errorClientes}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={onRetry}
                testID={testIDs.retry}
              >
                <Text style={styles.retry}>Reintentar</Text>
              </Pressable>
            </View>
          ) : (
            <SelectorCliente
              clientes={clientes}
              disabled={enviando}
              onSelect={onClienteChange}
              operacion={tipoCliente}
              seleccionado={cliente}
            />
          )
        ) : null}

        <Text style={styles.label}>Monto en colones</Text>
        <View style={styles.amountInput}>
          <Text style={styles.currency}>₡</Text>
          <TextInput
            accessibilityLabel="Monto en colones"
            editable={!enviando}
            keyboardType="number-pad"
            onChangeText={onMontoChange}
            placeholder="0"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            testID={testIDs.amount}
            value={monto}
          />
        </View>
        {monto && /^\d+$/.test(monto) && Number.isSafeInteger(montoNumerico) ? (
          <Text style={styles.amountPreview}>
            {formatearColones(montoNumerico)}
          </Text>
        ) : null}

        {tipo !== 'venta_credito' ? (
          <SelectorOpciones
            disabled={enviando}
            label="Método de pago"
            onChange={onMetodoPagoChange}
            opciones={metodosPago}
            testID={testIDs.method}
            valor={metodoPago}
          />
        ) : null}

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {exito ? <Text accessibilityRole="alert" style={styles.success}>{exito}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={enviando || bloqueadoPorClientes}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.button,
            (pressed || enviando || bloqueadoPorClientes) && styles.buttonDimmed,
          ]}
          testID={testIDs.submit}
        >
          <LinearGradient
            colors={tipo === 'venta_credito' ? gradients.amber : gradients.primary}
            style={styles.buttonGradient}
          >
            {enviando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {tipo === 'venta_contado'
                  ? 'Registrar venta'
                  : tipo === 'venta_credito'
                    ? 'Registrar fiado'
                    : 'Registrar abono'}
              </Text>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </ScrollView>
  );
}
