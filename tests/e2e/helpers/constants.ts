export const E2E_PROJECT_ID =
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ??
  process.env.FIREBASE_PROJECT_ID ??
  'apunte-cr';

export const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
export const FIRESTORE_EMULATOR_HOST = '127.0.0.1';
export const FIRESTORE_EMULATOR_PORT = 8080;
export const TEST_PASSWORD = 'Prueba123';

export const ROLES = [
  'superadmin',
  'dueno',
  'cajeroActivo',
  'cajeroInactivo',
] as const;

export type TestRole = (typeof ROLES)[number];

export const NEGOCIOS = {
  activo: 'negocio-a',
  inactivo: 'negocio-b',
} as const;

export const CLIENTES = {
  sinSaldo: 'cliente-saldo-cero',
  conSaldo: 'cliente-saldo-positivo',
  limiteCero: 'cliente-limite-cero',
  limitePositivo: 'cliente-limite-positivo',
} as const;

export const TEST_IDS = {
  login: {
    email: 'login-email',
    password: 'login-password',
    submit: 'login-submit',
    error: 'login-error',
  },
  payment: {
    amount: 'payment-amount',
    operation: 'payment-operation',
    cash: 'payment-method',
    cashOption: (method: 'efectivo' | 'sinpe') => `payment-method-${method}`,
    operationOption: (operation: 'venta_contado' | 'venta_credito' | 'abono') =>
      `payment-operation-${operation}`,
    client: 'payment-client-select',
    clientSearch: 'payment-client-search',
    clientOption: (id: string) => `payment-client-option-${id}`,
    retry: 'payment-retry',
    submit: 'payment-submit',
  },
  clients: {
    search: 'clients-search',
    create: 'clients-create',
    name: 'client-name',
    phone: 'client-phone',
    limit: 'client-credit-limit',
    save: 'client-save',
    cancel: 'client-cancel',
    detail: (id: string) => `client-detail-${id}`,
    paymentAmount: 'client-payment-amount',
    paymentSave: 'client-payment-save',
  },
  employees: {
    create: 'employees-create-cashier',
    name: 'cashier-name',
    email: 'cashier-email',
    password: 'cashier-password',
    save: 'cashier-save',
    cancel: 'cashier-cancel',
    permission: 'employees-manage-clients-permission',
    toggle: (uid: string) => `employee-toggle-${uid}`,
  },
  master: {
    create: 'master-create-business',
    businessName: 'business-name',
    plan: (value: string) => `business-plan-${value}`,
    expiration: 'business-expiration',
    ownerName: 'business-owner-name',
    ownerEmail: 'business-owner-email',
    ownerPassword: 'business-owner-password',
    save: 'business-save',
    cancel: 'business-cancel',
    subscription: (id: string) => `business-subscription-${id}`,
  },
} as const;

export const EXPECTED_TEXT = {
  loginTitle: 'Iniciar sesión',
  loginEmailLabel: 'Correo electrónico',
  loginPasswordLabel: 'Contraseña',
  paymentAmountLabel: 'Monto en colones',
  clientSearchPlaceholder: 'Buscar por nombre',
} as const;
