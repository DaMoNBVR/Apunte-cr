import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { colors, gradients } from '../theme/colors';

export default function SuscripcionVencidaScreen() {
  const { negocio, cerrarSesion } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  async function handleLogout() {
    setError(null);
    setCerrandoSesion(true);
    try {
      await cerrarSesion();
    } catch {
      setError('No se pudo cerrar la sesión. Inténtelo de nuevo.');
    } finally {
      setCerrandoSesion(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.card}>
        <Text style={styles.title}>Suscripción vencida o suspendida</Text>
        <Text style={styles.message}>
          {negocio?.nombreComercial
            ? `El acceso a ${negocio.nombreComercial} está suspendido porque su suscripción venció o fue desactivada.`
            : 'El acceso a este comercio está suspendido porque su suscripción venció o fue desactivada.'}
        </Text>
        <Text style={styles.guidance}>
          Contacte al administrador del comercio para reactivar el acceso.
        </Text>

        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={cerrandoSesion}
          onPress={handleLogout}
          style={({ pressed }) => [
            styles.button,
            (pressed || cerrandoSesion) && styles.buttonDimmed,
          ]}
        >
          <LinearGradient colors={gradients.primary} style={styles.button}>
            <Text style={styles.buttonText}>
              {cerrandoSesion ? 'Cerrando sesión...' : 'Cerrar sesión'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.navy,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#8A2C0D',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    marginTop: 16,
    color: '#243B53',
    fontSize: 17,
    lineHeight: 25,
    textAlign: 'center',
  },
  guidance: {
    marginTop: 12,
    marginBottom: 24,
    color: '#52606D',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  error: {
    marginBottom: 16,
    color: '#B42318',
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  buttonDimmed: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
