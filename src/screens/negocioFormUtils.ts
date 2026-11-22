import {
  fechaVencimientoPorPlan,
  timestampFinDia as obtenerTimestampFinDia,
} from '../utils/planes';
export { DURACION_PLAN_DIAS } from '../utils/planes';

const HORAS_UTC_CR = 6;

export function fechaPorDefecto(): string {
  const fechaBase = fechaBasePorDefecto();
  return new Date(
    fechaVencimientoPorPlan(fechaBase, 'mensual') -
      HORAS_UTC_CR * 60 * 60 * 1000,
  )
    .toISOString()
    .slice(0, 10);
}

export function fechaBasePorDefecto(): string {
  return new Date(Date.now() - HORAS_UTC_CR * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function timestampFinDia(fecha: string): number {
  return obtenerTimestampFinDia(fecha);
}
