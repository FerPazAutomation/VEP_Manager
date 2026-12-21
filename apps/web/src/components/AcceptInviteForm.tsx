import { useEffect, useState, type FormEvent } from "react";
import type { InvitationPreviewResponse } from "@vep/shared";
import { acceptInvitation, apiErrorMessage, getInvitationPreview } from "../lib/api";
import { roleLabel } from "../lib/roles";

export function AcceptInviteForm() {
  const [token, setToken] = useState<string | null>(null);
  const [preview, setPreview] = useState<InvitationPreviewResponse | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const value = new URLSearchParams(window.location.search).get("token");
    setToken(value);
    if (!value) {
      setError("Falta el enlace de invitación.");
      setLoading(false);
      return;
    }
    getInvitationPreview(value).then((result) => {
      if (result.ok) setPreview(result.data);
      else setError(apiErrorMessage(result.error));
      setLoading(false);
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !preview) return;
    setError(null);
    if (!preview.accountExists && password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSaving(true);
    const result = await acceptInvitation({ token, password });
    if (result.ok) {
      window.location.assign("/bienvenida");
      return;
    }
    setError(apiErrorMessage(result.error));
    setPassword("");
    setConfirm("");
    setSaving(false);
  }

  if (loading) return <p className="muted">Cargando invitación…</p>;
  if (!preview) {
    return (
      <p className="alert" role="alert">
        {error ?? "Esa invitación no es válida o ya no está disponible."}
      </p>
    );
  }

  return (
    <form method="post" onSubmit={handleSubmit}>
      <p className="muted">
        Te invitaron a <strong>{preview.organizationName}</strong> como {roleLabel(preview.role)}. El email es{" "}
        {preview.email}.
      </p>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <div className="field">
        <label htmlFor="invite-password">
          {preview.accountExists ? "Tu contraseña actual" : "Elegí una contraseña"}
        </label>
        <input
          id="invite-password"
          type="password"
          autoComplete={preview.accountExists ? "current-password" : "new-password"}
          required
          minLength={preview.accountExists ? 1 : 12}
          maxLength={256}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {!preview.accountExists && <p className="field-hint">Mínimo 12 caracteres. Es la clave del panel, no una clave fiscal.</p>}
      </div>
      {!preview.accountExists && (
        <div className="field">
          <label htmlFor="invite-password-confirm">Repetí la contraseña</label>
          <input
            id="invite-password-confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={256}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      )}
      <button className="button button-block" type="submit" disabled={!hydrated || saving}>
        {saving ? "Ingresando…" : "Aceptar invitación"}
      </button>
    </form>
  );
}
