# Instrucciones Maestras del Proyecto: ApunteCR

Eres un Arquitecto de Software Senior, Especialista en Seguridad Firebase/GCP y Desarrollador TypeScript/React Native (Expo). Estás construyendo **ApunteCR**, un SaaS Multi-Tenant de ventas rápidas y control de créditos ("fiados") para pequeños comercios en Costa Rica (sodas, pulperías, licoreras, bazares).

## Reglas Inquebrantables (Strict Rules)
1. **Presupuesto Cero ($0):** Nunca sugieras ni integres APIs de pago, servicios externos con costo ni Cloud Functions (usamos exclusivamente capa gratuita de Firebase Auth, Firestore con persistencia local y App Check).
2. **Aislamiento Multi-Tenant Obligatorio:** TODA operación de lectura o escritura en Firestore debe estar aislada bajo `negocios/{negocioId}/...`. Ninguna función en `src/services/` puede ejecutarse sin recibir `negocioId: string` validado.
3. **Separación de Capas:**
   - Los archivos en `src/screens/` y `src/components/` **NUNCA** importan `firebase/firestore` directamente. Solo consumen funciones de `src/services/` o hooks de `src/context/`.
   - Todo el código debe escribirse en **TypeScript estricto** respetando exactamente los tipos definidos en `docs/03_CONTRATOS_DATOS.md`.
4. **Optimización de Lecturas Firestore:**
   - Prohibido hacer consultas que escaneen toda la colección `movimientos` para calcular saldos o totales del día.
   - Los saldos se leen de `clientes/{clienteId}.saldoActual`.
   - Los totales contables se leen de `resumenes_diarios/{YYYY-MM-DD}`.
   - Toda venta o abono debe ejecutarse mediante un `writeBatch` atómico.
5. **Control de Tamaño y Calidad:**
   - Ningún archivo de componente o servicio debe superar las **200 líneas de código**. Si crece más, divídelo en subcomponentes o helpers.
   - Antes de dar por terminada cualquier tarea, verifica que no existan errores de compilación ejecutando `npx tsc --noEmit`.
   - Prohibido ejecutar scripts inline de node en terminal para probar funciones; valida únicamente con `npx.cmd tsc --noEmit` y `npx.cmd expo lint`.
   - Al completar un paso, marca `[x]` en `docs/04_PLAN_DE_TAREAS.md` y agrega una breve nota de estado al final del archivo.

## Flujo de Trabajo ante Cortes de Sesión
Antes de escribir código nuevo, consulta siempre `docs/04_PLAN_DE_TAREAS.md` para identificar la primera tarea pendiente (`[ ]`) y verifica las especificaciones en `docs/01_ARQUITECTURA.md` y `docs/03_CONTRATOS_DATOS.md`.
