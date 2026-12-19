import { useEffect, useState } from "react";

type HealthState = "checking" | "ok" | "down";

export function FoundationStatus() {
  const [health, setHealth] = useState<HealthState>("checking");

  useEffect(() => {
    const controller = new AbortController();

    fetch("http://127.0.0.1:3001/health", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          setHealth("down");
          return;
        }
        const body = (await response.json()) as { status?: string };
        setHealth(body.status === "ok" ? "ok" : "down");
      })
      .catch(() => {
        setHealth("down");
      });

    return () => controller.abort();
  }, []);

  if (health === "checking") {
    return <p>Comprobando API local…</p>;
  }

  if (health === "ok") {
    return <p>API local respondió: ok.</p>;
  }

  return (
    <p>
      No se pudo contactar la API en <code>http://127.0.0.1:3001/health</code>.
      Levantala con <code>pnpm dev:api</code>.
    </p>
  );
}
