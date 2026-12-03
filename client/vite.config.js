import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' };

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  server: { headers, proxy: { '/api': 'http://127.0.0.1:5000' } },
  preview: { headers, proxy: { '/api': 'http://127.0.0.1:5000' } },
});
