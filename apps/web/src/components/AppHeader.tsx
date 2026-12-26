import { useState } from "react";
import type { AuthMeResponse } from "@vep/shared";
import { logout } from "../lib/api";

export type AppSection = "inicio" | "clientes" | "lotes" | "auditoria" | "miembros";

const NAV: { section: AppSection; href: string; label: string; adminOnly?: boolean }[] = [
  { section: "inicio", href: "/bienvenida", label: "Inicio" },
  { section: "clientes", href: "/clientes", label: "Clientes" },
  { section: "lotes", href: "/lotes", label: "Lote del mes" },
  { section: "auditoria", href: "/auditoria", label: "Actividad" },
  { section: "miembros", href: "/miembros", label: "Miembros", adminOnly: true },
];

export function AppHeader({ me, current }: { me: AuthMeResponse; current: AppSection }) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    window.location.assign("/login");
  }

  return (
    <header className="topbar">
      <a className="brand" href="/bienvenida">
        <span className="brand-mark" aria-hidden="true">
          <span>V</span>M
        </span>
        <strong>VEP Manager</strong>
      </a>
      <nav className="topnav" aria-label="Secciones">
        {NAV.filter((item) => !item.adminOnly || me.role === "ORG_ADMIN").map((item) => (
          <a key={item.section} href={item.href} aria-current={item.section === current ? "page" : undefined}>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="topbar-user">
        <span className="muted">{me.user.email}</span>
        <button className="button button-ghost" type="button" onClick={handleLogout} disabled={loggingOut}>
          {loggingOut ? "Cerrando…" : "Cerrar sesión"}
        </button>
      </div>
    </header>
  );
}

/** Lo que se muestra mientras la sesión carga o si falló. */
export function SessionPending({ state }: { state: { status: "loading" } | { status: "error"; message: string } }) {
  if (state.status === "loading") return <p className="muted">Cargando…</p>;
  return (
    <p className="alert" role="alert">
      {state.message}
    </p>
  );
}
