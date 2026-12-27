import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

/** Runs api/analyze.ts during local use, so the whole app works from one command. */
function localServer(mode: string): Plugin {
  return {
    name: "local-server",
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), "GEMINI_");
      for (const [k, v] of Object.entries(env)) if (v) process.env[k] ??= v;
      server.middlewares.use("/api/analyze", async (req, res) => {
        try {
          const api = (await server.ssrLoadModule("/api/analyze.ts")) as typeof import("./api/analyze.js");
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const c of req) { size += (c as Buffer).length; if (size > 1_000_000) { res.statusCode = 413; res.end("{}"); return; } chunks.push(c as Buffer); }
          const url = `http://${req.headers.host ?? "localhost"}/api/analyze`;
          const out = req.method === "POST" ? await api.POST(new Request(url, { method: "POST", headers, body: Buffer.concat(chunks) })) : api.GET();
          res.statusCode = out.status;
          out.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(await out.text());
        } catch { res.statusCode = 500; res.end('{"error":"The AI check is not available right now."}'); }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localServer(mode), ...(mode === "preview" ? [viteSingleFile()] : [])],
  publicDir: mode === "preview" ? false : "public",
  build: { outDir: mode === "preview" ? "dist-preview" : "dist", chunkSizeWarningLimit: 2500 },
}));
