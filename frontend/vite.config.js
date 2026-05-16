import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/repo": { target: "http://localhost:5001", rewrite: (p) => p.replace(/^\/repo/, "") },
      "/ai": { target: "http://localhost:5002", rewrite: (p) => p.replace(/^\/ai/, "") },
      "/metrics-api": { target: "http://localhost:5003", rewrite: (p) => p.replace(/^\/metrics-api/, "") },
      "/notify-api": { target: "http://localhost:5004", rewrite: (p) => p.replace(/^\/notify-api/, "") },
      "/insight-api": { target: "http://localhost:5005", rewrite: (p) => p.replace(/^\/insight-api/, "") },
    },
  },
});
