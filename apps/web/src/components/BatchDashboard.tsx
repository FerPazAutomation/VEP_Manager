import { useEffect, useState } from "react";
import { CONTACT_CHANNEL_LABELS, PAYMENT_METHOD_LABELS } from "@vep/business-rules";
import type { SimulatedBatchItem, SimulatedBatchResponse } from "@vep/shared";
import {
  apiErrorMessage,
  confirmSimulatedBatch,
  getSimulatedBatch,
  loginRedirectPath,
  markBatchItemSent,
} from "../lib/api";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";

type BatchState =
  | { status: "loading" }
  | { status: "ready"; batch: SimulatedBatchResponse }
  | { status: "error"; message: string };

function statusLabel(status: SimulatedBatchItem["status"]) {
  return status === "ENVIADO" ? "Enviado" : "Pendiente";
}

export function BatchDashboard() {
  const session = useSession();
  const [batch, setBatch] = useState<BatchState>({ status: "loading" });
  const [confirming, setConfirming] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (session.status !== "ready") return;
    let cancelled = false;
    getSimulatedBatch().then((result) => {
      if (cancelled) return;
      if (result.ok) setBatch({ status: "ready", batch: result.data });
      else if (result.error === "UNAUTHENTICATED") window.location.replace(loginRedirectPath(result.sessionEnded));
      else setBatch({ status: "error", message: apiErrorMessage(result.error) });
    });
    return () => {
      cancelled = true;
    };
  }, [session.status]);

  async function handleConfirm() {
    setConfirming(true);
    setActionError(null);
    const result = await confirmSimulatedBatch();
    setConfirming(false);
    if (result.ok) setBatch({ status: "ready", batch: result.data });
    else if (result.error === "UNAUTHENTICATED") window.location.replace(loginRedirectPath(result.sessionEnded));
    else setActionError(result.message ?? apiErrorMessage(result.error));
  }

  async function handleMarkSent(clientId: string) {
    setMarkingId(clientId);
    setActionError(null);
    const result = await markBatchItemSent(clientId);
    setMarkingId(null);
    if (result.ok) setBatch({ status: "ready", batch: result.data });
    else if (result.error === "UNAUTHENTICATED") window.location.replace(loginRedirectPath(result.sessionEnded));
    else setActionError(result.message ?? apiErrorMessage(result.error));
  }

  if (session.status !== "ready") return <SessionPending state={session} />;

  return (
    <>
      <AppHeader me={session.me} current="lotes" />

      <section className="page-head">
        <div>
          <p className="eyebrow">{session.me.organization.name}</p>
          <h1>Lote del mes</h1>
          <p className="muted">
            Vista simulada del proceso mensual. Este panel todavía no genera VEP ni QR y no pide claves fiscales. En el
            listado el CUIT se muestra oculto. Pendiente = este mes todavía no se marcó como enviado. Enviado = lo
            marcaste a mano; el panel no manda WhatsApp ni email. Instrumento = QR o VEP, según el medio de pago.
          </p>
        </div>
      </section>

      <p className="notice" role="status">
        Simulación: no se conecta a ARCA. Revisá la lista cliente + medio de pago y confirmá el lote. Después podés
        marcar a mano quién ya recibió el instrumento.
      </p>

      {batch.status === "loading" && <p className="muted">Cargando lote…</p>}
      {batch.status === "error" && (
        <p className="alert" role="alert">
          {batch.message}
        </p>
      )}
      {batch.status === "ready" && (
        <>
          <div className="cards batch-summary">
            <article className="panel card">
              <h2>Período</h2>
              <p>{batch.batch.period.label}</p>
            </article>
            <article className="panel card">
              <h2>Clientes del lote</h2>
              <p>{batch.batch.summary.total}</p>
            </article>
            <article className="panel card">
              <h2>Pendientes</h2>
              <p>{batch.batch.summary.pending}</p>
            </article>
            <article className="panel card">
              <h2>Enviados</h2>
              <p>{batch.batch.summary.sent}</p>
            </article>
          </div>

          {batch.batch.items.length > 0 && (
            <div className="panel batch-confirm">
              {batch.batch.confirmation ? (
                <p className="muted">
                  Lote confirmado por {batch.batch.confirmation.confirmedByName}. Todavía no se genera nada. El envío se
                  marca a mano.
                </p>
              ) : (
                <>
                  <p className="muted">Sin confirmación no hay procesamiento. Revisá la lista y dá el OK.</p>
                  <button className="button" type="button" onClick={handleConfirm} disabled={confirming}>
                    {confirming ? "Confirmando…" : "Confirmar lote"}
                  </button>
                </>
              )}
              {actionError && (
                <p className="alert" role="alert">
                  {actionError}
                </p>
              )}
            </div>
          )}

          <div className="panel table-panel">
            {batch.batch.items.length === 0 ? (
              <p className="muted">
                Todavía no hay clientes activos para el lote de este mes.{" "}
                <a href="/clientes">Cargalos o importá el Excel en Clientes</a>.
              </p>
            ) : (
              <table className="table table-stack" aria-label="Lote simulado del mes">
                <thead>
                  <tr>
                    <th scope="col">Cliente</th>
                    <th scope="col">Medio de pago</th>
                    <th scope="col">Instrumento</th>
                    <th scope="col">Contacto</th>
                    <th scope="col">Estado</th>
                    <th scope="col">CUIT</th>
                    <th scope="col">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {batch.batch.items.map((item) => (
                    <tr key={item.clientId}>
                      <td data-label="Cliente">{item.name}</td>
                      <td data-label="Medio de pago">{PAYMENT_METHOD_LABELS[item.preferredPaymentMethod]}</td>
                      <td data-label="Instrumento">{item.instrument}</td>
                      <td data-label="Contacto">{CONTACT_CHANNEL_LABELS[item.contactChannel]}</td>
                      <td data-label="Estado">
                        <span className={`status ${item.status === "ENVIADO" ? "status-sent" : "status-pending"}`}>
                          {statusLabel(item.status)}
                        </span>
                      </td>
                      <td className="mono" data-label="CUIT">
                        {item.cuitMasked}
                      </td>
                      <td data-label="Acciones">
                        {batch.batch.confirmation && item.status === "PENDIENTE" ? (
                          <button
                            className="button button-secondary"
                            type="button"
                            onClick={() => handleMarkSent(item.clientId)}
                            disabled={markingId === item.clientId}
                          >
                            {markingId === item.clientId ? "Marcando…" : "Marcar enviado"}
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
