# 03. Contratos de Datos (Fuente Única de Verdad)

Estos interfaces deben replicarse exactamente en `src/types/models.ts`. No inventar ni renombrar propiedades fuera de este contrato.

## 1. Colección Raíz: `usuarios_globales/{uid}`
- `uid: string`
- `email: string`
- `nombre: string`
- `negocioId: string | null` (null solo si es superadmin global)
- `rol: 'superadmin' | 'dueno' | 'cajero'`
- `activo: boolean`
- `creadoEn: number` (Timestamp en milisegundos Date.now())

## 2. Colección Raíz: `negocios/{negocioId}`
- `id: string`
- `nombreComercial: string`
- `tipoNegocio: 'soda' | 'pulperia' | 'licorera' | 'bazar' | 'otro'`
- `activo: boolean` (Kill-switch de suscripción)
- `cajerosPuedenGestionarClientes?: boolean` (opcional; por defecto `false`)
- `plan: 'prueba' | 'mensual' | 'anual'`
- `fechaVencimiento: number` (Timestamp ms)
- `creadoEn: number` (Timestamp ms)

## 3. Subcolección: `negocios/{negocioId}/clientes/{clienteId}`
- `id: string`
- `nombre: string`
- `telefono: string`
- `limiteCredito: number` (0 = sin límite explícito)
- `saldoActual: number` (Siempre >= 0. Desnormalizado.)
- `ultimaActividad: number` (Timestamp ms)
- `activo: boolean`

## 4. Subcolección: `negocios/{negocioId}/movimientos/{movimientoId}`
- `id: string`
- `tipo: 'venta_contado' | 'venta_credito' | 'abono'`
- `monto: number` (Entero positivo en colones CRC)
- `metodoPago: 'efectivo' | 'sinpe' | 'tarjeta' | 'credito'`
- `clienteId: string | null` (Obligatorio en 'venta_credito' y 'abono')
- `clienteNombre: string | null` (Desnormalizado)
- `detalle: string` (Ej: "2 Casados + 1 Fresco")
- `creadoPorUid: string`
- `creadoPorNombre: string`
- `fecha: number` (Timestamp ms)
- `fechaDia: string` (Formato "YYYY-MM-DD" en hora CR para agrupar)

## 5. Subcolección: `negocios/{negocioId}/resumenes_diarios/{YYYY-MM-DD}`
- `fechaDia: string` (ID del documento: "YYYY-MM-DD")
- `totalVentasContado: number`
- `totalVentasCredito: number`
- `totalAbonosRecibidos: number`
- `totalEfectivo: number`
- `totalSinpe: number`
- `totalTarjeta: number`
- `cantidadTransacciones: number`
