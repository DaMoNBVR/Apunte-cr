# ApunteCR

ApunteCR es una aplicación web y móvil para pequeños comercios de Costa Rica. Ayuda a registrar ventas de contado y a crédito («fiados»), abonos, clientes y cajeros, con datos separados por negocio.

## Características principales por rol

### Superadmin — Panel Maestro

- Crea negocios y su cuenta inicial de dueño.
- Asigna planes de prueba, mensual o anual y administra sus suscripciones.
- Activa o suspende un negocio de inmediato. El estado y la fecha de vencimiento se aplican al acceso a los datos.

### Dueño de negocio

- Consulta el resumen diario de ventas de contado, ventas a crédito, abonos y montos recibidos por efectivo, SINPE y tarjeta.
- Registra cobros rápidos de contado, fiados y abonos.
- Administra clientes, saldos y límites de crédito.
- Envía recordatorios de saldo por WhatsApp.
- Crea y administra cajeros, y configura en vivo si pueden crear y editar clientes.

### Cajero

- Registra cobros rápidos de contado, ventas a crédito y abonos.
- Consulta clientes y sus saldos.
- Puede crear y editar clientes solo cuando el dueño habilita ese permiso; los cambios de permiso se reflejan en la sesión.

## Stack tecnológico

- **Aplicación:** Expo SDK 58, React Native y TypeScript estricto; compatible con Android, iOS y Web.
- **Datos y autenticación:** Firebase Authentication y Cloud Firestore, con reglas de seguridad que aíslan los datos bajo `negocios/{negocioId}`.
- **Pruebas:** Vitest y `@firebase/rules-unit-testing` para las reglas; Playwright para E2E en Expo Web.
- **Persistencia:** caché local persistente de Firestore en Web y persistencia de sesión con AsyncStorage en móvil.

## Estructura del proyecto

```text
src/
  components/   Componentes reutilizables de cobro y selección
  config/       Inicialización de Firebase
  context/      Sesión y autenticación
  navigation/   Navegación y acceso por rol
  screens/      Pantallas de la aplicación
  services/     Operaciones de autenticación, clientes, movimientos y administración
  theme/        Colores y estilos de marca
  types/        Tipos de datos
  utils/        Validaciones, formato y utilidades
tests/
  security.test.ts
  e2e/          Pruebas Playwright y sus helpers
docs/           Arquitectura, seguridad, contratos y planes de pruebas
firebase/
  firestore.rules
  firestore.indexes.json
app.json        Configuración de Expo
eas.json        Perfiles de compilación EAS
firebase.json   Configuración de Firestore y emuladores
```

Consulta también la [arquitectura](docs/01_ARQUITECTURA.md), los [roles y controles de seguridad](docs/02_SEGURIDAD_Y_ROLES.md), los [contratos de datos](docs/03_CONTRATOS_DATOS.md) y el [plan de pruebas](docs/05_PLAN_DE_PRUEBAS.md).

## Requisitos previos y configuración local

- Node.js y npm.
- Un proyecto Firebase con Authentication y Cloud Firestore habilitados para conectarse a datos reales.
- Expo CLI se ejecuta mediante `npx`.

Configura un archivo `.env` en la raíz con los valores de tu proyecto Firebase. No agregues credenciales reales al repositorio:

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=tu_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=tu_app_id
```

Instala las dependencias e inicia la aplicación:

```bash
npm install
npx expo start
```

Para abrir la versión web:

```bash
npx expo start --web
```

La configuración local puede apuntar a los emuladores con `EXPO_PUBLIC_USE_EMULATOR=true`; opcionalmente, define `EXPO_PUBLIC_EMULATOR_HOST` si el host no es el predeterminado (`127.0.0.1`, o `10.0.2.2` en Android).

## Pruebas y validación de calidad

Los comandos de TypeScript y lint son:

```bash
npx tsc --noEmit
npx expo lint
```

La suite de seguridad contiene **16 pruebas** de reglas Firestore. Requiere el emulador de Firestore:

```bash
firebase emulators:exec --only firestore "npm run test:security"
```

La suite E2E contiene **22 pruebas** Playwright y requiere los emuladores de Authentication y Firestore. Playwright inicia Expo Web con la configuración del proyecto:

```bash
firebase emulators:exec --only auth,firestore "npm run test:e2e"
```

Los comandos `test:security` y `test:e2e` están definidos en `package.json`. La suite E2E usa Chromium y los emuladores locales; no está diseñada para ejecutarse contra datos de producción.

## Compilación y despliegue

Despliega las reglas de Firestore del archivo [`firebase/firestore.rules`](firebase/firestore.rules) al proyecto Firebase seleccionado en Firebase CLI:

```bash
firebase deploy --only firestore:rules
```

Para generar un APK Android de distribución interna mediante el perfil `preview` de EAS:

```bash
eas build -p android --profile preview
```

El proyecto Expo y el identificador de paquete Android están definidos en [`app.json`](app.json), y los perfiles `development`, `preview` y `production` en [`eas.json`](eas.json).
