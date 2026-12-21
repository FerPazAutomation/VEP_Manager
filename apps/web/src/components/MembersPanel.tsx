import { useEffect, useState, type FormEvent } from "react";
import type { MembershipRole, OrganizationInvitation, OrganizationMember } from "@vep/shared";
import {
  apiErrorMessage,
  createInvitation,
  listInvitations,
  listMembers,
  loginRedirectPath,
  revokeInvitation,
} from "../lib/api";
import { roleLabel } from "../lib/roles";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";

export function MembersPanel() {
  const session = useSession();
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MembershipRole>("ACCOUNTANT");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function reload() {
    const [membersResult, invitationsResult] = await Promise.all([listMembers(), listInvitations()]);
    if (!membersResult.ok) {
      if (membersResult.error === "UNAUTHENTICATED") {
        window.location.replace(loginRedirectPath(membersResult.sessionEnded));
        return;
      }
      setError(apiErrorMessage(membersResult.error));
      setLoading(false);
      return;
    }
    if (!invitationsResult.ok) {
      if (invitationsResult.error === "UNAUTHENTICATED") {
        window.location.replace(loginRedirectPath(invitationsResult.sessionEnded));
        return;
      }
      setError(apiErrorMessage(invitationsResult.error));
      setLoading(false);
      return;
    }
    setMembers(membersResult.data.members);
    setInvitations(invitationsResult.data.invitations);
    setLoading(false);
  }

  useEffect(() => {
    if (session.status !== "ready") return;
    if (session.me.role !== "ORG_ADMIN") {
      setLoading(false);
      return;
    }
    void reload();
  }, [session.status]);

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    setInviteUrl(null);
    const result = await createInvitation({ name, email, role });
    if (result.ok) {
      setInviteUrl(`${window.location.origin}/invitar?token=${encodeURIComponent(result.data.token)}`);
      setNotice("Invitación creada. Copiá el enlace ahora: no se vuelve a mostrar.");
      setName("");
      setEmail("");
      setRole("ACCOUNTANT");
      await reload();
    } else if (result.error === "UNAUTHENTICATED") {
      window.location.replace(loginRedirectPath(result.sessionEnded));
      return;
    } else {
      setError(apiErrorMessage(result.error));
    }
    setSaving(false);
  }

  async function handleRevoke(id: string) {
    setError(null);
    const result = await revokeInvitation(id);
    if (result.ok) {
      setNotice("Invitación revocada.");
      setInviteUrl(null);
      await reload();
    } else if (result.error === "UNAUTHENTICATED") {
      window.location.replace(loginRedirectPath(result.sessionEnded));
    } else {
      setError(apiErrorMessage(result.error));
    }
  }

  if (session.status !== "ready") return <SessionPending state={session} />;

  if (session.me.role !== "ORG_ADMIN") {
    return (
      <>
        <AppHeader me={session.me} current="miembros" />
        <p className="alert" role="alert">
          Solo la administración del estudio puede invitar miembros.
        </p>
      </>
    );
  }

  return (
    <>
      <AppHeader me={session.me} current="miembros" />

      <section className="page-head">
        <div>
          <p className="eyebrow">{session.me.organization.name}</p>
          <h1>Miembros</h1>
        </div>
      </section>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {inviteUrl && (
        <div className="panel form-panel">
          <label className="field" htmlFor="invite-url">
            Enlace de invitación
            <input id="invite-url" readOnly value={inviteUrl} />
          </label>
          <p className="muted">Mandalo por el canal que ya use el estudio. Vence en 7 días y sirve una sola vez.</p>
        </div>
      )}

      <div className="panel form-panel">
        <h2>Invitar</h2>
        <form method="post" onSubmit={handleInvite}>
          <div className="field">
            <label htmlFor="invite-name">Nombre</label>
            <input
              id="invite-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={200}
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="invite-email">Email</label>
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={254}
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="invite-role">Rol</label>
            <select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as MembershipRole)}>
              <option value="ACCOUNTANT">Contador/a</option>
              <option value="ORG_ADMIN">Administración del estudio</option>
            </select>
          </div>
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Creando…" : "Crear invitación"}
          </button>
        </form>
      </div>

      <section className="section">
        <h2 className="section-title">Equipo actual</h2>
        <div className="panel table-panel">
          {loading ? (
            <p className="muted">Cargando…</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Email</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.userId}>
                    <td>{member.name}</td>
                    <td>{member.email}</td>
                    <td>{roleLabel(member.role)}</td>
                    <td>{member.isActive ? "Activo" : "Inactivo"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">Invitaciones pendientes</h2>
        <div className="panel table-panel">
          {invitations.length === 0 ? (
            <p className="muted">No hay invitaciones pendientes.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Email</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((invitation) => (
                  <tr key={invitation.id}>
                    <td>{invitation.name}</td>
                    <td>{invitation.email}</td>
                    <td>{roleLabel(invitation.role)}</td>
                    <td>{invitation.status === "pending" ? "Pendiente" : "Vencida"}</td>
                    <td>
                      <button className="button button-ghost-ink" type="button" onClick={() => handleRevoke(invitation.id)}>
                        Revocar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
