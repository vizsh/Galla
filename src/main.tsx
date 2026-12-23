import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/anek-latin/wght.css";
import "@fontsource/anek-devanagari/devanagari-600.css";
import "@fontsource/kalam/latin-400.css";
import "./index.css";
import "./styles/hero.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
