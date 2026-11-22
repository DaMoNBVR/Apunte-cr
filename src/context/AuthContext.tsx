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
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { esRolAutorizado, login, logout } from '../services/authService';
import type { Negocio, UsuarioGlobal } from '../types/models';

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
  iniciarSesion: (email: string, password: string) => Promise<UsuarioGlobal>;
  login: (email: string, password: string) => Promise<UsuarioGlobal>;
  cerrarSesion: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren): React.ReactNode {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [usuario, setUsuario] = useState<UsuarioGlobal | null>(null);
  const [negocio, setNegocio] = useState<Negocio | null>(null);
  const [loading, setLoading] = useState(true);
  const [ahora, setAhora] = useState(() => Date.now());
  const loginInProgressRef = useRef(false);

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
    let unsubscribePerfil: (() => void) | undefined;
    let unsubscribeNegocio: (() => void) | undefined;
    const rechazarPerfil = (motivo: string) => {
      console.warn(`[AuthContext] ${motivo}; se limpiará el perfil y se cerrará la sesión.`);
      setUsuario(null);
      setNegocio(null);
      setLoading(false);
      void logout().catch((error: unknown) => {
        console.error(`[AuthContext] No se pudo cerrar la sesión: ${motivo}.`, error);
      });
    };

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubscribePerfil?.();
      unsubscribeNegocio?.();
      unsubscribePerfil = undefined;
      unsubscribeNegocio = undefined;

      setFirebaseUser(currentUser);

      if (!currentUser) {
        setUsuario(null);
        setNegocio(null);
        setLoading(false);
        return;
      }

      setUsuario(null);
      setNegocio(null);
      if (!loginInProgressRef.current) setLoading(true);
      const usuarioRef = doc(db, 'usuarios_globales', currentUser.uid);
      unsubscribePerfil = onSnapshot(
        usuarioRef,
        (snapshot) => {
          console.info(`[AuthContext] Lectura en tiempo real de usuarios_globales/${currentUser.uid}`, {
            exists: snapshot.exists(),
            data: snapshot.exists() ? snapshot.data() : null,
          });
          if (!snapshot.exists()) {
            rechazarPerfil(`No existe usuarios_globales/${currentUser.uid}`);
            return;
          }

          const perfilActualizado = snapshot.data() as UsuarioGlobal;
          if (perfilActualizado.activo !== true) {
            rechazarPerfil(
              `usuarios_globales/${currentUser.uid} tiene activo=${String(perfilActualizado.activo)}`,
            );
            return;
          }

          if (!esRolAutorizado(perfilActualizado.rol)) {
            rechazarPerfil(
              `usuarios_globales/${currentUser.uid} tiene rol no permitido: ${String(perfilActualizado.rol)}`,
            );
            return;
          }

          if (loginInProgressRef.current) setLoading(true);
          setUsuario(perfilActualizado);
          unsubscribeNegocio?.();
          unsubscribeNegocio = undefined;

          if (perfilActualizado.rol === 'superadmin') {
            setNegocio(null);
            setLoading(false);
            return;
          }

          if (!perfilActualizado.negocioId) {
            rechazarPerfil(
              `usuarios_globales/${currentUser.uid} tiene rol ${perfilActualizado.rol} pero no tiene negocioId`,
            );
            return;
          }

          const negocioRef = doc(db, 'negocios', perfilActualizado.negocioId);
          unsubscribeNegocio = onSnapshot(
            negocioRef,
            (negocioSnapshot) => {
              setNegocio(
                negocioSnapshot.exists()
                  ? (negocioSnapshot.data() as Negocio)
                  : null,
              );
              setAhora(Date.now());
              setLoading(false);
            },
            (error) => {
              console.error(`[AuthContext] Falló la lectura de negocios/${perfilActualizado.negocioId}; el perfil verificado se conserva.`, error);
              setNegocio(null);
              setLoading(false);
            },
          );
        },
        (error) => {
          console.error(`[AuthContext] Falló la lectura en tiempo real de usuarios_globales/${currentUser.uid}; no se cerrará ni limpiará un perfil ya verificado.`, error);
          setLoading(false);
        },
      );
    });

    return () => {
      unsubscribePerfil?.();
      unsubscribeNegocio?.();
      unsubscribeAuth();
    };
  }, []);

  const iniciarSesion = useCallback(
    async (email: string, password: string): Promise<UsuarioGlobal> => {
      loginInProgressRef.current = true;
      try {
        const perfil = await login(email, password);
        setFirebaseUser(auth.currentUser);
        setUsuario(perfil);
        if (perfil.rol === 'superadmin') {
          setNegocio(null);
          setLoading(false);
        } else {
          setLoading(true);
        }
        return perfil;
      } finally {
        loginInProgressRef.current = false;
      }
    },
    [],
  );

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
      cerrarSesion: logout,
      logout,
    };
  }, [firebaseUser, usuario, negocio, loading, iniciarSesion, ahora]);

  return <AuthContext.Provider value={contexto}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return contexto;
}
