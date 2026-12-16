import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// A pagina atualizar/index.html faz o GitHub Pages servir /atualizar sem 404,
// com o mesmo aplicativo e o card de atualizacao aberto sobre o site.
export default defineConfig({
  plugins: [react()],
  base: "/noponto-website/",
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        atualizar: resolve(__dirname, "atualizar/index.html"),
      },
    },
  },
});
