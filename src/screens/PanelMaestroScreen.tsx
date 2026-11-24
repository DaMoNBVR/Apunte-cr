import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  alternarActivoNegocio,
  listarNegocios,
} from '../services/adminService';
import type { Negocio } from '../types/models';
import CrearNegocioModal from './CrearNegocioModal';
import { styles } from './PanelMaestroScreen.styles';
import { gradients } from '../theme/colors';

const testIDs = {
  create: 'master-create-business',
  subscription: (id: string) => `business-subscription-${id}`,
};

export default function PanelMaestroScreen() {
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [negocioActualizando, setNegocioActualizando] = useState<string | null>(null);

  const cargar = useCallback(async (refrescar = false) => {
    if (refrescar) setRefrescando(true);
    setError(null);
    try {
      setNegocios(await listarNegocios());
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los negocios.');
    } finally {
      setCargando(false);
      if (refrescar) setRefrescando(false);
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
            <LinearGradient colors={gradients.primary} style={styles.addGradient}>
              <View style={styles.addContent}>
                <Ionicons color="#FFFFFF" name="business-outline" size={18} />
                <Text style={styles.addText}>Crear negocio</Text>
              </View>
            </LinearGradient>
          </Pressable>
        }
        ListHeaderComponent={
          <View>
            <View style={styles.headingRow}>
              <Image
                accessibilityLabel="Isotipo ApunteCR"
                source={require('../../assets/isotipo.png')}
                style={styles.logo}
              />
              <Text style={styles.heading}>Panel maestro</Text>
            </View>
            <Text style={styles.subtitle}>Administración de negocios y suscripciones</Text>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          </View>
        }
        refreshControl={
          <RefreshControl
            onRefresh={() => void cargar(true)}
            refreshing={refrescando}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.businessHeading}>
              <Ionicons color="#087E75" name="storefront-outline" size={22} />
              <Text style={styles.name}>{item.nombreComercial}</Text>
            </View>
            <Text style={styles.detail}>Plan {item.plan} · {item.tipoNegocio}</Text>
            <Text style={styles.detail}>
              Vence: {new Date(item.fechaVencimiento).toLocaleDateString('es-CR', {
                timeZone: 'America/Costa_Rica',
              })}
            </Text>
            <View
              style={[
                styles.statusBadge,
                item.activo ? styles.statusActive : styles.statusInactive,
              ]}
            >
              <Ionicons
                color={item.activo ? '#067647' : '#B42318'}
                name={item.activo ? 'checkmark-circle' : 'pause-circle'}
                size={16}
              />
              <Text style={styles.status}>
                {item.activo ? 'Suscripción activa' : 'Suscripción inactiva'}
              </Text>
            </View>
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
              <View style={styles.toggleContent}>
                <Ionicons
                  color="#FFFFFF"
                  name={item.activo ? 'ban-outline' : 'checkmark-circle-outline'}
                  size={18}
                />
                <Text style={styles.toggleText}>
                  {item.activo ? 'Desactivar suscripción' : 'Activar suscripción'}
                </Text>
              </View>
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
