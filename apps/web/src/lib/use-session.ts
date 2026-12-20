import { useEffect, useState } from "react";
import type { AuthMeResponse } from "@vep/shared";
import { getMe, loginRedirectPath } from "./api";

export type SessionState =
  | { status: "loading" }
  | { status: "ready"; me: AuthMeResponse }
  | { status: "error"; message: string };

/** Carga la sesión actual. Sin sesión válida, manda al login. */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: "loading" });

  useEffect(() => {
    getMe().then((result) => {
      if (result.ok) {
        setState({ status: "ready", me: result.data });
      } else if (result.error === "UNAUTHENTICATED") {
        window.location.replace(loginRedirectPath(result.sessionEnded));
      } else {
        setState({
          status: "error",
          message: "No pudimos cargar tus datos. Probá de nuevo en un momento.",
        });
      }
    });
  }, []);

  return state;
}
