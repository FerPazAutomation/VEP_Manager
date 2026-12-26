import { useEffect, useState } from "react";
import { PAYMENT_METHOD_LABELS } from "@vep/business-rules";
import type { ClientListItem, ClientStatusFilter } from "@vep/shared";
import { apiErrorMessage, listClients, loginRedirectPath } from "../lib/api";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";
import { ClientImport } from "./ClientImport";

const FILTERS: { value: ClientStatusFilter; label: string }[] = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
  { value: "all", label: "Todos" },
];

const EMPTY_MESSAGES: Record<ClientStatusFilter, string> = {
  active: "Todavía no hay clientes activos. Cargá el primero con “Nuevo cliente”.",
  inactive: "No hay clientes desactivados.",
  all: "Todavía no hay clientes. Cargá el primero con “Nuevo cliente”.",
};

type ListState =
  | { status: "loading" }
  | { status: "ready"; clients: ClientListItem[] }
  | { status: "error"; message: string };

export function ClientsList() {
  const session = useSession();
  const [filter, setFilter] = useState<ClientStatusFilter>("active");
  const [list, setList] = useState<ListState>({ status: "loading" });
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const aviso = new URLSearchParams(window.location.search).get("aviso");
    if (aviso === "creado") setNotice("Cliente creado.");
    if (aviso === "actualizado") setNotice("Cambios guardados.");
  }, []);

  useEffect(() => {
    if (session.status !== "ready") return;
    let cancelled = false;
    setList({ status: "loading" });
    listClients(filter).then((result) => {
      if (cancelled) return;
      if (result.ok) setList({ status: "ready", clients: result.data.clients });
      else if (result.error === "UNAUTHENTICATED") window.location.replace(loginRedirectPath(result.sessionEnded));
      else setList({ status: "error", message: apiErrorMessage(result.error) });
    });
    return () => {
      cancelled = true;
    };
  }, [session.status, filter, reloadToken]);

  if (session.status !== "ready") return <SessionPending state={session} />;

  return (
    <>
      <AppHeader me={session.me} current="clientes" />

      <section className="page-head">
        <div>
          <p className="eyebrow">{session.me.organization.name}</p>
          <h1>Clientes</h1>
          <p className="muted">En el listado el CUIT se muestra oculto. Al editar se ve completo.</p>
        </div>
        <a className="button" href="/clientes/nuevo">
          Nuevo cliente
        </a>
      </section>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      <ClientImport onImported={() => setReloadToken((n) => n + 1)} />

      <div className="filters" role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className="filter"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="panel table-panel">
        {list.status === "loading" && <p className="muted">Cargando clientes…</p>}
        {list.status === "error" && (
          <p className="alert" role="alert">
            {list.message}
          </p>
        )}
        {list.status === "ready" && list.clients.length === 0 && <p className="muted">{EMPTY_MESSAGES[filter]}</p>}
        {list.status === "ready" && list.clients.length > 0 && (
          <table className="table" aria-label="Clientes">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">CUIT</th>
                <th scope="col">Celular</th>
                <th scope="col">Email</th>
                <th scope="col">Medio de pago</th>
                <th scope="col">Estado</th>
                <th scope="col">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.clients.map((client) => (
                <tr key={client.id}>
                  <td>{client.name}</td>
                  <td className="mono">{client.cuitMasked}</td>
                  <td>{client.phone ?? <span className="muted">—</span>}</td>
                  <td>{client.email ?? <span className="muted">—</span>}</td>
                  <td>{PAYMENT_METHOD_LABELS[client.preferredPaymentMethod]}</td>
                  <td>
                    <span className={client.isActive ? "status status-active" : "status status-inactive"}>
                      {client.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <a href={`/clientes/editar?id=${encodeURIComponent(client.id)}`} aria-label={`Editar ${client.name}`}>
                      Editar
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
