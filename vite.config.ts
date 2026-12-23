import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { offline } from "./offline.ts";
import { shell } from "./shell.ts";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const whatsapp = (env.VITE_GALLA_WHATSAPP ?? "").replace(/\D/g, "");
  if (command === "build" && whatsapp.length < 10) {
    console.warn(
      "\n[galla] VITE_GALLA_WHATSAPP is not set: the page will have no WhatsApp link.\n",
    );
  }

  return {
    // "/" for Vercel, Netlify and custom domains; "/<repo>/" for a GitHub Pages project site.
    base: env.BASE_PATH || "/",
    plugins: [react(), tailwindcss(), shell(env.BASE_PATH || "/"), offline(env.BASE_PATH || "/")],
    build: {
      // The app's understanding is one large part, and it is loaded after the first screen.
      chunkSizeWarningLimit: 800,
      // Two pages: the landing page at / and the working app at /app/.
      rolldownOptions: {
        input: {
          main: fileURLToPath(new URL("./index.html", import.meta.url)),
          app: fileURLToPath(new URL("./app/index.html", import.meta.url)),
        },
      },
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  };
});
