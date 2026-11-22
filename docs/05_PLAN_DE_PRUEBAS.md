# 05. Plan de Pruebas Automatizadas — ApunteCR

## Alcance y estrategia

- Las pruebas E2E se ejecutarán con `@playwright/test` sobre Expo Web.
- Auth Emulator y Firestore Emulator serán la única infraestructura de datos usada por las suites.
- Vitest y `@firebase/rules-unit-testing` complementarán Playwright para lógica rápida y reglas de Firestore.
- Toda prueba iniciará desde datos conocidos y limpiará Auth/Firestore al terminar.
- Las pruebas serán independientes: ninguna dependerá del estado creado por otra.
- Los datos deberán mantenerse aislados por `negocioId`.
- Tiempo base de pruebas: zona horaria `America/Costa_Rica`, timestamps en milisegundos y montos como enteros positivos de colones.
- Criterio global: una tarea queda aprobada solo si todos sus casos pasan de forma repetible, sin datos residuales ni fallos intermitentes.

## Herramientas y comandos objetivo

Cuando las tareas T1 estén implementadas, el proyecto deberá exponer estos comandos:

- `npm run emulators`: iniciar los emuladores definidos en `firebase.json`.
- `npm run test:e2e`: ejecutar Playwright contra Expo Web.
- `npm run test:security`: ejecutar las pruebas unitarias de reglas existentes y ampliadas.
- `npm run test:e2e:headed`: ejecutar Playwright con interfaz visible para diagnóstico.
- `npm run test:e2e:ui`: ejecutar Playwright en modo UI.

No se instalarán paquetes ni se modificará código durante la elaboración de este plan.

## Convención de pruebas

- Ubicación E2E: `tests/e2e/**/*.spec.ts`.
- Ubicación fixtures/helpers: `tests/e2e/helpers/**`.
- Ubicación reglas: conservar `tests/security.test.ts` y ampliar sus casos.
- Selectores preferidos: `testID` estable; como respaldo temporal, `accessibilityLabel`.
- Los formularios deben mostrar mensajes de error mediante un elemento con rol `alert`.
- Las operaciones financieras deberán verificar, además del éxito visual: movimiento creado, saldo actualizado y resumen diario actualizado.

# Fase T1 — Configuración, datos y selectores

## [x] T1.1 — Instalar y configurar Playwright

- **Archivo destino:** `package.json`, `playwright.config.ts`
- **Casos exactos:**
  1. Configurar Playwright para Chromium.
  2. Configurar base URL de Expo Web, por ejemplo `http://127.0.0.1:8081`.
  3. Configurar servidor web automático para `npm run web -- --port 8081`.
  4. Configurar `reuseExistingServer: true` solo fuera de CI.
  5. Definir timeouts razonables y captura de trazas/screenshots ante fallos.
  6. Excluir ejecuciones paralelas peligrosas sobre Emulators o usar aislamiento por proyecto.
- **Criterio de verificación:** `npx.cmd playwright test --list` reconoce todas las suites y la configuración inicia Expo Web sin instalar servicios externos.

## [x] T1.2 — Crear scripts de ejecución

- **Archivo destino:** `package.json`
- **Casos exactos:**
  1. Agregar scripts E2E listados en “Herramientas y comandos objetivo”.
  2. Agregar scripts del Emulators ejecutables en Windows.
  3. Mantener `test:security` como suite de Vitest/Firestore Emulator.
  4. Evitar que `test:e2e` dependa de datos precargados manualmente.
- **Criterio de verificación:** Todos los scripts existen, tienen nombres exactos y `npm run test:e2e -- --list` termina con cero errores.

## [x] T1.3 — Crear helpers de seed y limpieza de Auth

- **Archivo destino:** `tests/e2e/helpers/auth.ts`
- **Casos exactos:**
  1. Conectarse a Auth Emulator en `127.0.0.1:9099`.
  2. Crear usuarios por rol: `superadmin`, `dueno`, `cajero activo`, `cajero inactivo`.
  3. Crear cuentas con contraseñas conocidas y único email por ejecución.
  4. Eliminar usuarios creados por la suite al finalizar.
  5. Exponer inicio/cierre de sesión sin compartir estado entre tests.
- **Criterio de verificación:** La suite puede crear, autenticar y eliminar al menos un usuario de cada rol sin usuarios residuales.

## [x] T1.4 — Crear helpers de seed y limpieza de Firestore

