import type { Movimiento } from '../types/models';
import type { Opcion } from './SelectorOpciones';

type TipoOperacion = Movimiento['tipo'];
type MetodoPago = 'efectivo' | 'sinpe';

export const tiposOperacion: Opcion<TipoOperacion>[] = [
  { value: 'venta_contado', label: 'Contado', icon: 'cash-outline' },
  { value: 'venta_credito', label: 'Fiado', icon: 'book-outline' },
  { value: 'abono', label: 'Abono', icon: 'wallet-outline' },
];

export const metodosPago: Opcion<MetodoPago>[] = [
  { value: 'efectivo', label: 'Efectivo', icon: 'cash-outline' },
  { value: 'sinpe', label: 'SINPE', icon: 'phone-portrait-outline' },
];
