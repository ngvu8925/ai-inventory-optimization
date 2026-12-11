import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev: frontend ở 5173, proxy /api -> FastAPI 8000 (bỏ tiền tố /api).
const backend = "http://127.0.0.1:8000";
const artifactProxy = {
  "/demo": backend,
  "/report": backend,
  "/slides": backend,
  "/download": backend,
  "/docs-assets": backend,
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      ...artifactProxy,
      "/api": {
        target: backend,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  preview: {
    port: 4173,
    // `npm run preview` cũng proxy /api để bản build chạy được với backend local.
    proxy: {
      ...artifactProxy,
      "/api": {
        target: backend,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
