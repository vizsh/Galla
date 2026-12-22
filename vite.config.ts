import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const whatsapp = (env.VITE_GALLA_WHATSAPP ?? "").replace(/\D/g, "");
  if (command === "build" && whatsapp.length < 10) {
    console.warn(
      "\n[galla] VITE_GALLA_WHATSAPP is not set: the Start on WhatsApp buttons will scroll to the #start section.\n",
    );
  }

  return {
    // "/" for Vercel, Netlify and custom domains; "/<repo>/" for a GitHub Pages project site.
    base: env.BASE_PATH || "/",
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  };
});
