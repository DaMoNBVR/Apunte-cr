# 04. Plan de Ejecución por Fases — ApunteCR

> **Instrucción para el Agente:** Ejecuta UNA tarea a la vez. Al finalizarla y verificar que `npx tsc --noEmit` pasa sin errores, cambia `[ ]` por `[x]` y actualiza la sección "Bitácora de Estado".

## Fase 1: Cimientos y Entorno Local ($0)
- [x] **T1.1:** Inicializar proyecto Expo con plantilla TypeScript limpia y verificar `"strict": true` en `tsconfig.json`.
- [x] **T1.2:** Crear estructura de carpetas (`firebase/`, `src/config/`, `src/context/`, `src/types/`, `src/services/`, `src/utils/`, `src/components/`, `src/screens/`, `src/navigation/`, `tests/`).
- [x] **T1.3:** Crear `firebase.json` en la raíz (apuntando a `firebase/firestore.rules` y `firebase/firestore.indexes.json`) y configurar Firebase Local Emulator Suite (Auth puerto 9099, Firestore puerto 8080).
- [x] **T1.4:** Crear `src/types/models.ts` exactamente según `docs/03_CONTRATOS_DATOS.md`.

## Fase 2: Configuración Firebase, Utilidades y Capa de Servicios
- [x] **T2.1:** Implementar `src/config/firebase.ts` con conexión automática a Emuladores en `__DEV__` y `persistentLocalCache` condicional para `Platform.OS === 'web'`.
- [x] **T2.2:** Implementar `src/utils/formatters.ts` (formato `₡`, fecha `YYYY-MM-DD` en zona `America/Costa_Rica`) y `src/utils/validators.ts` (validación de abonos y límites).
- [x] **T2.3:** Implementar `src/services/authService.ts` (login, logout, lectura de `usuarios_globales` y creación de cajeros mediante app secundaria).
- [x] **T2.4:** Implementar `src/services/clientesService.ts` (crear cliente, listar activos, actualizar límite de crédito).
- [x] **T2.5:** Implementar `src/services/movimientosService.ts` usando `writeBatch` atómico para `venta_contado`, `venta_credito` y `abono` (actualizando saldo de cliente y `resumenes_diarios`).
- [x] **T2.6:** Implementar `src/services/adminService.ts` (funciones SuperAdmin: crear negocio + dueño inicial, alternar `activo: true/false`).

## Fase 3: Pruebas de Seguridad y Lógica en Emulator Suite
- [x] **T3.1:** Crear `tests/security.test.ts` usando `@firebase/rules-unit-testing` y validar: aislamiento entre `negocioA` y `negocioB`, bloqueo de `cajero` al borrar movimientos, bloqueo cuando `negocio.activo == false` y prohibición de saldos negativos.
- [x] **T3.2:** Ejecutar suite de pruebas en local contra el Emulador y confirmar 100% de tests aprobados.

## Fase 4: Contexto de Sesión, Navegación e Interfaz de Usuario (UI)
- [x] **T4.1:** Implementar `src/context/AuthContext.tsx` (manejo de sesión, rol y detección de `negocio.activo == false`).
- [x] **T4.2:** Configurar navegación protegida por rol en `src/navigation/AppNavigator.tsx` (separando rutas públicas, Cajero, Dueño y SuperAdmin).
- [x] **T4.3:** Construir pantallas de autenticación (`LoginScreen` y `SuscripcionVencidaScreen`).
- [x] **T4.4:** Construir pantalla principal `CobroRapidoScreen` (registro en 3 toques: monto, tipo contado/crédito, método SINPE/efectivo).
- [x] **T4.5:** Construir `ClientesFiadosScreen` y modal de abono rápido + comprobante compartible por WhatsApp.
- [x] **T4.6:** Construir `DashboardDuenoScreen` con métricas del día y total por cobrar (solo rol `dueno`).
- [x] **T4.7:** Construir `GestionEmpleadosScreen` (solo rol `dueno`).
- [x] **T4.8:** Construir `PanelMaestroScreen` (solo rol `superadmin`).
- [x] **T4.9:** Corregir el flujo de sesión y validar perfiles activos con roles autorizados.
- [x] **T4.10:** Persistir la sesión nativa con AsyncStorage y permitir cerrar sesión desde la navegación de cada rol.
- [x] **T4.11:** Agregar protección síncrona anti-doble envío en formularios y un permiso configurable para que cajeros creen y editen clientes.
- [x] **T4.12:** Usar confirmación y alertas compatibles con web y móvil al cerrar sesión.

