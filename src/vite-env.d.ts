/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TOUR_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
