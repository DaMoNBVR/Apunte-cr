import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Cliente, ResumenDiario, UsuarioGlobal } from '../types/models';
import { obtenerFechaDia } from '../utils/formatters';

export interface DashboardDueno {
  resumen: ResumenDiario;
  totalPorCobrar: number;
}

function validarNegocioId(negocioId: string): void {
  if (!negocioId.trim()) {
    throw new Error('El negocioId es obligatorio.');
  }
}

export async function obtenerDashboardDueno(
  negocioId: string,
): Promise<DashboardDueno> {
  validarNegocioId(negocioId);
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debe iniciar sesión.');
  }

  const usuarioSnapshot = await getDoc(doc(db, 'usuarios_globales', uid));
  if (!usuarioSnapshot.exists()) {
    throw new Error('El perfil del usuario no existe.');
  }

  const usuario = usuarioSnapshot.data() as UsuarioGlobal;
  if (
    !usuario.activo ||
    usuario.rol !== 'dueno' ||
    usuario.negocioId !== negocioId
  ) {
    throw new Error('No tiene permisos para consultar este negocio.');
  }

  const negocioSnapshot = await getDoc(doc(db, 'negocios', negocioId));
  if (!negocioSnapshot.exists() || negocioSnapshot.data()?.activo !== true) {
    throw new Error('El negocio no está activo.');
  }

  const fechaDia = obtenerFechaDia();
  const [resumenSnapshot, clientesSnapshot] = await Promise.all([
    getDoc(doc(db, 'negocios', negocioId, 'resumenes_diarios', fechaDia)),
    getDocs(collection(db, 'negocios', negocioId, 'clientes')),
  ]);
  const resumen: ResumenDiario = resumenSnapshot.exists()
    ? (resumenSnapshot.data() as ResumenDiario)
    : {
        fechaDia,
        totalVentasContado: 0,
        totalVentasCredito: 0,
        totalAbonosRecibidos: 0,
        totalEfectivo: 0,
        totalSinpe: 0,
        totalTarjeta: 0,
        cantidadTransacciones: 0,
      };
  const totalPorCobrar = clientesSnapshot.docs.reduce(
    (total, clienteSnapshot) =>
      total + (clienteSnapshot.data() as Cliente).saldoActual,
    0,
  );

  return { resumen, totalPorCobrar };
}
