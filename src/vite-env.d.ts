/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Address of the API when it isn't served from this site's own address (see shared/src/config/runtime.ts) */
  readonly VITE_API_URL?: string;
  /** Optional Sentry DSN for browser error reporting (public value, safe to ship in the bundle). */
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_ENVIRONMENT?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