- **Archivo destino:** `tests/e2e/helpers/firestore.ts`
- **Casos exactos:**
  1. Conectarse a Firestore Emulator en `127.0.0.1:8080`.
  2. Limpiar el proyecto de test antes y después de cada especificación.
  3. Sembrar negocios A y B con estados activo/inactivo.
  4. Sembrar perfiles globales correspondientes a todos los roles.
  5. Sembrar clientes con saldo 0, saldo positivo y límites positivo/0.
  6. Sembrar movimientos y resúmenes diarios conocidos.
- **Criterio de verificación:** Dos ejecuciones consecutivas producen exactamente el mismo conjunto inicial y no dejan documentos adicionales.

## [x] T1.5 — Crear fixtures, usuarios y contexto Playwright

- **Archivo destino:** `tests/e2e/helpers/fixtures.ts`, `tests/e2e/helpers/constants.ts`
- **Casos exactos:**
  1. Definir fixture que inicia sesión en Expo Web según el rol.
  2. Definir fixture que resetea datos antes de cada prueba.
  3. Usar nombres/IDs determinísticos para negocio, usuario, cliente y resumen.
  4. Centralizar textos esperados y testIDs.
- **Criterio de verificación:** Una prueba puede solicitar el fixture de dueño o cajero y recibe una sesión funcional sin código de setup repetido.

## [x] T1.6 — Agregar testID a autenticación

- **Archivo destino:** `src/screens/LoginScreen.tsx`
- **Casos exactos:** Agregar selectores a correo, contraseña, botón ingresar y alerta de error.
- **Criterio de verificación:** Los elementos son localizables de forma única con `getByTestId`.

## [x] T1.7 — Agregar testID a cobros y selección

- **Archivo destino:** `src/components/CobroRapidoForm.tsx`, `src/components/SelectorCliente.tsx`, `src/components/SelectorOpciones.tsx`
- **Casos exactos:** Agregar testID a monto, opciones contado/fiado/abono, efectivo/SINPE, selector/búsqueda de cliente, reintentar y registrar operación.
- **Criterio de verificación:** Cada acción principal del flujo de cobro tiene un selector estable e inequívoco.

## [x] T1.8 — Agregar testID a clientes y abonos

- **Archivo destino:** `src/screens/ClientesScreen.tsx`, `src/screens/DetalleClienteScreen.tsx`
- **Casos exactos:** Agregar testID a búsqueda, nuevo cliente, nombre, teléfono, límite, guardar/cancelar, abrir detalle, monto de abono y guardar abono.
- **Criterio de verificación:** Playwright puede completar creación, edición y abono sin depender de índice visual o texto localizado.

## [x] T1.9 — Agregar testID a empleados y panel maestro

- **Archivo destino:** `src/screens/GestionEmpleadosScreen.tsx`, `src/screens/CrearCajeroModal.tsx`, `src/screens/PanelMaestroScreen.tsx`, `src/screens/CrearNegocioModal.tsx`
- **Casos exactos:** Agregar testID a crear cajero, campos, guardar/cancelar, switch de permiso, activar/desactivar empleado, crear negocio, plan, vencimiento y alternar suscripción.
- **Criterio de verificación:** Los formularios y acciones administrativas pueden seleccionarse, ejecutar y verificar con Playwright.

# Fase T2 — Validaciones de formularios y límites

## [x] T2.1 — Validar login

- **Archivo destino:** `tests/e2e/auth.spec.ts`
- **Casos exactos:**
  1. Correo vacío y contraseña vacía.
  2. Correo compuesto solo por espacios.
  3. Contraseña compuesta solo por espacios.
  4. Email sin `@`, sin dominio o con dominio vacío.
  5. Contraseña de menos de 6 caracteres.
  6. Credenciales válidas con perfil inexistente/inactivo.
- **Criterio de verificación:** No se autentica una entrada inválida y se muestra el mensaje esperado; al error se le preserva el usuario en la pantalla de login.

## [x] T2.2 — Validar creación de cajero

- **Archivo destino:** `tests/e2e/employees.spec.ts`
- **Casos exactos:** Nombre vacío/espacios, email vacío/inválido, contraseña vacía, contraseña de 1 a 5 caracteres y contraseña de 6 caracteres.
- **Criterio de verificación:** Solo se crea el cajero con los cuatro datos válidos; el valor de 6 caracteres es aceptado y los demás casos muestran error sin crear Auth/Firestore.

## [x] T2.3 — Validar creación y edición de negocio

