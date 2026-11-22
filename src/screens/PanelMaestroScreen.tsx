import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  alternarActivoNegocio,
  listarNegocios,
} from '../services/adminService';
import type { Negocio } from '../types/models';
import CrearNegocioModal from './CrearNegocioModal';
import { styles } from './PanelMaestroScreen.styles';

const testIDs = {
  create: 'master-create-business',
  subscription: (id: string) => `business-subscription-${id}`,
};

export default function PanelMaestroScreen() {
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [negocioActualizando, setNegocioActualizando] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setNegocios(await listarNegocios());
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los negocios.');
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function cambiarSuscripcion(negocio: Negocio) {
    setError(null);
    setNegocioActualizando(negocio.id);
    try {
      await alternarActivoNegocio(negocio.id, !negocio.activo);
      await cargar();
    } catch (changeError: unknown) {
      setError(changeError instanceof Error ? changeError.message : 'No se pudo cambiar la suscripción.');
    } finally {
      setNegocioActualizando(null);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        contentContainerStyle={styles.content}
        data={negocios}
        keyExtractor={(negocio) => negocio.id}
        ListEmptyComponent={
          cargando ? (
            <ActivityIndicator accessibilityLabel="Cargando negocios" style={styles.loading} />
          ) : error ? undefined : (
            <Text style={styles.empty}>Aún no hay negocios registrados.</Text>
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
            <Text style={styles.addText}>Crear negocio</Text>
          </Pressable>
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>Panel maestro</Text>
            <Text style={styles.subtitle}>Administración de negocios y suscripciones</Text>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          </View>
        }
        refreshControl={
          <RefreshControl onRefresh={() => void cargar()} refreshing={cargando} />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.nombreComercial}</Text>
            <Text style={styles.detail}>Plan {item.plan} · {item.tipoNegocio}</Text>
            <Text style={styles.detail}>
              Vence: {new Date(item.fechaVencimiento).toLocaleDateString('es-CR', {
                timeZone: 'America/Costa_Rica',
              })}
            </Text>
            <Text style={styles.status}>
              {item.activo ? 'Suscripción activa' : 'Suscripción inactiva'}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={negocioActualizando === item.id}
              onPress={() => void cambiarSuscripcion(item)}
              style={[
                styles.toggle,
                !item.activo && styles.toggleOn,
                negocioActualizando === item.id && styles.toggleDisabled,
              ]}
              testID={testIDs.subscription(item.id)}
            >
              <Text style={styles.toggleText}>
                {item.activo ? 'Desactivar suscripción' : 'Activar suscripción'}
              </Text>
            </Pressable>
          </View>
        )}
      />
      <CrearNegocioModal
        onClose={() => setModal(false)}
        onCreated={cargar}
        visible={modal}
      />
    </SafeAreaView>
  );
}
