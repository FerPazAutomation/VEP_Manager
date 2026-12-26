import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { IMPORT_FILE_MESSAGES } from "@vep/business-rules";
import { readClientImportWorkbook } from "./xlsx-reader.js";

async function workbookBuffer(rows: (string | number)[][]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Clientes");
  for (const row of rows) sheet.addRow(row);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe("readClientImportWorkbook", () => {
  it("lee filas de datos y no devuelve el contenido de CLAVE", async () => {
    const buffer = await workbookBuffer([
      ["CLIENTE", "CUIT", "CLAVE", "MEDIO DE PAGO", "TELEFONO"],
      ["Cliente Ficticio", "20123456786", "NO-DEBE-SALIR", "QR", "11 1234-5678"],
    ]);

    const result = await readClientImportWorkbook(buffer);
    expect(result).toEqual({
      ok: true,
      rows: [
        {
          excelRow: 2,
          cliente: "Cliente Ficticio",
          cuit: "20123456786",
          medioDePago: "QR",
          telefono: "11 1234-5678",
          email: "",
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("NO-DEBE-SALIR");
  });

  it("lee EMAIL cuando viene después de TELEFONO", async () => {
    const buffer = await workbookBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO", "EMAIL"],
      ["Cliente Ficticio", "20123456786", "QR", "", "Cliente@Ficticio.TEST"],
    ]);
    const result = await readClientImportWorkbook(buffer);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.rows[0]?.email).toBe("Cliente@Ficticio.TEST");
  });

  it("acepta encabezados sin CLAVE y CUIT numérico de Excel", async () => {
    const buffer = await workbookBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Cliente Ficticio", 20123456786, "LINK", ""],
    ]);
    const result = await readClientImportWorkbook(buffer);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.rows[0]?.cuit).toBe("20123456786");
  });

  it("hoja solo con encabezados devuelve cero filas", async () => {
    const buffer = await workbookBuffer([["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"]]);
    expect(await readClientImportWorkbook(buffer)).toEqual({ ok: true, rows: [] });
  });

  it("rechaza hoja vacía, encabezados distintos y archivo ilegible", async () => {
    const empty = new ExcelJS.Workbook();
    empty.addWorksheet("Vacia");
    const emptyBuffer = Buffer.from(await empty.xlsx.writeBuffer());

    const badHeaders = await workbookBuffer([
      ["nombre", "cuit", "clave"],
      ["X", "20123456786", "secreto"],
    ]);

    expect(await readClientImportWorkbook(emptyBuffer)).toEqual({
      ok: false,
      message: IMPORT_FILE_MESSAGES.emptySheet,
    });
    expect(await readClientImportWorkbook(badHeaders)).toEqual({
      ok: false,
      message: IMPORT_FILE_MESSAGES.badHeaders,
    });
    expect(await readClientImportWorkbook(Buffer.from("esto no es un excel"))).toEqual({
      ok: false,
      message: IMPORT_FILE_MESSAGES.unreadable,
    });
  });
});