## Bitácora de Estado (Actualizar tras cada tarea)
- **Estado actual:** Fases 1, 2, 3 y 4 completadas; T4.1 a T4.12 completadas.
- **Último archivo tocado:** `src/navigation/AppNavigator.tsx`
- **T2.2:** Completada. Se agregaron formatos de colones enteros y fecha del día en zona `America/Costa_Rica`, más validaciones de abonos y límites de crédito.
- **T2.3:** Completada. Se implementó autenticación, lectura de perfiles globales y creación de cajeros con instancia secundaria de Firebase Auth.
- **T2.4:** Completada. Se implementó la gestión aislada por negocio de clientes activos y límites de crédito.
- **T2.5:** Completada. Se implementaron ventas de contado, ventas a crédito y abonos mediante lotes atómicos, validando permisos, límites, saldos y resúmenes diarios desnormalizados.
- **T2.6:** Completada. Se implementó la administración SuperAdmin para crear negocios y su dueño inicial mediante una instancia secundaria de Firebase Auth, y para activar o desactivar el interruptor maestro del negocio.
- **T3.1:** Completada. Se añadieron `@firebase/rules-unit-testing`, Vitest y cuatro escenarios de seguridad; `npx.cmd tsc --noEmit` y `npx.cmd expo lint` pasan. La ejecución contra el emulador se completó en T3.2.
- **T3.2:** Completada. `firebase emulators:exec --only firestore "npm run test:security"` finalizó con 4 de 4 tests aprobados; también pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`.
- **T4.1:** Completada. Se creó `AuthContext.tsx` con sesión Firebase reactiva, perfil global, rol, suscripción activa del negocio y cierre de sesión ante perfiles inválidos o inactivos; `App.tsx` quedó envuelto en `AuthProvider`.
- **T4.2:** Completada. Se instalaron las dependencias de React Navigation compatibles con Expo SDK 58 y se implementaron rutas públicas, cajero, dueño, SuperAdmin y suscripción inactiva, montando `AppNavigator` dentro de `AuthProvider`.
- **T4.3:** Completada. Se implementaron `LoginScreen` con correo, contraseña y errores amigables en español, y `SuscripcionVencidaScreen` con aviso de suspensión y cierre de sesión; ambas quedaron conectadas a `AppNavigator`.
- **T4.4:** Completada. `CobroRapidoScreen` permite ventas de contado, ventas a crédito y abonos con Efectivo/SINPE, valida montos, saldo y límite de crédito, carga clientes activos al requerirlos y registra mediante `movimientosService`; se conectó para Cajero y Dueño.
- **T4.5:** Completada. Se implementaron `ClientesScreen` y `DetalleClienteScreen` con búsqueda, indicador de deuda, creación/edición de clientes, historial de movimientos, abono rápido y recordatorio por WhatsApp; quedaron conectadas en `AppNavigator` para Cajero y Dueño. `npx.cmd tsc --noEmit` y `npx.cmd expo lint` pasan.
- **T4.6:** Completada. `DashboardDuenoScreen` muestra ventas de contado, ventas a crédito y abonos del día desde `resumenes_diarios`, además de sumar los saldos actuales de los clientes del negocio (sin consultar `movimientos`). Es la pantalla inicial de Dueño y ofrece navegación a cobros y clientes. T4.7 queda separado para gestión de empleados.
- **T4.7:** Completada. Se agregó gestión de cajeros del negocio: creación con Auth secundaria, listado acotado al `negocioId`, activación/desactivación, reglas Firestore que limitan cambios de perfil a `activo`, y acceso desde el resumen del Dueño. Se añadieron pruebas de seguridad específicas.
- **T4.8:** Completada. `PanelMaestroScreen` consume `adminService` para listar comercios, crear negocios junto con su dueño inicial mediante Auth secundaria y alternar suscripciones. Se conectó exclusivamente al navegador `superadmin`; pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`.
- **T4.9:** Completada. Se agregó diagnóstico de la lectura de `usuarios_globales/{uid}` y sus motivos de rechazo; se preserva el perfil validado ante errores del listener y se admite únicamente `superadmin`, `dueno` y `cajero` activos. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`.
- **T4.10:** Completada. Se configuró la persistencia nativa de Firebase Auth mediante AsyncStorage y se agregó un botón accesible de cierre de sesión con confirmación para los tres roles.
- **T4.11:** Completada. Se agregaron guards `useRef` y estados visuales de envío, además del permiso opt-in para gestión de clientes por cajeros en las reglas Firestore, servicios, gestión de empleados y navegación.
- **T4.12:** Completada. El cierre de sesión usa `window.confirm` y `window.alert` solo en Web cuando están disponibles; Android/iOS y Web sin esas APIs usan `Alert.alert`. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`.
- **T4.1/T4.7 (plan de pruebas):** Completadas. Se fijaron duraciones contractuales de 7/30/365 días naturales con vencimiento al fin del día UTC-6, y AuthContext/reglas bloquean negocios vencidos aun con `activo: true`; se agregaron pruebas de reglas para clientes, movimientos y resúmenes diarios.
- **T4.1 (vencimiento en sesión):** Corregido el refresco del reloj al recibir snapshots de negocio y se verificó el bloqueo en sesiones abiertas tanto ante cambios de Firestore como al cruzar el vencimiento con el reloj del navegador.
- **Correcciones de autenticación y UX:** Se estabilizó el flujo de cajero, logout y guardas de navegación; se añadieron validaciones humanas y limpieza de errores, búsqueda multi-token sin tildes, refresco al enfocar, ajuste de teclado Android, confirmación de desactivación y trazabilidad visible de movimientos. Validaciones finales: `npx.cmd tsc --noEmit`, `npx.cmd expo lint`, 16 pruebas de seguridad y 22 pruebas E2E aprobadas.

