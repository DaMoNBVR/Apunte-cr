import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../theme/colors';
import {
  alternarActivoEmpleado,
  actualizarPermisoGestionClientes,
  listarEmpleados,
} from '../services/empleadosService';
import type { UsuarioGlobal } from '../types/models';
import CrearCajeroModal from './CrearCajeroModal';
import { styles } from './GestionEmpleadosScreen.styles';
import ConfirmarDesactivacionModal from './ConfirmarDesactivacionModal';
import EmpleadoListaItem from './EmpleadoListaItem';
import EmpleadosHeader from './EmpleadosHeader';

const testIDs = { create: 'employees-create-cashier' };

export default function GestionEmpleadosScreen() {
  const { usuario, negocio } = useAuth();
  const submittingRef = useRef(false);
  const negocioId = usuario?.negocioId ?? null;
  const [empleados, setEmpleados] = useState<UsuarioGlobal[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [empleadoEnCambio, setEmpleadoEnCambio] = useState<string | null>(null);
  const [actualizandoPermiso, setActualizandoPermiso] = useState(false);
  const [empleadoPendiente, setEmpleadoPendiente] = useState<UsuarioGlobal | null>(null);

  const cargar = useCallback(async (refrescar = false) => {
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
      setCargando(false);
      return;
    }

    if (refrescar) setRefrescando(true);
    setError(null);
    try {
      setEmpleados(await listarEmpleados(negocioId));
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los empleados.');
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

  async function cambiarEstado(empleado: UsuarioGlobal) {
    if (submittingRef.current) return;
    if (!negocioId) return;
    setError(null);
    submittingRef.current = true;
    setEmpleadoEnCambio(empleado.uid);
    try {
      await alternarActivoEmpleado(negocioId, empleado.uid, !empleado.activo);
      await cargar();
    } catch (changeError: unknown) {
      setError(changeError instanceof Error ? changeError.message : 'No se pudo cambiar el estado del empleado.');
    } finally {
      submittingRef.current = false;
      setEmpleadoEnCambio(null);
    }
  }

  function solicitarCambioEstado(empleado: UsuarioGlobal) {
    if (!empleado.activo) {
      void cambiarEstado(empleado);
      return;
    }
    setEmpleadoPendiente(empleado);
  }

  async function cambiarPermisoGestionClientes(permitido: boolean) {
    if (submittingRef.current) return;
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
      return;
    }

    submittingRef.current = true;
    setActualizandoPermiso(true);
    setError(null);
    try {
      await actualizarPermisoGestionClientes(negocioId, permitido);
    } catch (permissionError: unknown) {
      setError(
        permissionError instanceof Error
          ? permissionError.message
          : 'No se pudo actualizar el permiso de gestión de clientes.',
      );
    } finally {
      submittingRef.current = false;
      setActualizandoPermiso(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        contentContainerStyle={styles.content}
        data={empleados}
        keyExtractor={(empleado) => empleado.uid}
        ListEmptyComponent={
          cargando ? (
            <ActivityIndicator accessibilityLabel="Cargando empleados" style={styles.loading} />
          ) : error ? undefined : (
            <Text style={styles.empty}>Aún no hay cajeros.</Text>
          )
        }
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setModal(true);
            }}
            style={styles.add}
            testID={testIDs.create}
          >
            <LinearGradient colors={gradients.primary} style={styles.addGradient}>
              <Text style={styles.addText}>Crear cajero</Text>
            </LinearGradient>
          </Pressable>
        }
        ListHeaderComponent={
          <EmpleadosHeader
            actualizandoPermiso={actualizandoPermiso}
            error={error}
            negocio={negocio}
            onPermissionChange={(permitido) =>
              void cambiarPermisoGestionClientes(permitido)
            }
          />
        }
        refreshControl={
          <RefreshControl
            onRefresh={() => void cargar(true)}
            refreshing={refrescando}
          />
        }
        renderItem={({ item }) => (
          <EmpleadoListaItem
            empleado={item}
            ocupado={empleadoEnCambio !== null}
            onToggle={() => solicitarCambioEstado(item)}
          />
        )}
      />
      <ConfirmarDesactivacionModal
        empleado={empleadoPendiente}
        onCancel={() => setEmpleadoPendiente(null)}
        onConfirm={() => {
          const empleado = empleadoPendiente;
          setEmpleadoPendiente(null);
          if (empleado) void cambiarEstado(empleado);
        }}
      />
      <CrearCajeroModal
        negocioId={negocioId}
        onClose={() => setModal(false)}
        onCreated={cargar}
        visible={modal}
      />
    </SafeAreaView>
  );
}