- **Archivo destino:** `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Nombre comercial vacío/espacios, nombre de dueño vacío/espacios, email vacío/inválido, contraseña menor a 6 caracteres, fecha vacía, formato distinto a `AAAA-MM-DD` y fecha imposible.
- **Criterio de verificación:** Ningún documento o usuario queda creado ante datos inválidos; una fecha válida crea `fechaVencimiento` al fin del día según Costa Rica.

## [x] T2.4 — Validar creación y edición de clientes

- **Archivo destino:** `tests/e2e/clients.spec.ts`
- **Casos exactos:** Nombre vacío/solo espacios, teléfono vacío/solo espacios, límite vacío, límite `-1`, límite con letras/puntos/coma, límite decimal y límite igual a `0`.
- **Criterio de verificación:** Se rechazan todos los casos menos límites válidos; `0` significa sin límite explícito y se persiste como entero seguro.

## [x] T2.5 — Validar monto de cobro rápido

- **Archivo destino:** `tests/e2e/payments.spec.ts`
- **Casos exactos:** Vacío, solo espacios, `0`, `-1`, `1.5`, texto, `Infinity`, `NaN`, entero positivo máximo fuera de `Number.MAX_SAFE_INTEGER` y entero positivo pequeño.
- **Criterio de verificación:** Solo el entero positivo seguro se acepta; no se crean movimientos ni se modifican saldos/resúmenes en los casos inválidos.

## [x] T2.6 — Validar abono rápido

- **Archivo destino:** `tests/e2e/clients.spec.ts`, `tests/e2e/payments.spec.ts`
- **Casos exactos:** Monto vacío, espacio, cero, negativo, decimal, texto, monto mayor que deuda, monto exactamente igual a deuda y monto menor.
- **Criterio de verificación:** Solo el monto positivo menor o igual al saldo se registra; un abono total deja `saldoActual: 0`.

# Fase T3 — Matemática financiera y reglas

## [x] T3.1 — Probar venta de contado

- **Estado:** [x] completada

- **Archivo destino:** `tests/e2e/payments.spec.ts`
- **Casos exactos:** Venta efectivo, venta SINPE y venta con monto mínimo `1`.
- **Criterio de verificación:** Se crea exactamente un movimiento `venta_contado`, el resumen incrementa contado y el método correspondiente, y `cantidadTransacciones` aumenta en `1`.

## [x] T3.2 — Probar venta a crédito

- **Estado:** [x] completada

- **Archivo destino:** `tests/e2e/payments.spec.ts`
- **Casos exactos:** Cliente sin deuda, cliente con deuda parcial, límite `0`, límite suficiente, límite que se alcanza exactamente y límite que se excedería.
- **Criterio de verificación:** Solo la venta cuyo nuevo saldo sea permitido crea movimiento/resumen y suma exactamente el monto al `saldoActual`; límite `0` no bloquea por límite.

## [x] T3.3 — Probar abonos parciales y totales

- **Estado:** [x] completada

- **Archivo destino:** `tests/e2e/payments.spec.ts`
- **Casos exactos:** Deuda `10000`, abono `2500`, abono posterior `7500`, abono mayor a deuda y abono de cero.
- **Criterio de verificación:** Los saldos quedan `7500`, `0`, los movimientos suman exactamente el monto pagado, los totales de abonos no se modifican en fallos y no aparecen saldos negativos.

## [x] T3.4 — Verificar resumen diario

- **Estado:** [x] completada

- **Archivo destino:** `tests/e2e/dashboard.spec.ts`, `tests/e2e/payments.spec.ts`
- **Casos exactos:** Contado efectivo/SINPE, fiado y abonos efectivo/SINPE en el mismo `YYYY-MM-DD`.
- **Criterio de verificación:** El resumen contiene el acumulado exacto por categoría/método y transacciones; nunca se obtiene el total leyendo toda la colección `movimientos`.

## [x] T3.5 — Probar atomicidad y simultaneidad financiera

- **Estado:** [x] completada

- **Archivo destino:** `tests/e2e/payments.spec.ts`
- **Casos exactos:** Fallar actualización de cliente/resumen o confirmar ambas operaciones en el mismo lote.
- **Criterio de verificación:** Tras un fallo no quedan movimiento huérfano ni saldo/resumen parcial; tras éxito se observan las tres actualizaciones coherentes.

## [x] T3.6 — Ampliar pruebas de aislamiento Firestore

- **Archivo destino:** `tests/security.test.ts`
- **Casos exactos:** Cajero A lee/escribe solo negocio A, cajero A falla contra negocio B, superadmin cruza negocios, dueño no lee negocio ajeno y movimiento ajeno no puede ser creado/modificado.
- **Criterio de verificación:** `assertSucceeds/assertFails` cubre todos los casos y no se acepta un `negocioId` ajeno.

## [x] T3.7 — Ampliar reglas de clientes

- **Archivo destino:** `tests/security.test.ts`
- **Casos exactos:** Crear/editar con límite negativo, saldo negativo, cajero sin permiso, cajero con permiso, dueño y superadmin.
- **Criterio de verificación:** Cajero solo puede crear/editar si permiso `true`, dueño conserva acceso y superadmin conserva administración; todos los saldos/límites negativos fallan.

## [x] T3.8 — Probar resumen y movimientos por reglas

- **Archivo destino:** `tests/security.test.ts`
- **Casos exactos:** Cajero crea movimiento positivo con su UID, intenta monto cero/negativo o UID ajeno; cajero intenta borrar/editar movimientos; dueño/superadmin leen e intentan modificar según matriz.
- **Criterio de verificación:** Solo movimientos positivos y trazables se crean; movimientos son inmutables para cajeros y dueños.

# Fase T4 — Suscripciones y planes

## [x] T4.1 — Definir y probar duración contractual

- **Archivo destino:** `src/screens/negocioFormUtils.ts`, `src/services/adminService.ts`, `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Al crear un negocio desde una fecha base UTC-6, verificar que `prueba` vence a los 7 días naturales a las `23:59:59-06:00`, `mensual` a los 30 días naturales y `anual` a los 365 días naturales.
- **Criterio de verificación:** `fechaVencimiento` coincide exactamente con el timestamp fin-de-día calculado para la duración del plan y `plan`/`fechaVencimiento` se persisten sin desfase de zona horaria.
- **Nota:** Las duraciones deben convertirse en una política explícita de producto antes de implementar T4.1; no inferir un periodo distinto por defecto.

