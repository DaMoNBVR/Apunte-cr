import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { obtenerMensajeErrorLogin } from '../utils/authErrors';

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
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.brand}>ApunteCR</Text>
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
                styles.button,
                (pressed || enviando) && styles.buttonDimmed,
              ]}
              testID={testIDs.submit}
            >
              {enviando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Ingresar</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F6F8',
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  brand: {
    color: '#087E75',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  title: {
    marginTop: 16,
    color: '#172B4D',
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: '#52606D',
    fontSize: 16,
  },
  label: {
    marginBottom: 8,
    color: '#243B53',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    marginBottom: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#BCCCDC',
    borderRadius: 8,
    color: '#102A43',
    fontSize: 16,
  },
  error: {
    marginBottom: 16,
    color: '#B42318',
    fontSize: 14,
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    borderRadius: 8,
    backgroundColor: '#087E75',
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
