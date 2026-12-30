import { existsSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const https = existsSync("certs/cert.pem")
  ? { cert: readFileSync("certs/cert.pem"), key: readFileSync("certs/key.pem") }
  : undefined;

const CONTENT_POLICY = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "connect-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

// MediaPipe posts usage metrics to Google every 60 seconds and has no switch for it. This policy blocks the request.
const ownHostOnly: Plugin = {
  name: "own-host-only",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CONTENT_POLICY }, injectTo: "head-prepend" },
  ],
};

export default defineConfig({
  plugins: [ownHostOnly],
  base: "./",
  preview: { host: true, port: 8446, strictPort: true, https, allowedHosts: [".ts.net"] },
  test: { include: ["tests/**/*.test.ts"] },
});