## [x] T4.2 — Crear negocios con plan prueba, mensual y anual

- **Archivo destino:** `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Crear tres negocios desde el Panel Maestro y asignar dueño inicial a cada uno.
- **Criterio de verificación:** Cada documento tiene `activo: true`, el plan solicitado y el timestamp exacto correspondiente; cada dueño se autentica en su negocio.

## [x] T4.3 — Suspensión manual activa inmediatamente

- **Archivo destino:** `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Superadmin desactiva negocio A con dueño/cajero logueados y con sesión cerrada.
- **Criterio de verificación:** Ambos navegadores pasan a `SuscripcionVencidaScreen` sin interacción adicional y un nuevo login queda bloqueado; una operación Firestore falla por `activo == false`.

## [x] T4.4 — Reactivación manual

- **Archivo destino:** `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Superadmin reactiva negocio A mientras dueño/cajero están fuera o con sesión.
- **Criterio de verificación:** Login vuelve a permitir acceso y una sesión existente recibe el cambio mediante snapshot sin requerir recarga; ventas y lecturas vuelven a fallar/suceder según permisos.

## [x] T4.5 — Vencimiento automático por fecha

- **Archivo destino:** `src/context/AuthContext.tsx`, `firebase/firestore.rules`, `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Establecer `fechaVencimiento` pasada manteniendo `activo: true`; verificar dueño/cajero logueados y nuevo login; adelantar reloj del navegador/emulador al día siguiente.
- **Criterio de verificación:** La UI bloquea por vencimiento aunque el flag siga `true`, el mensaje identifica vencimiento/suspensión y las operaciones Firestore se rechazan.

## [x] T4.6 — Borde exacto de vencimiento

- **Archivo destino:** `tests/e2e/subscriptions.spec.ts`
- **Casos exactos:** Un minuto antes del fin de día válido, exactamente al timestamp `23:59:59-06:00` y un milisegundo después.
- **Criterio de verificación:** La cuenta sigue activa antes del fin y queda bloqueada desde el instante posterior al vencimiento.

## [x] T4.7 — Propagar bloqueo a servicios y reglas

- **Archivo destino:** `firebase/firestore.rules`, `src/services/**/*.ts`, `tests/security.test.ts`
- **Casos exactos:** Lectura/escritura de clientes, movimientos y resúmenes con vencimiento pasado y `activo: true`; login con fecha vencida.
- **Criterio de verificación:** `firestore.rules` y todos los servicios aplican la regla de vencimiento; no queda ninguna ruta operativa que solo consulte `activo`.

# Fase T5 — Roles, autenticación y permisos dinámicos

## [x] T5.1 — Acceso por rol

