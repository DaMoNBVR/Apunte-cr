# 01. Arquitectura Técnica y Consumo Mínimo — ApunteCR

## Stack Tecnológico ($0 Cost)
- **Frontend Web / Móvil:** React Native + Expo (Web + Android/iOS) con TypeScript estricto.
- **Backend / Base de Datos:** Firebase Authentication + Cloud Firestore (Capa Spark / Blaze sin excedentes).
- **Entorno de Pruebas:** Firebase Local Emulator Suite (Auth Emulator + Firestore Emulator).
- **Moneda y Localización:** Colones Costarricenses (`CRC`, símbolo `₡`, enteros exactos), zona horaria `America/Costa_Rica` (`UTC-6`).

## Identidad Visual y Feedback
- El color base de marca es `#0C2C38`; el splash y el fondo de icono adaptativo comparten ese valor para evitar bordes visibles.
- Las pantallas usan `#EEF2F6` como fondo y tarjetas claras con borde `#D8E1EB`; `src/theme/colors.ts` centraliza los colores y degradados.
- Los CTA primarios usan un degradado esmeralda (`#0F766E` → `#0D9488`); Fiado usa ámbar (`#B45309` → `#D97706`) y el resumen mantiene su hero azul marino-teal.
- La navegación y la carga inicial usan fondo azul marino con texto claro; el logo completo del splash se reutiliza mientras se valida la sesión.
- `expo-linear-gradient` y `@expo/vector-icons` mantienen los componentes visuales compatibles con Android, iOS y Web.
- `react-native-toast-message` muestra confirmaciones y validaciones; `expo-haptics` aporta respuesta háptica en móvil y se omite en Web.

## Estructura de Directorios
- `.github/copilot-instructions.md`
- `firebase.json`
- `docs/` (01_ARQUITECTURA.md, 02_SEGURIDAD_Y_ROLES.md, 03_CONTRATOS_DATOS.md, 04_PLAN_DE_TAREAS.md)
- `firebase/` (firestore.rules, firestore.indexes.json)
- `src/config/firebase.ts`
- `src/context/AuthContext.tsx`
- `src/navigation/AppNavigator.tsx`
- `src/types/models.ts`
- `src/services/` (authService.ts, adminService.ts, clientesService.ts, movimientosService.ts)
- `src/utils/` (formatters.ts, validators.ts)
- `src/components/`
- `src/screens/`
- `tests/`

## Estrategia de Cero Excedentes en Firestore
1. **Caché Local Persistente:** En `src/config/firebase.ts`, Firestore se inicializa con `persistentLocalCache({ tabManager: persistentMultipleTabManager() })` únicamente cuando `Platform.OS === 'web'`, y configuración estándar en móvil nativo.
2. **Desnormalización Transaccional (`writeBatch`):**
   - **Venta de Contado (`venta_contado`):** Crea movimiento en `negocios/{negocioId}/movimientos/{movId}` + incrementa `totalVentasContado`, el método de pago (`totalEfectivo`/`totalSinpe`/`totalTarjeta`) y `cantidadTransacciones` en `resumenes_diarios/{YYYY-MM-DD}`.
   - **Venta a Crédito / Fiado (`venta_credito`):** Crea movimiento + incrementa `saldoActual` (+monto) y `ultimaActividad` en `clientes/{clienteId}` + incrementa `totalVentasCredito` y `cantidadTransacciones` en `resumenes_diarios/{YYYY-MM-DD}`.
   - **Abono a Cuenta (`abono`):** Crea movimiento + decrementa `saldoActual` (-monto) y `ultimaActividad` en `clientes/{clienteId}` + incrementa `totalAbonosRecibidos`, el método de pago (`totalEfectivo`/`totalSinpe`/`totalTarjeta`) y `cantidadTransacciones` en `resumenes_diarios/{YYYY-MM-DD}`.
