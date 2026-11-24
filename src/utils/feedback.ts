import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';

function notificar(
  type: 'success' | 'error' | 'info',
  title: string,
  message: string,
  haptic: Haptics.NotificationFeedbackType,
) {
  Toast.show({ type, text1: title, text2: message });

  if (Platform.OS !== 'web') {
    void Haptics.notificationAsync(haptic).catch((error: unknown) => {
      console.warn('[feedback] No se pudo emitir la respuesta háptica.', error);
    });
  }
}

export function mostrarConfirmacion(title: string, message: string): void {
  notificar(
    'success',
    title,
    message,
    Haptics.NotificationFeedbackType.Success,
  );
}

export function mostrarAlertaValidacion(message: string): void {
  notificar(
    'info',
    'Revise los datos',
    message,
    Haptics.NotificationFeedbackType.Warning,
  );
}

export function mostrarError(message: string): void {
  notificar(
    'error',
    'No se pudo completar',
    message,
    Haptics.NotificationFeedbackType.Error,
  );
}
