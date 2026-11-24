import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import {
  actualizarCliente,
  crearCliente,
  listarClientesActivos,
} from '../services/clientesService';
import type { Cliente } from '../types/models';
import { filtrarClientesPorBusqueda } from '../utils/clientSearch';
import { formatearColones } from '../utils/formatters';

const testIDs = {
  search: 'clients-search',
  create: 'clients-create',
  name: 'client-name',
  phone: 'client-phone',
  limit: 'client-credit-limit',
  save: 'client-save',
  cancel: 'client-cancel',
  detail: (id: string) => `client-detail-${id}`,
};

type Props = NativeStackScreenProps<
  {
    ClientesFiados: undefined;
    DetalleCliente: { clienteId: string };
  },
  'ClientesFiados'
>;

export default function ClientesScreen({ navigation }: Props) {
  const { usuario } = useAuth();
  const submittingRef = useRef(false);
  const negocioId = usuario?.negocioId ?? null;
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [limite, setLimite] = useState('');
  const filtrados = useMemo(
    () => filtrarClientesPorBusqueda(clientes, busqueda),
    [busqueda, clientes],
  );

  async function cargar() {
    if (!negocioId) return;
    setCargando(true);
    setError(null);
    try {
      setClientes(await listarClientesActivos(negocioId));
    } catch {
      setError('No se pudieron cargar los clientes.');
    } finally {
      setCargando(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      let vigente = true;
    if (!negocioId) {
      return () => {
        vigente = false;
      };
    }

    void (async () => {
      setCargando(true);
      setError(null);
      try {
        const resultado = await listarClientesActivos(negocioId);
        if (vigente) setClientes(resultado);
      } catch {
        if (vigente) setError('No se pudieron cargar los clientes.');
      } finally {
        if (vigente) setCargando(false);
      }
    })();

    return () => {
      vigente = false;
    };
    }, [negocioId]),
  );

  function abrirFormulario(cliente: Cliente | null = null) {
    setClienteEditando(cliente);
    setNombre(cliente?.nombre ?? '');
    setTelefono(cliente?.telefono ?? '');
    setLimite(cliente ? String(cliente.limiteCredito) : '0');
    setError(null);
    setModal(true);
  }

  async function guardar() {
    if (submittingRef.current) return;
    if (!negocioId) return;
    if (!nombre.trim() || !telefono.trim()) {
      setError('Complete nombre y teléfono.');
      return;
    }
    if (!/^\d{8}$/.test(telefono)) {
      setError('El teléfono debe tener exactamente 8 dígitos.');
      return;
    }
    if (!/^\d+$/.test(limite.trim())) {
      setError('El límite debe ser un entero en colones.');
      return;
    }
    const limiteCredito = Number(limite);
    if (!Number.isSafeInteger(limiteCredito)) {
      setError('El límite está fuera del rango permitido.');
      return;
    }
    submittingRef.current = true;
    setGuardando(true);
    try {
      if (clienteEditando) {
        await actualizarCliente(
          negocioId,
          clienteEditando.id,
          nombre,
          telefono,
          limiteCredito,
        );
      } else {
        await crearCliente(negocioId, nombre, telefono, limiteCredito);
      }
      setModal(false);
      await cargar();
    } catch (guardadoError: unknown) {
      setError(
        guardadoError instanceof Error
          ? guardadoError.message
          : 'No se pudo guardar el cliente.',
      );
    } finally {
      submittingRef.current = false;
      setGuardando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TextInput
          accessibilityLabel="Buscar cliente"
          onChangeText={setBusqueda}
          placeholder="Buscar por nombre"
          style={styles.search}
          testID={testIDs.search}
          value={busqueda}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => abrirFormulario()}
          style={styles.add}
          testID={testIDs.create}
        >
          <Text style={styles.addText}>Nuevo</Text>
        </Pressable>
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {cargando ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          data={filtrados}
          keyExtractor={(cliente) => cliente.id}
          ListEmptyComponent={<Text style={styles.empty}>No hay clientes.</Text>}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('DetalleCliente', { clienteId: item.id })
              }
              style={styles.card}
              testID={testIDs.detail(item.id)}
            >
              <View style={styles.cardRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.nombre}</Text>
                  <Text style={styles.phone}>{item.telefono}</Text>
                </View>
                <View
                  style={[
                    styles.debt,
                    item.saldoActual > 0 ? styles.debtActive : styles.debtClear,
                  ]}
                >
                  <Text style={styles.debtText}>
                    {item.saldoActual > 0
                      ? `Debe ${formatearColones(item.saldoActual)}`
                      : 'Al día'}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => abrirFormulario(item)}
                style={styles.edit}
              >
                <Text style={styles.editText}>Editar</Text>
              </Pressable>
            </Pressable>
          )}
        />
      )}
      <Modal
        animationType="slide"
        onRequestClose={() => setModal(false)}
        transparent
        visible={modal}
      >
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modal}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ flexGrow: 1 }}
            >
            <Text style={styles.modalTitle}>
              {clienteEditando ? 'Editar cliente' : 'Nuevo cliente'}
            </Text>
            <TextInput
              accessibilityLabel="Nombre del cliente"
              onChangeText={(value) => {
                setNombre(value);
                setError(null);
              }}
              placeholder="Nombre"
              style={styles.input}
              testID={testIDs.name}
              value={nombre}
            />
            <TextInput
              accessibilityLabel="Teléfono del cliente"
              keyboardType="number-pad"
              maxLength={8}
              onChangeText={(value) => {
                setTelefono(value.replace(/\D/g, '').slice(0, 8));
                setError(null);
              }}
              placeholder="Teléfono"
              style={styles.input}
              testID={testIDs.phone}
              value={telefono}
            />
            <TextInput
              accessibilityLabel="Límite de crédito"
              keyboardType="number-pad"
              onChangeText={setLimite}
              placeholder="Límite de crédito"
              style={styles.input}
              testID={testIDs.limit}
              value={limite}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={guardando}
                onPress={() => setModal(false)}
                style={styles.cancel}
                testID={testIDs.cancel}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={guardando}
                onPress={guardar}
                style={styles.save}
                testID={testIDs.save}
              >
                {guardando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Guardar</Text>
                )}
              </Pressable>
            </View>
              </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F3F6F8' },
  header: { flexDirection: 'row', gap: 10, padding: 16 },
  search: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  add: {
    minWidth: 72,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#087E75',
  },
  addText: { color: '#FFFFFF', fontWeight: '700' },
  loading: { marginTop: 32 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    marginBottom: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  name: { color: '#172B4D', fontSize: 17, fontWeight: '700' },
  phone: { marginTop: 3, color: '#627D98' },
  debt: { marginLeft: 8, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20 },
  debtActive: { backgroundColor: '#FFF1F0' },
  debtClear: { backgroundColor: '#E3F7F5' },
  debtText: { color: '#243B53', fontSize: 12, fontWeight: '700' },
  edit: { alignSelf: 'flex-start', marginTop: 10 },
  editText: { color: '#087E75', fontWeight: '700' },
  empty: { padding: 32, color: '#627D98', textAlign: 'center' },
  error: { marginHorizontal: 16, marginBottom: 10, color: '#B42318' },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(16,42,67,0.45)',
  },
  modal: {
    padding: 20,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  modalTitle: { marginBottom: 16, color: '#172B4D', fontSize: 20, fontWeight: '700' },
  input: {
    minHeight: 46,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  cancelText: { color: '#52606D', fontWeight: '700' },
  save: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#087E75',
  },
  saveText: { color: '#FFFFFF', fontWeight: '700' },
});