## Fase 5: Datos de demostración
- [x] **T5.1:** Agregar scripts protegidos para crear y limpiar negocios demo, con usuarios de Auth y datos coherentes en Firestore.

- **T5.1:** Completada. Se añadieron `demo:seed` y `demo:clean`, protección contra ejecución accidental en producción, credenciales de Firebase Admin ignoradas por Git y opción `EXPO_PUBLIC_EMULATOR_HOST`. Pasan la revisión sintáctica de ambos scripts y `npx.cmd tsc --noEmit`; no se ejecutaron scripts contra Firebase.
- **Autenticación móvil y fecha de movimientos:** Se dejó `AuthContext` como única fuente del perfil/negocio, se sincronizó el cambio de navegadores con el estado de sesión, se activó persistencia Auth con AsyncStorage en nativo y se agregó fecha/hora local CR al historial. Se verificó con `npx.cmd tsc --noEmit` y `npx.cmd expo lint`; no se ejecutaron Playwright ni emuladores por solicitud.
- **Corrección de regresiones E2E:** Se alineó la aserción de cajero desactivado con el mensaje específico de Firebase y se corrigió el `fecha` numérico de movimientos sembrados; el detalle mantiene su resumen/abono desplazable y el modal acotado para Web y móvil. Pasan los 6 E2E de acceso y clientes, `npx.cmd tsc --noEmit` y `npx.cmd expo lint`.
- **Búsqueda de clientes:** Se centralizó el filtrado por tokens sin tildes y se reutiliza en Fiado, Abono y Clientes y fiados. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`; no se ejecutaron Playwright ni emuladores.

## Fase 6: Identidad visual y experiencia de usuario
- [x] **T6.1:** Integrar activos de marca, feedback háptico/Toast y mejoras visuales accesibles en las pantallas, sin alterar flujos, contratos ni `testID`.
- [x] **T6.2:** Elevar contraste con paleta y gradientes de marca, unificar splash/header/loading y separar carga inicial del pull-to-refresh sin alterar contratos ni textos E2E.
- [x] **T6.3:** Corregir botones de acciones y reemplazar la confirmación de cierre de sesión por un modal visual accesible.
- [x] **T6.4:** Exponer como alerta accesible el error inline de validación de abonos.

- **T6.1:** Completada. Se integraron activos con fondo `#0C2C38`, gradientes, iconografía y feedback multiplataforma; se mantuvieron contratos, flujos y `testID`. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`; no se ejecutaron Playwright ni emuladores.
- **T6.2:** Completada. Se unificaron los fondos `#EEF2F6`, los gradientes y el header azul marino; se conservaron el logo, los `testID`, contratos y textos E2E. El dashboard distribuye sus métricas en 2+1 y las pantallas separan carga inicial de refresco manual. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`; no se ejecutaron Playwright ni emuladores.
- **T6.3:** Completada. Se ajustaron tamaños, ancho, espaciado, contraste e iconos de botones, se hizo rojo el control destructivo de cajeros y se implementó el modal de cierre de sesión conservando su `testID` y textos. Se actualizó el selector de la prueba E2E; pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`; no se ejecutaron Playwright ni emuladores.
- **T6.4:** Completada. El error inline de validación del abono ahora expone `accessibilityRole="alert"` y `testID="detalle-abono-error"`, sin cambiar el feedback Toast/Haptics.
- **Accesibilidad del dashboard:** Se fijaron etiquetas explícitas y sin glifos para los botones de Registrar operación, Clientes y fiados y Gestionar empleados. T3.4 pasó (1/1) con emuladores y `npx.cmd tsc --noEmit` finalizó sin errores.

