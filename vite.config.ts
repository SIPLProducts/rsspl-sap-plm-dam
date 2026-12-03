import { defineConfig, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
// Dev only: the same server-side SAP gateway the DAM app server runs in production.
import { createSapGateway, sapGatewayMiddleware } from "./server/sapGateway.mjs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    {
      name: "dam-sap-gateway",
      configureServer(server: ViteDevServer) {
        // Without server-held settings access the preview uses direct tunnel mode instead.
        if (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.MIDDLEWARE_URL) {
          server.middlewares.use(sapGatewayMiddleware(createSapGateway(process.env)));
        }
      },
    },
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "pwa-icon-192.png", "pwa-icon-512.png"],
      manifest: {
        name: "SAP Plant Maintenance",
        short_name: "Plant PM",
        description: "SAP Plant Maintenance Management System",
        theme_color: "#1e3a5f",
        background_color: "#0f172a",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          {
            src: "/pwa-icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // The main application bundle exceeds Workbox's default 2 MiB limit.
        // Keep a bounded allowance so service-worker generation can finish.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/~oauth/, /^\/api\//],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
      },
    }),
  ].filter(Boolean),
  optimizeDeps: {
    // Prebundle both renderer entry points together to avoid discovering
    // react-dom (flushSync) later and invalidating an already mounted React.
    include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "sweetalert2"],
  },
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
