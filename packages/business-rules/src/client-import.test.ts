import { describe, expect, it } from "vitest";
import { CLIENT_FIELD_MESSAGES } from "./client.js";
import {
  IMPORT_ROW_MESSAGES,
  mapImportHeaders,
  mapImportPaymentMethod,
  prepareImportRows,
} from "./client-import.js";

const VALID_ROW = {
  excelRow: 2,
  cliente: "Cliente Ficticio",
  cuit: "20-12345678-6",
  medioDePago: "QR",
  telefono: "11 1234-5678",
  email: "",
};

describe("mapImportHeaders", () => {
  it("acepta encabezados con CLAVE y sin CLAVE, e ignora extras a la derecha", () => {
    expect(mapImportHeaders(["CLIENTE", "CUIT", "CLAVE", "MEDIO DE PAGO", "TELEFONO", "NOTAS"])).toEqual({
      cliente: 0,
      cuit: 1,
      medioDePago: 3,
      telefono: 4,
      email: null,
    });
    expect(mapImportHeaders(["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"])).toEqual({
      cliente: 0,
      cuit: 1,
      medioDePago: 2,
      telefono: 3,
      email: null,
    });
    expect(mapImportHeaders(["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO", "EMAIL", "NOTAS"])).toEqual({
      cliente: 0,
      cuit: 1,
      medioDePago: 2,
      telefono: 3,
      email: 4,
    });
    expect(mapImportHeaders(["CLIENTE", "CUIT", "CLAVE", "MEDIO DE PAGO", "TELEFONO", "EMAIL"])).toEqual({
      cliente: 0,
      cuit: 1,
      medioDePago: 3,
      telefono: 4,
      email: 5,
    });
  });

  it("rechaza encabezados distintos o en otro orden", () => {
    expect(mapImportHeaders(["nombre", "apellido", "cuit", "clave", "email", "telefono"])).toBeNull();
    expect(mapImportHeaders(["CUIT", "CLIENTE", "MEDIO DE PAGO", "TELEFONO"])).toBeNull();
    expect(mapImportHeaders(["CLIENTE", "CUIT", "TELEFONO", "MEDIO DE PAGO"])).toBeNull();
  });
});

describe("mapImportPaymentMethod", () => {
  it.each([
    ["QR", "QR"],
    [" LINK ", "PAGAR"],
    ["BANELCO", "PAGOMISCUENTAS"],
  ] as const)("mapea %s a %s", (raw, expected) => {
    expect(mapImportPaymentMethod(raw)).toBe(expected);
  });

  it.each(["qr", "PAGAR", "EFECTIVO", ""])("rechaza %j", (raw) => {
    expect(mapImportPaymentMethod(raw)).toBeNull();
  });
});

describe("prepareImportRows", () => {
  it("normaliza una fila válida y no exige celular", () => {
    expect(prepareImportRows([{ ...VALID_ROW, telefono: "" }])).toEqual([
      {
        excelRow: 2,
        action: "upsert",
        phoneProvided: false,
        emailProvided: false,
        data: {
          name: "Cliente Ficticio",
          cuit: "20123456786",
          phone: null,
          email: null,
          preferredPaymentMethod: "QR",
        },
      },
    ]);
  });

  it("reutiliza la validación de CUIT, nombre y celular", () => {
    const [invalidCuit] = prepareImportRows([{ ...VALID_ROW, cuit: "20123456787" }]);
    const [invalidName] = prepareImportRows([{ ...VALID_ROW, cliente: "  " }]);
    const [invalidPhone] = prepareImportRows([{ ...VALID_ROW, telefono: "1234-5678" }]);
    const [invalidEmail] = prepareImportRows([{ ...VALID_ROW, email: "sin-arroba" }]);

    expect(invalidCuit).toMatchObject({ action: "reject", reason: CLIENT_FIELD_MESSAGES.cuitCheckDigit });
    expect(invalidName).toMatchObject({ action: "reject", reason: CLIENT_FIELD_MESSAGES.nameRequired });
    expect(invalidPhone).toMatchObject({ action: "reject", reason: CLIENT_FIELD_MESSAGES.phone });
    expect(invalidEmail).toMatchObject({ action: "reject", reason: CLIENT_FIELD_MESSAGES.email });
  });

  it("normaliza un email válido y no lo exige", () => {
    expect(prepareImportRows([{ ...VALID_ROW, email: "  Cliente@Ficticio.TEST " }])).toMatchObject([
      { action: "upsert", emailProvided: true, data: { email: "cliente@ficticio.test" } },
    ]);
  });

  it("rechaza una fila vacía y un medio inválido", () => {
    const [empty] = prepareImportRows([
      { excelRow: 3, cliente: "", cuit: "", medioDePago: "", telefono: "", email: "" },
    ]);
    const [badPayment] = prepareImportRows([{ ...VALID_ROW, medioDePago: "qr" }]);

    expect(empty).toEqual({ excelRow: 3, action: "reject", reason: IMPORT_ROW_MESSAGES.empty });
    expect(badPayment).toMatchObject({ action: "reject", reason: IMPORT_ROW_MESSAGES.payment });
  });

  it("si el CUIT se repite, entra la primera fila válida y rechaza las siguientes", () => {
    const result = prepareImportRows([
      { ...VALID_ROW, excelRow: 2, medioDePago: "EFECTIVO" },
      { ...VALID_ROW, excelRow: 3, cliente: "Primera válida" },
      { ...VALID_ROW, excelRow: 4, cliente: "Segunda válida" },
    ]);

    expect(result[0]).toMatchObject({ excelRow: 2, action: "reject" });
    expect(result[1]).toMatchObject({ excelRow: 3, action: "upsert", data: { name: "Primera válida" } });
    expect(result[2]).toEqual({ excelRow: 4, action: "reject", reason: IMPORT_ROW_MESSAGES.duplicateInFile });
  });
});
