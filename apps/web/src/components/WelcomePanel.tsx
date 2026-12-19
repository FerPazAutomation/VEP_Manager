import { useEffect, useState } from "react";
import type { AuthMeResponse } from "@vep/shared";
import { getMe, logout } from "../lib/api";
import { roleLabel } from "../lib/roles";

type State =
  | { status: "loading" }
  | { status: "ready"; me: AuthMeResponse }
  | { status: "error"; message: string };

const UPCOMING = [
  { title: "Clientes", text: "Importar el listado del estudio (sin claves fiscales) y editar el medio de pago preferido." },
  { title: "Lote del mes", text: "Revisar la lista cliente + medio de pago y confirmar antes de procesar." },
  { title: "Seguimiento", text: "Ver qué se generó, qué se envió y marcar PAGADO (pendiente de impacto)." },
];

export function WelcomePanel() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    getMe().then((result) => {
      if (result.ok) {
        setState({ status: "ready", me: result.data });
      } else if (result.error === "UNAUTHENTICATED") {
        window.location.replace("/login?motivo=sesion");
      } else {
        setState({
          status: "error",
          message: "No pudimos cargar tus datos. Revisá que la API esté levantada y recargá la página.",
        });
      }
    });
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    window.location.assign("/login");
  }

  if (state.status === "loading") {
    return <p className="muted">Cargando…</p>;
  }

  if (state.status === "error") {
    return (
      <p className="alert" role="alert">
        {state.message}
      </p>
    );
  }

  const { me } = state;
  const firstName = me.user.name.split(" ")[0];

  return (
    <>
      <header className="topbar">
        <a className="brand" href="/bienvenida">
          <span className="brand-mark" aria-hidden="true">
            <span>V</span>M
          </span>
          <strong>VEP Manager</strong>
        </a>
        <div className="topbar-user">
          <span className="muted">{me.user.email}</span>
          <button className="button button-ghost" type="button" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? "Cerrando…" : "Cerrar sesión"}
          </button>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">{me.organization.name}</p>
        <h1>Hola, {firstName}</h1>
        <div className="accent-line" aria-hidden="true" />
        <p className="muted">
          Ingresaste como <span className="role-badge">{roleLabel(me.role)}</span>
        </p>
      </section>

      <section aria-labelledby="proximos">
        <h2 id="proximos" className="section-title">
          Lo que viene en el panel
        </h2>
        <div className="cards">
          {UPCOMING.map((item) => (
            <article key={item.title} className="panel card">
              <h3>{item.title}</h3>
              <p className="muted">{item.text}</p>
              <span className="soon">Próximamente</span>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
