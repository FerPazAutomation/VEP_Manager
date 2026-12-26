import { useState, type FormEvent } from "react";
import type { ClientImportResponse } from "@vep/shared";
import { apiErrorMessage, importClients, loginRedirectPath } from "../lib/api";

type ImportState =
  | { status: "idle" }
  | { status: "working" }
  | { status: "error"; message: string }
  | { status: "done"; result: ClientImportResponse };

export function ClientImport({ onImported }: { onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<ImportState>({ status: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setState({ status: "error", message: "Elegí un archivo Excel .xlsx." });
      return;
    }

    setState({ status: "working" });
    const result = await importClients(file);
    if (result.ok) {
      setState({ status: "done", result: result.data });
      onImported();
      return;
    }
    if (result.error === "UNAUTHENTICATED") {
      window.location.replace(loginRedirectPath(result.sessionEnded));
      return;
    }
    setState({
      status: "error",
      message: result.error === "INVALID_IMPORT_FILE" ? (result.message ?? apiErrorMessage(result.error)) : apiErrorMessage(result.error),
    });
  }

  return (
    <section className="panel import-panel" aria-labelledby="import-title">
      <h2 id="import-title">Importar Excel</h2>
      <p className="muted">
        Subí el listado del estudio en .xlsx. Encabezados: CLIENTE, CUIT, MEDIO DE PAGO y TELEFONO. CLAVE es opcional y
        se ignora: no se guarda. EMAIL es opcional y va después de TELEFONO. Medios aceptados: QR, LINK o BANELCO.
      </p>
      <p>
        <a href="/plantillas/clientes-vep-manager.xlsx">Descargar plantilla de ejemplo</a>
      </p>

      <form method="post" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="import-file">Archivo Excel (.xlsx)</label>
          <input
            id="import-file"
            name="file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </div>
        <button className="button" type="submit" disabled={state.status === "working"}>
          {state.status === "working" ? "Importando…" : "Importar clientes"}
        </button>
      </form>

      {state.status === "error" && (
        <p className="alert" role="alert">
          {state.message}
        </p>
      )}

      {state.status === "done" && (
        <div className="import-summary" aria-live="polite">
          <h3>Resultado de la importación</h3>
          <p>
            Importadas: {state.result.imported} (nuevas: {state.result.created}, actualizadas: {state.result.updated}).
            Rechazadas: {state.result.rejected}.
          </p>
          {state.result.rejections.length > 0 && (
            <ul>
              {state.result.rejections.map((rejection) => (
                <li key={`${rejection.row}-${rejection.reason}`}>
                  Fila {rejection.row}: {rejection.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
