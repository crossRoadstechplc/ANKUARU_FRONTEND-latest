import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command }) => ({
  server: {
    host: "::",
    port: 8080,
    // In development the browser calls /api on this server, which forwards it to
    // the local API. Works from any address (localhost, the LAN IP, a phone)
    // without exposing the API itself on the network.
    proxy: { "/api": { target: process.env["DEV_API_TARGET"] ?? "http://localhost:4000" } },
  },
  resolve: {
    alias: { "@": `${import.meta.dirname}/src` },
    dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Pages load on demand, route by route. Pending skeletons stay with the
      // route itself (they are not split), so they can show while a page loads.
      router: {
        codeSplittingOptions: {
          defaultBehavior: [["component"], ["errorComponent"], ["notFoundComponent"]],
        },
      },
      // Keep server-only modules out of the client bundle.
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
    }),
    // Nitro packages the production server. With no preset it builds a Node
    // server, or detects the host (Vercel, Netlify, Cloudflare, ...) from its
    // environment; set NITRO_PRESET to choose one explicitly.
    ...(command === "build" ? [nitro()] : []),
    viteReact(),
  ],
}));
