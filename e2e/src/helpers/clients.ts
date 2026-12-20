import { expect, test, type Page } from "@playwright/test";
import { cuitCheckDigit, formatCuit } from "@vep/business-rules";
import type { ClientDetail, CreateClientRequest } from "@vep/shared";
import { E2E_WEB_URL } from "../env";

/**
 * CUIT ficticio y válido, distinto en cada llamada: así los tests que crean clientes
 * no chocan entre sí (corren en paralelo) ni con los clientes sembrados.
 */
export function uniqueCuit(): string {
  for (;;) {
    const firstTen = `20${String(Math.floor(10_000_000 + Math.random() * 89_999_999))}`;
    const digit = cuitCheckDigit(firstTen);
    if (digit !== null) return formatCuit(`${firstTen}${digit}`);
  }
}

/** Nombre único y reconocible en el listado. Incluye el worker para no chocar en paralelo. */
export function uniqueClientName(prefix: string): string {
  const worker = test.info().workerIndex;
  return `${prefix} w${worker}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Crea un cliente por API con la sesión del navegador (atajo para preparar datos;
 * lo que se prueba es la pantalla). Pasa por el proxy /api igual que la web.
 */
export async function createClientViaApi(page: Page, client: CreateClientRequest): Promise<ClientDetail> {
  const response = await page.request.post("/api/clients", {
    data: client,
    headers: { origin: E2E_WEB_URL },
  });
  expect(response.status(), "crear cliente de prueba por API").toBe(201);
  return (await response.json()) as ClientDetail;
}
