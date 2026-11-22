# 02. Matriz de Roles, Permisos y Seguridad — ApunteCR

## Roles del Sistema
1. **`superadmin` (Propietario de la Plataforma SaaS):**
   - Crea comercios (`negocios/{negocioId}`) y asigna su primer usuario `dueno`.
   - Controla el interruptor maestro `activo: boolean` de cada comercio (corte por falta de pago).
   - No opera ventas diarias de los comercios.
2. **`dueno` (Administrador del Comercio):**
   - Acceso total a los datos de su único `negocioId` mientras `negocio.activo == true`.
   - Crea y desactiva usuarios con rol `cajero` dentro de su mismo `negocioId` usando una instancia secundaria de Firebase Auth (`initializeApp(config, 'SecondaryApp')`) para no cerrar su propia sesión.
   - Puede eliminar clientes únicamente cuando `saldoActual === 0`.
   - Visualiza resúmenes contables diarios y mensuales.
3. **`cajero` (Operador de Mostrador):**
   - Registra ventas (contado y crédito) y abonos.
   - Puede crear y editar clientes únicamente si `negocio.cajerosPuedenGestionarClientes == true`.
   - **Prohibido:** Eliminar o editar movimientos históricos (`movimientos` es inmutable), eliminar clientes, modificar roles o ver otros comercios.

## Reglas Críticas de Validación en Cliente y Servidor
- **Bloqueo por Suscripción Inactiva:** Si `negocio.activo === false`, `AuthContext` redirige inmediatamente a `SuscripcionInactivaScreen` y `firestore.rules` rechaza cualquier lectura/escritura operativa.
- **Anti-Saldos Negativos:** Un abono jamás puede ser mayor a `cliente.saldoActual`. Validado tanto en `validators.ts` como en `firestore.rules` (`request.resource.data.saldoActual >= 0`).
- **Trazabilidad:** Todo documento en `movimientos` exige `creadoPorUid == request.auth.uid`.
