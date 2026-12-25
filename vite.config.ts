import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/ic-physics-lab/" : "/",
  plugins: [react()],
  server: { port: 5174 },
  build: { outDir: "dist", emptyOutDir: true },
});
