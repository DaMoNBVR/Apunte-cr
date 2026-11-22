import type { Negocio } from '../types/models';

type PlanNegocio = Negocio['plan'];

export const DURACION_PLAN_DIAS: Readonly<Record<PlanNegocio, number>> = {
  prueba: 7,
  mensual: 30,
  anual: 365,
};

export function timestampFinDia(fecha: string): number {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!partes) {
    throw new Error('Ingrese la fecha de vencimiento con formato AAAA-MM-DD.');
  }
  const [, anio, mes, dia] = partes;
  const fechaUTC = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia)));
  if (
    fechaUTC.getUTCFullYear() !== Number(anio) ||
    fechaUTC.getUTCMonth() !== Number(mes) - 1 ||
    fechaUTC.getUTCDate() !== Number(dia)
  ) {
    throw new Error('La fecha de vencimiento no es válida.');
  }

  return Date.parse(`${fecha}T23:59:59.999-06:00`);
}

export function fechaVencimientoPorPlan(
  fechaBase: string,
  plan: PlanNegocio,
): number {
  timestampFinDia(fechaBase);
  const [anio, mes, dia] = fechaBase.split('-').map(Number);
  const fechaVencimiento = new Date(Date.UTC(anio, mes - 1, dia));
  fechaVencimiento.setUTCDate(
    fechaVencimiento.getUTCDate() + DURACION_PLAN_DIAS[plan],
  );
  return timestampFinDia(fechaVencimiento.toISOString().slice(0, 10));
}
