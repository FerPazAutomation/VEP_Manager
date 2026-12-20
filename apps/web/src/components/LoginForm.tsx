import { useEffect, useState, type FormEvent } from "react";
import { getMe, login, loginErrorMessage } from "../lib/api";

const SESSION_ENDED_NOTICE = "Tu sesión terminó o no está activa. Iniciá sesión para continuar.";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // false en el HTML del servidor: evita enviar el formulario antes de que React tome el control.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    if (new URLSearchParams(window.location.search).get("motivo") === "sesion") {
      setNotice(SESSION_ENDED_NOTICE);
    }
    // Si ya hay una sesión válida, no tiene sentido mostrar el login.
    getMe().then((result) => {
      if (result.ok) window.location.replace("/bienvenida");
      else if (result.sessionEnded) {
        setNotice(SESSION_ENDED_NOTICE);
      }
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await login({ email, password });
    if (result.ok) {
      window.location.assign("/bienvenida");
      return;
    }

    setError(loginErrorMessage(result.error));
    setPassword("");
    setSubmitting(false);
  }

  return (
    // method="post": si el JS no cargara, el navegador nunca mandaría la contraseña en la URL.
    <form method="post" onSubmit={handleSubmit}>
      {notice && !error && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={256}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <button className="button button-block" type="submit" disabled={!hydrated || submitting}>
        {submitting ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
