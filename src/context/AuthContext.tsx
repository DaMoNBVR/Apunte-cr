import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import type { User } from 'firebase/auth';
import { login, logout } from '../services/authService';
import type { Negocio, UsuarioGlobal } from '../types/models';
import {
  observeAuthSession,
  type AuthSessionSubscription,
} from './authSessionListener';
import { obtenerMensajeErrorLogin } from '../utils/authErrors';

export interface AuthContextValue {
  firebaseUser: User | null;
  user: User | null;
  currentUser: User | null;
  usuario: UsuarioGlobal | null;
  perfil: UsuarioGlobal | null;
  negocio: Negocio | null;
  rol: UsuarioGlobal['rol'] | null;
  loading: boolean;
  isLoading: boolean;
  negocioActivo: boolean;
  isNegocioActivo: boolean;
  iniciarSesion: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  logout: () => Promise<void>;
  errorSesion: string | null;
  correoIntentado: string | null;
  limpiarErrorSesion: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren): React.ReactNode {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [usuario, setUsuario] = useState<UsuarioGlobal | null>(null);
  const [negocio, setNegocio] = useState<Negocio | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorSesion, setErrorSesion] = useState<string | null>(null);
  const [correoIntentado, setCorreoIntentado] = useState<string | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());
  const sessionSubscriptionRef = useRef<AuthSessionSubscription | null>(null);

  useEffect(() => {
    if (
      negocio?.activo !== true ||
      negocio.fechaVencimiento <= Date.now()
    ) {
      return;
    }

    const timeout = setTimeout(
      () => setAhora(Date.now()),
      Math.min(
        Math.max(1, negocio.fechaVencimiento - Date.now() + 1),
        2_147_483_647,
      ),
    );
    return () => clearTimeout(timeout);
  }, [negocio, ahora]);

  useEffect(() => {
    sessionSubscriptionRef.current = observeAuthSession((event) => {
      if (event.type === 'signed-out') {
        setFirebaseUser(null);
        setUsuario(null);
        setNegocio(null);
        setLoading(false);
        return;
      }

      if (event.type === 'loading') {
        setFirebaseUser(event.user);
        setUsuario(null);
        setNegocio(null);
        setLoading(true);
        return;
      }

      if (event.type === 'profile') {
        setFirebaseUser(event.user);
        setUsuario(event.profile);
        setNegocio(null);
        setLoading(true);
        return;
      }

      if (event.type === 'ready') {
        setFirebaseUser(event.user);
        setUsuario(event.profile);
        setNegocio(event.business);
        setAhora(Date.now());
        setErrorSesion(null);
        setCorreoIntentado(null);
        setLoading(false);
        return;
      }

      console.warn(`[AuthContext] ${event.reason}; se limpiará el perfil y se cerrará la sesión.`);
      if (event.error) console.error('[AuthContext] Falló la verificación de sesión.', event.error);
      sessionSubscriptionRef.current?.clear();
      setFirebaseUser(null);
      setUsuario(null);
      setNegocio(null);
      setErrorSesion(event.message);
      setLoading(false);
      void logout().catch((error: unknown) => {
        console.error(`[AuthContext] No se pudo cerrar la sesión: ${event.reason}.`, error);
      });
    });

    return () => {
      sessionSubscriptionRef.current?.unsubscribe();
      sessionSubscriptionRef.current = null;
    };
  }, []);

  const iniciarSesion = useCallback(
    async (email: string, password: string): Promise<void> => {
      setErrorSesion(null);
      setCorreoIntentado(email.trim());
      setFirebaseUser(null);
      setUsuario(null);
      setNegocio(null);
      setLoading(true);
      try {
        await login(email, password);
      } catch (error: unknown) {
        setErrorSesion(obtenerMensajeErrorLogin(error));
        setLoading(false);
        throw error;
      }
    },
    [],
  );

  const cerrarSesion = useCallback(async (): Promise<void> => {
    sessionSubscriptionRef.current?.clear();
    setFirebaseUser(null);
    setUsuario(null);
    setNegocio(null);
    setErrorSesion(null);
    setCorreoIntentado(null);
    setAhora(Date.now());
    setLoading(true);
    try {
      await logout();
    } catch (error: unknown) {
      setLoading(false);
      throw error;
    }
  }, []);

  const limpiarErrorSesion = useCallback(() => {
    setErrorSesion(null);
    setCorreoIntentado(null);
  }, []);

  const contexto = useMemo<AuthContextValue>(() => {
    const negocioActivo =
      usuario?.rol === 'superadmin'
        ? usuario.activo
        : negocio?.activo === true &&
          negocio.fechaVencimiento >= ahora;

    return {
      firebaseUser,
      user: firebaseUser,
      currentUser: firebaseUser,
      usuario,
      perfil: usuario,
      negocio,
      rol: usuario?.rol ?? null,
      loading,
      isLoading: loading,
      negocioActivo,
      isNegocioActivo: negocioActivo,
      iniciarSesion,
      login: iniciarSesion,
      cerrarSesion,
      logout: cerrarSesion,
      errorSesion,
      correoIntentado,
      limpiarErrorSesion,
    };
  }, [firebaseUser, usuario, negocio, loading, iniciarSesion, cerrarSesion, limpiarErrorSesion, errorSesion, correoIntentado, ahora]);

  return <AuthContext.Provider value={contexto}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return contexto;
}
