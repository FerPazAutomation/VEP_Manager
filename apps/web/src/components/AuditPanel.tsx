import { useEffect, useState } from "react";
import type { AuditEvent } from "@vep/shared";
import { apiErrorMessage, listAuditEvents, loginRedirectPath } from "../lib/api";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";

type AuditState =
  | { status: "loading" }
  | { status: "ready"; events: AuditEvent[] }
  | { status: "error"; message: string };

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
}

export function AuditPanel() {
  const session = useSession();
  const [audit, setAudit] = useState<AuditState>({ status: "loading" });

  useEffect(() => {
    if (session.status !== "ready") return;
    let cancelled = false;
    listAuditEvents().then((result) => {
      if (cancelled) return;
      if (result.ok) setAudit({ status: "ready", events: result.data.events });
      else if (result.error === "UNAUTHENTICATED") window.location.replace(loginRedirectPath(result.sessionEnded));
      else setAudit({ status: "error", message: apiErrorMessage(result.error) });
    });
    return () => {
      cancelled = true;
    };
  }, [session.status]);

  if (session.status !== "ready") return <SessionPending state={session} />;

  return (
    <>
      <AppHeader me={session.me} current="auditoria" />

      <section className="page-head">
        <div>
          <p className="eyebrow">{session.me.organization.name}</p>
          <h1>Actividad</h1>
          <p className="muted">Lo último que pasó en este estudio. Se muestran las últimas 50 acciones.</p>
        </div>
      </section>

      <div className="panel table-panel">
        {audit.status === "loading" && <p className="muted">Cargando actividad…</p>}
        {audit.status === "error" && (
          <p className="alert" role="alert">
            {audit.message}
          </p>
        )}
        {audit.status === "ready" && audit.events.length === 0 && (
          <p className="muted">Todavía no hay acciones registradas en este estudio.</p>
        )}
        {audit.status === "ready" && audit.events.length > 0 && (
          <table className="table" aria-label="Actividad del estudio">
            <thead>
              <tr>
                <th scope="col">Cuándo</th>
                <th scope="col">Quién</th>
                <th scope="col">Qué pasó</th>
              </tr>
            </thead>
            <tbody>
              {audit.events.map((event) => (
                <tr key={event.id}>
                  <td>{formatWhen(event.createdAt)}</td>
                  <td>{event.actorName ?? "—"}</td>
                  <td>{event.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
