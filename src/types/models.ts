export interface UsuarioGlobal {
  uid: string;
  email: string;
  nombre: string;
  negocioId: string | null;
  rol: 'superadmin' | 'dueno' | 'cajero';
  activo: boolean;
  creadoEn: number;
}

export interface Negocio {
  id: string;
  nombreComercial: string;
  tipoNegocio: 'soda' | 'pulperia' | 'licorera' | 'bazar' | 'otro';
  activo: boolean;
  cajerosPuedenGestionarClientes?: boolean;
  plan: 'prueba' | 'mensual' | 'anual';
  fechaVencimiento: number;
  creadoEn: number;
}

export interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  limiteCredito: number;
  saldoActual: number;
  ultimaActividad: number;
  activo: boolean;
}

export interface Movimiento {
  id: string;
  tipo: 'venta_contado' | 'venta_credito' | 'abono';
  monto: number;
  metodoPago: 'efectivo' | 'sinpe' | 'tarjeta' | 'credito';
  clienteId: string | null;
  clienteNombre: string | null;
  detalle: string;
  creadoPorUid: string;
  creadoPorNombre: string;
  fecha: number;
  fechaDia: string;
}

export interface ResumenDiario {
  fechaDia: string;
  totalVentasContado: number;
  totalVentasCredito: number;
  totalAbonosRecibidos: number;
  totalEfectivo: number;
  totalSinpe: number;
  totalTarjeta: number;
  cantidadTransacciones: number;
}
