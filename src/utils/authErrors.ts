export function obtenerMensajeErrorLogin(error: unknown): string {
  const codigo =
    error && typeof error === 'object' && 'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';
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
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta con ese correo electrónico.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    default:
      const message = error instanceof Error ? error.message : '';
      if (message === 'El usuario no tiene un perfil autorizado.') {
        return 'Esta cuenta no tiene acceso a ApunteCR. Contacte al administrador del comercio.';
      }
      if (message === 'El usuario se encuentra inactivo.') {
        return 'No se pudo iniciar sesión. Revise sus datos e inténtelo de nuevo.';
      }
      return 'No se pudo iniciar sesión. Revise sus datos e inténtelo de nuevo.';
  }
}
