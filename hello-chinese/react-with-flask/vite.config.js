import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { pageHeads } from "./scripts/pageHeads";
import { pagePaths } from "./src/site/pageInfo";

export default defineConfig({
  plugins: [react(), pageHeads(), {
    name: "preview-directory-index",
    configurePreviewServer(server) {
      // Vite preview otherwise falls back to the homepage for extensionless paths.
      server.middlewares.use((req, _res, next) => {
        const pathname = req.url.split("?")[0];
        const path = pagePaths.find(p => p.toLowerCase() === pathname.replace(/\/+$/, "").toLowerCase());
        if (path) req.url = path + "/index.html" + req.url.slice(pathname.length);
        next();
      });
    },
  }],
});
