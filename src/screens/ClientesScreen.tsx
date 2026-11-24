import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { listarClientesActivos } from '../services/clientesService';
import type { Cliente } from '../types/models';
import { filtrarClientesPorBusqueda } from '../utils/clientSearch';
import ClienteFormModal from './ClienteFormModal';
import ClienteListaItem from './ClienteListaItem';
import styles from './ClientesScreen.styles';

const testIDs = {
  search: 'clients-search',
  create: 'clients-create',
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
  const negocioId = usuario?.negocioId ?? null;
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const solicitudRef = useRef(0);
  const [modal, setModal] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [limite, setLimite] = useState('0');
  const filtrados = useMemo(
    () => filtrarClientesPorBusqueda(clientes, busqueda),
    [busqueda, clientes],
  );

  const cargar = useCallback(async (refrescar = false) => {
    const solicitud = ++solicitudRef.current;
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
      setCargando(false);
      setRefrescando(false);
      return;
    }
    if (refrescar) setRefrescando(true);
    setError(null);
    try {
      const resultado = await listarClientesActivos(negocioId);
      if (solicitud === solicitudRef.current) setClientes(resultado);
    } catch {
      if (solicitud === solicitudRef.current) {
        setError('No se pudieron cargar los clientes.');
      }
    } finally {
      if (solicitud === solicitudRef.current) {
        setCargando(false);
        if (refrescar) setRefrescando(false);
      }
    }
  }, [negocioId]);

  useFocusEffect(
    useCallback(() => {
      setRefrescando(false);
      void cargar();
      return () => {
        solicitudRef.current += 1;
      };
    }, [cargar]),
  );

  function abrirFormulario(cliente: Cliente | null = null) {
    setClienteEditando(cliente);
    setNombre(cliente?.nombre ?? '');
    setTelefono(cliente?.telefono ?? '');
    setLimite(cliente ? String(cliente.limiteCredito) : '0');
    setError(null);
    setModal(true);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Ionicons color="#087E75" name="search-outline" size={20} />
        <TextInput
          accessibilityLabel="Buscar cliente"
          onChangeText={setBusqueda}
          placeholder="Buscar por nombre"
          placeholderTextColor={colors.placeholder}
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
          <Ionicons color="#FFFFFF" name="person-add-outline" size={17} />
          <Text style={styles.addText}>Nuevo</Text>
        </Pressable>
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={filtrados}
        keyExtractor={(cliente) => cliente.id}
        ListEmptyComponent={
          cargando ? (
            <ActivityIndicator style={styles.loading} />
          ) : (
            <Text style={styles.empty}>No hay clientes.</Text>
          )
        }
        refreshControl={
          <RefreshControl
            onRefresh={() => void cargar(true)}
            refreshing={refrescando}
          />
        }
        renderItem={({ item }) => (
          <ClienteListaItem
            cliente={item}
            onEdit={() => abrirFormulario(item)}
            onOpen={() =>
              navigation.navigate('DetalleCliente', { clienteId: item.id })
            }
          />
        )}
      />
      <ClienteFormModal
        cliente={clienteEditando}
        error={error}
        limite={limite}
        nombre={nombre}
        negocioId={negocioId}
        onErrorChange={setError}
        onLimiteChange={setLimite}
        onNombreChange={setNombre}
        onClose={() => setModal(false)}
        onSaved={cargar}
        onTelefonoChange={setTelefono}
        telefono={telefono}
        visible={modal}
      />
    </SafeAreaView>
  );
}
