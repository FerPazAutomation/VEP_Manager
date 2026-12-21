import { roleLabel } from "../lib/roles";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";

const UPCOMING = [
  { title: "Importar Excel", text: "Cargar el listado del estudio de una vez (sin claves fiscales)." },
  { title: "Lote del mes", text: "Revisar la lista cliente + medio de pago y confirmar antes de procesar." },
  { title: "Seguimiento", text: "Ver qué se generó, qué se envió y marcar PAGADO (pendiente de impacto)." },
];

export function WelcomePanel() {
  const session = useSession();
  if (session.status !== "ready") return <SessionPending state={session} />;

  const { me } = session;
  const firstName = me.user.name.split(" ")[0];

  return (
    <>
      <AppHeader me={me} current="inicio" />

      <section className="hero">
        <p className="eyebrow">{me.organization.name}</p>
        <h1>Hola, {firstName}</h1>
        <div className="accent-line" aria-hidden="true" />
        <p className="muted">
          Ingresaste como <span className="role-badge">{roleLabel(me.role)}</span>
        </p>
      </section>

      <section aria-labelledby="disponible" className="section">
        <h2 id="disponible" className="section-title">
          Disponible
        </h2>
        <div className="cards">
          <article className="panel card">
            <h3>Clientes</h3>
            <p className="muted">
              Alta y edición de clientes, CUIT, celular y medio de pago preferido. Este panel todavía no genera VEP ni QR.
            </p>
            <a className="button" href="/clientes">
              Ir a clientes
            </a>
          </article>
          {me.role === "ORG_ADMIN" && (
            <article className="panel card">
              <h3>Miembros</h3>
              <p className="muted">Invitá a la contadora u otras personas del estudio con un enlace de un solo uso.</p>
              <a className="button" href="/miembros">
                Ir a miembros
              </a>
            </article>
          )}
        </div>
      </section>

      <section aria-labelledby="proximos" className="section">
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
