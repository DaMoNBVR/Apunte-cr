import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Negocio, UsuarioGlobal } from '../types/models';
import { esRolAutorizado } from '../services/authService';

export type AuthSessionEvent =
  | { type: 'signed-out' }
  | { type: 'loading'; user: User }
  | { type: 'profile'; user: User; profile: UsuarioGlobal }
  | {
      type: 'ready';
      user: User;
      profile: UsuarioGlobal;
      business: Negocio | null;
    }
  | { type: 'invalid'; user: User; reason: string; message: string; error?: unknown };

export interface AuthSessionSubscription {
  clear: () => void;
  unsubscribe: () => void;
}

export function observeAuthSession(
  onEvent: (event: AuthSessionEvent) => void,
): AuthSessionSubscription {
  let generation = 0;
  let unsubscribeProfile: (() => void) | undefined;
  let unsubscribeBusiness: (() => void) | undefined;

  function clearListeners() {
    unsubscribeProfile?.();
    unsubscribeBusiness?.();
    unsubscribeProfile = undefined;
    unsubscribeBusiness = undefined;
  }

  function clear() {
    generation += 1;
    clearListeners();
  }

  const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
    const currentGeneration = ++generation;
    clearListeners();
    if (!user) {
      onEvent({ type: 'signed-out' });
      return;
    }

    onEvent({ type: 'loading', user });
    unsubscribeProfile = onSnapshot(
      doc(db, 'usuarios_globales', user.uid),
      (snapshot) => {
        if (currentGeneration !== generation) return;
        console.info(`[AuthContext] Lectura en tiempo real de usuarios_globales/${user.uid}`, {
          exists: snapshot.exists(),
          data: snapshot.exists() ? snapshot.data() : null,
        });

        if (!snapshot.exists()) {
          onEvent({
            type: 'invalid',
            user,
            reason: `No existe usuarios_globales/${user.uid}`,
            message: 'Esta cuenta no tiene acceso a ApunteCR. Contacte al administrador del comercio.',
          });
          return;
        }

        const profile = snapshot.data() as UsuarioGlobal;
        if (profile.activo !== true) {
          onEvent({
            type: 'invalid',
            user,
            reason: `usuarios_globales/${user.uid} tiene activo=${String(profile.activo)}`,
            message: 'Esta cuenta está desactivada. Contacte al administrador del comercio.',
          });
          return;
        }
        if (!esRolAutorizado(profile.rol)) {
          onEvent({
            type: 'invalid',
            user,
            reason: `usuarios_globales/${user.uid} tiene rol no permitido: ${String(profile.rol)}`,
            message: 'Esta cuenta no tiene un rol autorizado en ApunteCR.',
          });
          return;
        }

        onEvent({ type: 'profile', user, profile });
        if (profile.rol === 'superadmin') {
          onEvent({ type: 'ready', user, profile, business: null });
          return;
        }
        if (!profile.negocioId) {
          onEvent({
            type: 'invalid',
            user,
            reason: `usuarios_globales/${user.uid} tiene rol ${profile.rol} pero no tiene negocioId`,
            message: 'El perfil no está asociado a un negocio. Contacte al administrador.',
          });
          return;
        }

        unsubscribeBusiness?.();
        unsubscribeBusiness = onSnapshot(
          doc(db, 'negocios', profile.negocioId),
          (businessSnapshot) => {
            if (currentGeneration !== generation) return;
            if (!businessSnapshot.exists()) {
              onEvent({
                type: 'invalid',
                user,
                reason: `No existe negocios/${profile.negocioId}`,
                message: 'No se encontró el negocio asociado a esta cuenta. Contacte al administrador.',
              });
              return;
            }
            onEvent({
              type: 'ready',
              user,
              profile,
              business: businessSnapshot.data() as Negocio,
            });
          },
          (error: unknown) => {
            if (currentGeneration !== generation) return;
            onEvent({
              type: 'invalid',
              user,
              reason: `Falló la lectura de negocios/${profile.negocioId}`,
              message: 'No se pudo verificar el negocio. Revise su conexión e inténtelo de nuevo.',
              error,
            });
          },
        );
      },
      (error: unknown) => {
        if (currentGeneration !== generation) return;
        onEvent({
          type: 'invalid',
          user,
          reason: `Falló la lectura en tiempo real de usuarios_globales/${user.uid}`,
          message: 'No se pudo verificar el perfil. Revise su conexión e inténtelo de nuevo.',
          error,
        });
      },
    );
  });

  return {
    clear,
    unsubscribe: () => {
      clear();
      unsubscribeAuth();
    },
  };
}
