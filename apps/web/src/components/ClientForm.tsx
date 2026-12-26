import { useEffect, useState, type FormEvent } from "react";
import {
  type ClientFieldErrors,
  formatCuit,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  validateClientInput,
} from "@vep/business-rules";
import type { ClientDetail, PaymentMethod } from "@vep/shared";
import { apiErrorMessage, createClient, getClient, loginRedirectPath, updateClient } from "../lib/api";
import { useSession } from "../lib/use-session";
import { AppHeader, SessionPending } from "./AppHeader";

type Values = {
  name: string;
  cuit: string;
  phone: string;
  email: string;
  preferredPaymentMethod: PaymentMethod | "";
};

const EMPTY: Values = { name: "", cuit: "", phone: "", email: "", preferredPaymentMethod: "" };

function valuesOf(client: ClientDetail): Values {
  return {
    name: client.name,
    cuit: formatCuit(client.cuit),
    phone: client.phone ?? "",
    email: client.email ?? "",
    preferredPaymentMethod: client.preferredPaymentMethod,
  };
}

/** Alta (sin `clientId`) o edición (con `clientId`, tomado de ?id= en la URL). */
export function ClientForm({ mode }: { mode: "create" | "edit" }) {
  const session = useSession();
  const [clientId, setClientId] = useState<string | null>(null);
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<ClientFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode !== "edit" || session.status !== "ready") return;
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      setError(apiErrorMessage("NOT_FOUND"));
      setLoading(false);
      return;
    }
    setClientId(id);
    getClient(id).then((result) => {
      if (result.ok) {
        setClient(result.data);
        setValues(valuesOf(result.data));
      } else if (result.error === "UNAUTHENTICATED") {
        window.location.replace(loginRedirectPath(result.sessionEnded));
      } else {
        setError(apiErrorMessage(result.error));
      }
      setLoading(false);
    });
  }, [mode, session.status]);

  function update<K extends keyof Values>(field: K, value: Values[K]) {
    setValues((v) => ({ ...v, [field]: value }));
    setFieldErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const validation = validateClientInput(values, { requireAll: true });
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setError("Revisá los datos marcados.");
      return;
    }

    setSaving(true);
    const payload = {
      name: values.name,
      cuit: values.cuit,
      phone: values.phone,
      email: values.email,
      preferredPaymentMethod: values.preferredPaymentMethod as PaymentMethod,
    };
    const result = clientId ? await updateClient(clientId, payload) : await createClient(payload);
    if (result.ok) {
      window.location.assign(`/clientes?aviso=${clientId ? "actualizado" : "creado"}`);
      return;
    }
    if (result.error === "UNAUTHENTICATED") {
      window.location.replace(loginRedirectPath(result.sessionEnded));
      return;
    }
    setFieldErrors(result.fieldErrors ?? {});
    setError(apiErrorMessage(result.error));
    setSaving(false);
  }

  async function toggleActive() {
    if (!client) return;
    setSaving(true);
    setError(null);
    const result = await updateClient(client.id, { isActive: !client.isActive });
    if (result.ok) {
      setClient(result.data);
      setNotice(result.data.isActive ? "Cliente reactivado." : "Cliente desactivado. Ya no aparece en la lista de activos.");
    } else if (result.error === "UNAUTHENTICATED") {
      window.location.replace(loginRedirectPath(result.sessionEnded));
      return;
    } else {
      setError(apiErrorMessage(result.error));
    }
    setSaving(false);
  }

  if (session.status !== "ready") return <SessionPending state={session} />;

  const title = mode === "edit" ? "Editar cliente" : "Nuevo cliente";
  const canEdit = mode === "create" || client !== null;

  return (
    <>
      <AppHeader me={session.me} current="clientes" />

      <section className="page-head">
        <div>
          <p className="eyebrow">
            <a href="/clientes">Clientes</a>
          </p>
          <h1>{title}</h1>
        </div>
      </section>

      <div className="panel form-panel">
        {loading && <p className="muted">Cargando cliente…</p>}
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

        {!loading && canEdit && (
          <form method="post" onSubmit={handleSubmit} noValidate>
            {client && (
              <p className="muted">
                Estado:{" "}
                <span className={client.isActive ? "status status-active" : "status status-inactive"}>
                  {client.isActive ? "Activo" : "Inactivo"}
                </span>
              </p>
            )}

            <TextField
              id="name"
              label="Nombre o razón social"
              value={values.name}
              error={fieldErrors.name}
              maxLength={200}
              autoComplete="off"
              onChange={(v) => update("name", v)}
            />
            <TextField
              id="cuit"
              label="CUIT"
              hint="11 números, con o sin guiones."
              value={values.cuit}
              error={fieldErrors.cuit}
              maxLength={20}
              inputMode="numeric"
              autoComplete="off"
              onChange={(v) => update("cuit", v)}
            />
            <TextField
              id="phone"
              label="Celular (opcional)"
              hint="Con código de área, por ejemplo 11 1234-5678. Más adelante servirá para enviar el QR o VEP."
              value={values.phone}
              error={fieldErrors.phone}
              maxLength={30}
              inputMode="tel"
              autoComplete="off"
              onChange={(v) => update("phone", v)}
            />
            <TextField
              id="email"
              label="Email (opcional)"
              hint="Más adelante servirá para enviar el QR o VEP a quienes no usan WhatsApp."
              value={values.email}
              error={fieldErrors.email}
              maxLength={254}
              inputMode="email"
              autoComplete="off"
              onChange={(v) => update("email", v)}
            />

            <fieldset
              className="field radio-group"
              aria-invalid={fieldErrors.preferredPaymentMethod ? true : undefined}
              aria-describedby={fieldErrors.preferredPaymentMethod ? "payment-error" : undefined}
            >
              <legend>Medio de pago preferido</legend>
              {PAYMENT_METHODS.map((method) => (
                <label key={method} className="radio">
                  <input
                    type="radio"
                    name="preferredPaymentMethod"
                    value={method}
                    checked={values.preferredPaymentMethod === method}
                    onChange={() => update("preferredPaymentMethod", method)}
                  />
                  {PAYMENT_METHOD_LABELS[method]}
                </label>
              ))}
              {fieldErrors.preferredPaymentMethod && (
                <span id="payment-error" className="field-error">
                  {fieldErrors.preferredPaymentMethod}
                </span>
              )}
            </fieldset>

            <div className="form-actions">
              <button className="button" type="submit" disabled={saving}>
                {saving ? "Guardando…" : mode === "edit" ? "Guardar cambios" : "Crear cliente"}
              </button>
              <a className="button button-secondary" href="/clientes">
                Cancelar
              </a>
              {client && (
                <button className="button button-secondary push-right" type="button" onClick={toggleActive} disabled={saving}>
                  {client.isActive ? "Desactivar cliente" : "Reactivar cliente"}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  maxLength: number;
  inputMode?: "numeric" | "tel" | "email";
  autoComplete?: string;
  onChange: (value: string) => void;
};

function TextField({ id, label, value, error, hint, maxLength, inputMode, autoComplete, onChange }: TextFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        value={value}
        maxLength={maxLength}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="field-error">
          {error}
        </span>
      )}
    </div>
  );
}
