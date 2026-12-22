/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Digits of the team's WhatsApp number with country code, e.g. 919800000000. */
  readonly VITE_GALLA_WHATSAPP?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