- **Archivo destino:** `tests/e2e/access-control.spec.ts`
- **Casos exactos:** Login superadmin, dueño y cajero; navegar a rutas propias y rutas ajenas por URL/navegación.
- **Criterio de verificación:** Superadmin solo Panel Maestro, dueño Dashboard/Cobro/Clientes/Empleados, cajero Cobro y rutas permitidas; rutas ajenas no renderizan contenido.

## [x] T5.2 — Usuario inactivo

- **Archivo destino:** `tests/e2e/access-control.spec.ts`
- **Casos exactos:** Inactivar cajero en el perfil mientras está logueado y al intentar nuevo login.
- **Criterio de verificación:** AuthContext limpia perfil, cierra sesión y muestra login/error de cuenta inactiva; Firestore rechaza por `usuario.activo == false`.

## [x] T5.3 — Cierre de sesión

- **Archivo destino:** `tests/e2e/access-control.spec.ts`
- **Casos exactos:** Cerrar sesión desde superadmin, dueño y cajero y cancelar/confirmar el diálogo.
- **Criterio de verificación:** Cancelar conserva la sesión; confirmar limpia Firebase Auth, perfil/negocio y vuelve a la pantalla Login.

## [x] T5.4 — Cambio dinámico del permiso de clientes

- **Archivo destino:** `tests/e2e/access-control.spec.ts`
- **Casos exactos:** Dueño activa permiso; cajero recibe ruta Clientes sin recarga; dueño desactiva permiso; cajero pierde ruta y operación.
- **Criterio de verificación:** El cambio se propaga por snapshot, el navegador retira/restaura rutas según `cajerosPuedenGestionarClientes` y las reglas impiden escritura directa si permiso es `false`.

## [x] T5.5 — Permisos cruzados de dueño y cajero

- **Archivo destino:** `tests/security.test.ts`, `tests/e2e/access-control.spec.ts`
- **Casos exactos:** Cajero crea/edita cliente solo permitido; cajero intenta activar otro usuario o cambiar permisos; dueño solo cambia su cajero/permiso; superadmin mantiene acceso global.
- **Criterio de verificación:** Todas las operaciones no autorizadas fallan y las autorizadas afectan únicamente el negocio correspondiente.

# Fase T6 — Resiliencia, red y concurrencia

## T6.1 — Login sin internet

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Activar `context.setOffline(true)`, enviar credenciales válidas y medir reintento al reconectar.
- **Criterio de verificación:** Se muestra mensaje claro de conexión y no se conserva una sesión falsa; al reconectar el login vuelve a funcionar.

## T6.2 — Clientes sin internet

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Poner navegador offline al cargar clientes y al crear/editar cliente.
- **Criterio de verificación:** Se muestra error recuperable sin documento parcial; al reconectar se puede reintentar y obtener/crear una sola versión válida.

## T6.3 — Cobros sin internet

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Offline al registrar contado, fiado y abono; reconectar y reintentar.
- **Criterio de verificación:** No se generan movimientos ni cambios locales confirmados mientras esté offline; tras reconectar el reintento produce exactamente una operación.

## T6.4 — Errores de red simulados

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Interrumpir respuesta de Auth, Firestore o snapshot; devolver timeout/500; restaurar el servicio.
- **Criterio de verificación:** El usuario recibe mensaje claro, estado de carga termina y la aplicación permite reintento sin pantalla bloqueada ni sesión incorrecta.

## T6.5 — Anti-doble clic en login y formularios

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Doble clic/Enter repetido en login, creación de cliente/cajero/negocio y registro financiero con latencia artificial.
- **Criterio de verificación:** `useRef/submitting` impide el segundo envío; existe cero duplicados en Auth/Firestore y el botón queda deshabilitado durante la operación.

## T6.6 — Concurrencia financiera

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Dos pestañas abonan simultáneamente al mismo saldo; dos pestañas superan el límite del mismo cliente; doble venta contado con latencia.
- **Criterio de verificación:** Cada operación usa el estado atomizado de Firestore, no hay saldo negativo ni exceso de límite y hay exactamente una operación por acción confirmada.

## T6.7 — Recuperación de caché y reconexión

- **Archivo destino:** `tests/e2e/resilience.spec.ts`
- **Casos exactos:** Cargar datos web con caché persistente, desconectar, reconectar y refrescar.
- **Criterio de verificación:** La vista offline no confirma escrituras remotas como exitosas y el reconectar reconciliará datos sin duplicados ni lecturas de colecciones completas.

## Estado de avance

- T3.1–T3.5 completadas: pruebas E2E financieras y resumen diario implementadas y verificadas con Playwright; `npx.cmd tsc --noEmit` termina sin errores.
