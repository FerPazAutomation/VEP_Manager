/**
 * Clientes ficticios sembrados por apps/api/src/scripts/seed-e2e.ts.
 * Si cambiás algo acá, cambialo también en el seed. Los tests NO los modifican:
 * los que editan o desactivan crean su propio cliente.
 */
export type SeededClient = {
  id: string;
  name: string;
  cuit: string;
  cuitMasked: string;
  paymentLabel: string;
  email?: string;
};

export const DEMO_ACTIVE_CLIENTS: SeededClient[] = [
  {
    id: "cli_e2e_almacen",
    name: "Almacén E2E",
    cuit: "20000000028",
    cuitMasked: "20-0******2-8",
    paymentLabel: "Pago con QR",
    email: "almacen.e2e@ficticio.test",
  },
  { id: "cli_e2e_bicicleteria", name: "Bicicletería E2E", cuit: "27000000014", cuitMasked: "27-0******1-4", paymentLabel: "PAGAR (Red Link)" },
];

export const DEMO_INACTIVE_CLIENT: SeededClient = {
  id: "cli_e2e_cerrajeria",
  name: "Cerrajería E2E",
  cuit: "30000000058",
  cuitMasked: "30-0******5-8",
  paymentLabel: "PagoMisCuentas (Banelco)",
};

export const OTHER_ORG_CLIENT_NAME = "Cliente Norte E2E";
export const OTHER_ORG_CLIENT_ID = "cli_e2e_norte";

/** Mismos textos que CLIENT_FIELD_MESSAGES de @vep/business-rules (los escribimos a mano a propósito). */
export const CLIENT_MESSAGES = {
  nameRequired: "Ingresá el nombre o la razón social.",
  cuitFormat: "El CUIT debe tener 11 números (podés escribirlo con o sin guiones).",
  cuitCheckDigit: "El CUIT no es válido: revisá los números.",
  cuitTaken: "Ya hay un cliente con ese CUIT en el estudio.",
  phone: "Ingresá un celular argentino con código de área, por ejemplo 11 1234-5678.",
  email: "Ingresá un email válido, por ejemplo cliente@ficticio.test.",
  paymentMethod: "Elegí un medio de pago.",
  notFound: "No encontramos ese cliente. Puede que no exista o que sea de otro estudio.",
};

export type ClientFormField = "name" | "cuit" | "phone" | "email" | "paymentMethod";

export type InvalidClientCase = {
  title: string;
  values: { name: string; cuit: string; phone?: string; email?: string; paymentLabel?: string };
  field: ClientFormField;
  message: string;
};

/** Cada caso rompe UN solo campo; el resto es válido. */
export const INVALID_CLIENT_CASES: InvalidClientCase[] = [
  {
    title: "nombre vacío",
    values: { name: "", cuit: "20-12345678-6", paymentLabel: "Pago con QR" },
    field: "name",
    message: CLIENT_MESSAGES.nameRequired,
  },
  {
    title: "CUIT con pocos números",
    values: { name: "Cliente Ficticio", cuit: "20-1234-6", paymentLabel: "Pago con QR" },
    field: "cuit",
    message: CLIENT_MESSAGES.cuitFormat,
  },
  {
    title: "CUIT con dígito verificador incorrecto",
    values: { name: "Cliente Ficticio", cuit: "20-12345678-7", paymentLabel: "Pago con QR" },
    field: "cuit",
    message: CLIENT_MESSAGES.cuitCheckDigit,
  },
  {
    title: "celular sin código de área",
    values: { name: "Cliente Ficticio", cuit: "20-12345678-6", phone: "1234-5678", paymentLabel: "Pago con QR" },
    field: "phone",
    message: CLIENT_MESSAGES.phone,
  },
  {
    title: "email inválido",
    values: { name: "Cliente Ficticio", cuit: "20-12345678-6", email: "sin-arroba", paymentLabel: "Pago con QR" },
    field: "email",
    message: CLIENT_MESSAGES.email,
  },
  {
    title: "sin medio de pago",
    values: { name: "Cliente Ficticio", cuit: "20-12345678-6" },
    field: "paymentMethod",
    message: CLIENT_MESSAGES.paymentMethod,
  },
];
