import { useEffect, useState } from "react";
import { PAYMENT_METHOD_LABELS } from "@vep/business-rules";
import type { SimulatedBatchResponse } from "@vep/shared";
import { apiErrorMessage, getSimulatedBatch, loginRedirectPath } from "../lib/api";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";

type BatchState =
  | { status: "loading" }
  | { status: "ready"; batch: SimulatedBatchResponse }
  | { status: "error"; message: string };

export function BatchDashboard() {
  const session = useSession();
  const [batch, setBatch] = useState<BatchState>({ status: "loading" });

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
            listado el CUIT se muestra oculto. Pendiente = este mes todavía no se generó. Instrumento = QR o VEP, según
            el medio de pago.
          </p>
        </div>
      </section>

      <p className="notice" role="status">
        Simulación: no se conecta a ARCA. Cuando exista generación, el lote se confirmará con la lista cliente + medio
        de pago antes de procesar.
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
          </div>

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
                    <th scope="col">Estado</th>
                    <th scope="col">CUIT</th>
                  </tr>
                </thead>
                <tbody>
                  {batch.batch.items.map((item) => (
                    <tr key={item.clientId}>
                      <td data-label="Cliente">{item.name}</td>
                      <td data-label="Medio de pago">{PAYMENT_METHOD_LABELS[item.preferredPaymentMethod]}</td>
                      <td data-label="Instrumento">{item.instrument}</td>
                      <td data-label="Estado">
                        <span className="status status-pending">Pendiente</span>
                      </td>
                      <td className="mono" data-label="CUIT">
                        {item.cuitMasked}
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
