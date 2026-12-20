import { defineConfig } from "astro/config";
import react from "@astrojs/react";

const apiTarget = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:3001";

export default defineConfig({
  integrations: [react()],
  devToolbar: {
    // Apagada por defecto: en una ventana baja tapa el botón Ingresar. Se puede prender con ASTRO_DEV_TOOLBAR=true.
    enabled: process.env.ASTRO_DEV_TOOLBAR === "true",
  },
  redirects: {
    "/": "/bienvenida",
  },
  server: {
    port: 4321,
  },
  vite: {
    server: {
      // Mismo origen para navegador y API: la cookie de sesión (SameSite=Lax) viaja sin CORS.
      // Solo aplica a `astro dev`; el despliegue necesitará un reverse proxy equivalente.
      proxy: {
        "/api": {
          target: apiTarget,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  },
});