## Fase 7: Instaladores Android con EAS Build
- [x] **T7.1:** Configurar identidad de Expo para `damoncr` y perfiles de compilación Android con EAS Build.
- [x] **T7.2:** Ajustar EAS CLI, versión de Node para preview y configuración de dependencias opcionales en builds preview y production.

- **T7.1:** Configurados `owner`, `slug`, identificador Android, versión y perfiles EAS; `extra.eas.projectId` permanece sin ID previo para inicializar un proyecto limpio. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`. `npx.cmd expo-doctor` detecta dos problemas preexistentes y ajenos a esta configuración: `splash` no aceptado por el validador de esquema y falta `expo-font` como peer dependency.
- **T7.2:** EAS CLI requiere `>= 13.0.0`, usa `appVersionSource: local`, y preview y production fijan Node `24.12.0`; ambos establecen `NPM_CONFIG_OPTIONAL=true`. El hook `eas-build-pre-install` elimina `package-lock.json` y ejecuta `npm install --no-audit --no-fund`. El JSON es válido; no se ejecutaron Playwright ni emuladores.

## Fase 8: Documentación del proyecto
- [x] **T8.1:** Crear `README.md` con descripción, roles, stack, estructura, configuración, pruebas y despliegue, contrastado con los archivos del repositorio.

- **T8.1:** Completada. README incluye comandos y conteos de pruebas existentes; se verificaron los enlaces Markdown y pasaron `npx.cmd tsc --noEmit` y `npx.cmd expo lint`. No se ejecutaron Playwright ni emuladores.
- **Actualización T7.2:** Completada. Se actualizó Node a `24.12.0` en preview y production y se agregó `eas-build-pre-install`; `package.json` y `eas.json` se validaron como JSON. No se ejecutaron Playwright ni emuladores.

## Fase 9: Compatibilidad de campos de texto en Android
- [x] **T9.1:** Fijar la apariencia clara y los colores de texto y placeholder para todos los `TextInput`.

- **T9.1:** Completada. `userInterfaceStyle: "light"` ya estaba configurado; se agregó `expo-system-ui` compatible con SDK 58 para aplicarlo en Android y se centralizaron `#0F172A` para texto y `#64748B` para placeholders en los 17 `TextInput`. Pasan `npx.cmd tsc --noEmit` y `npx.cmd expo lint`; no se ejecutaron Playwright ni emuladores.
