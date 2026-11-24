import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import {
  alternarActivoEmpleado,
  actualizarPermisoGestionClientes,
  listarEmpleados,
} from '../services/empleadosService';
import type { UsuarioGlobal } from '../types/models';
import CrearCajeroModal from './CrearCajeroModal';
import { styles } from './GestionEmpleadosScreen.styles';

const testIDs = {
  create: 'employees-create-cashier',
  permission: 'employees-manage-clients-permission',
  confirmDeactivate: 'employees-confirm-deactivate',
  toggle: (uid: string) => `employee-toggle-${uid}`,
};

export default function GestionEmpleadosScreen() {
  const { usuario, negocio } = useAuth();
  const submittingRef = useRef(false);
  const negocioId = usuario?.negocioId ?? null;
  const [empleados, setEmpleados] = useState<UsuarioGlobal[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [empleadoEnCambio, setEmpleadoEnCambio] = useState<string | null>(null);
  const [actualizandoPermiso, setActualizandoPermiso] = useState(false);
  const [empleadoPendiente, setEmpleadoPendiente] = useState<UsuarioGlobal | null>(null);

  const cargar = useCallback(async () => {
    if (!negocioId) {
      setError('No se pudo identificar el negocio de esta cuenta.');
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);
    try {
      setEmpleados(await listarEmpleados(negocioId));
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los empleados.');
    } finally {
      setCargando(false);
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
            <Text style={styles.addText}>Crear cajero</Text>
          </Pressable>
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>Empleados</Text>
            <Text style={styles.subtitle}>Cajeros de este negocio</Text>
            <View style={styles.permissionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.permissionLabel}>
                  Permitir a empleados crear y editar clientes
                </Text>
                <Text style={styles.permissionDescription}>
                  Los cajeros podrán registrar y modificar datos de clientes.
                </Text>
              </View>
              {actualizandoPermiso ? (
                <ActivityIndicator accessibilityLabel="Actualizando permiso" />
              ) : (
                <Switch
                  accessibilityLabel="Permitir a empleados crear y editar clientes"
                  disabled={!negocio || actualizandoPermiso}
                  onValueChange={(permitido) =>
                    void cambiarPermisoGestionClientes(permitido)
                  }
                  trackColor={{ false: '#BCCCDC', true: '#087E75' }}
                  testID={testIDs.permission}
                  value={negocio?.cajerosPuedenGestionarClientes === true}
                />
              )}
            </View>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          </View>
        }
        refreshControl={
          <RefreshControl onRefresh={() => void cargar()} refreshing={cargando} />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <View>
                <Text style={styles.employeeName}>{item.nombre}</Text>
                <Text style={styles.employeeEmail}>{item.email}</Text>
                <Text style={styles.status}>{item.activo ? 'Activo' : 'Inactivo'}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                disabled={empleadoEnCambio !== null}
                onPress={() => solicitarCambioEstado(item)}
                style={[
                  styles.toggle,
                  !item.activo && styles.toggleOff,
                  empleadoEnCambio === item.uid && styles.toggleDisabled,
                ]}
                testID={testIDs.toggle(item.uid)}
              >
                {empleadoEnCambio === item.uid ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.toggleText}>
                    {item.activo ? 'Desactivar' : 'Activar'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
      />
      <Modal
        animationType="fade"
        onRequestClose={() => setEmpleadoPendiente(null)}
        transparent
        visible={empleadoPendiente !== null}
      >
        <View style={styles.overlay}>
          <View style={styles.confirmModal}>
            <Text style={styles.modalTitle}>Desactivar cajero</Text>
            <Text style={styles.confirmText}>
              ¿Desea desactivar a {empleadoPendiente?.nombre}? Ya no podrá iniciar sesión.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setEmpleadoPendiente(null)}
                style={styles.cancel}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                testID={testIDs.confirmDeactivate}
                onPress={() => {
                  const empleado = empleadoPendiente;
                  setEmpleadoPendiente(null);
                  if (empleado) void cambiarEstado(empleado);
                }}
                style={styles.confirmButton}
              >
                <Text style={styles.saveText}>Desactivar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <CrearCajeroModal
        negocioId={negocioId}
        onClose={() => setModal(false)}
        onCreated={cargar}
        visible={modal}
      />
    </SafeAreaView>
  );
}
