import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { obtenerMensajeErrorLogin } from '../utils/authErrors';
import { colors, gradients } from '../theme/colors';
import styles from './LoginScreen.styles';

const testIDs = {
  email: 'login-email',
  password: 'login-password',
  submit: 'login-submit',
  error: 'login-error',
};

export default function LoginScreen() {
  const { iniciarSesion, errorSesion, correoIntentado, limpiarErrorSesion } = useAuth();
  const passwordInput = useRef<TextInputInstance>(null);
  const submittingRef = useRef(false);
  const [email, setEmail] = useState(correoIntentado ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleLogin() {
    if (submittingRef.current) return;
    limpiarErrorSesion();
    if (!email.trim()) {
      setError('Ingrese su correo electrónico.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Ingrese un correo electrónico válido.');
      return;
    }
    if (!password.trim()) {
      setError('Ingrese su contraseña.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setError(null);
    submittingRef.current = true;
    setEnviando(true);
    try {
      await iniciarSesion(email, password);
    } catch (loginError: unknown) {
      setError(obtenerMensajeErrorLogin(loginError));
    } finally {
      submittingRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <LinearGradient colors={gradients.login} style={styles.safeArea}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.card}>
              <View style={styles.brandCard}>
                <Image
                  accessibilityLabel="ApunteCR, libreta digital de fiados"
                  resizeMode="contain"
                  source={require('../../assets/logo-login.png')}
                  style={styles.brand}
                />
              </View>
              <Text style={styles.title}>Iniciar sesión</Text>
              <Text style={styles.subtitle}>
                Ingrese a la cuenta de su comercio.
              </Text>

              <Text style={styles.label}>Correo electrónico</Text>
              <TextInput
                accessibilityLabel="Correo electrónico"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={(value) => {
                  setEmail(value);
                  setError(null);
                  limpiarErrorSesion();
                }}
                onSubmitEditing={() => passwordInput.current?.focus()}
                placeholder="nombre@comercio.com"
                placeholderTextColor={colors.placeholder}
                returnKeyType="next"
                style={styles.input}
                testID={testIDs.email}
                value={email}
              />

              <Text style={styles.label}>Contraseña</Text>
              <TextInput
                accessibilityLabel="Contraseña"
                autoCapitalize="none"
                autoComplete="current-password"
                ref={passwordInput}
                onChangeText={(value) => {
                  setPassword(value);
                  setError(null);
                  limpiarErrorSesion();
                }}
                onSubmitEditing={handleLogin}
                placeholder="Ingrese su contraseña"
                placeholderTextColor={colors.placeholder}
                returnKeyType="go"
                secureTextEntry
                style={styles.input}
                testID={testIDs.password}
                value={password}
              />

              {(error ?? errorSesion) ? (
                <Text accessibilityRole="alert" style={styles.error} testID={testIDs.error}>
                  {error ?? errorSesion}
                </Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={enviando}
                onPress={handleLogin}
                style={({ pressed }) => [
                  (pressed || enviando) && styles.buttonDimmed,
                ]}
                testID={testIDs.submit}
              >
                <LinearGradient colors={gradients.primary} style={styles.button}>
                  {enviando ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>Ingresar</Text>
                  )}
                </LinearGradient>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}
