export function obtenerMensajeErrorLogin(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'No se pudo iniciar sesión. Inténtelo de nuevo.';
  }

  const codigo =
    'code' in error && typeof error.code === 'string' ? error.code : '';
  switch (codigo) {
    case 'auth/invalid-email':
      return 'Revise el formato del correo electrónico.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'El correo o la contraseña son incorrectos.';
    case 'auth/user-disabled':
      return 'Esta cuenta está desactivada. Contacte al administrador del comercio.';
    case 'auth/too-many-requests':
      return 'Se realizaron demasiados intentos. Espere un momento e inténtelo de nuevo.';
    case 'auth/network-request-failed':
      return 'No hay conexión. Revise su internet e inténtelo de nuevo.';
    default:
      if (error.message === 'El usuario no tiene un perfil autorizado.') {
        return 'Esta cuenta no tiene acceso a ApunteCR. Contacte al administrador del comercio.';
      }
      if (error.message === 'El usuario se encuentra inactivo.') {
        return 'Esta cuenta está desactivada. Contacte al administrador del comercio.';
      }
      return 'No se pudo iniciar sesión. Revise sus datos e inténtelo de nuevo.';
  }
}
