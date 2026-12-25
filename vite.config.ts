import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

// The dev server streams SSR responses. When a browser tab closes or reloads
// mid-stream, Node emits ECONNRESET/EPIPE on the socket, and because nothing
// listens for it the whole process dies ("Emitted 'error' event on Socket").
// Swallow only those network-level errors in dev; everything else still throws.
function devSocketGuard() {
  const ignorable = (error: unknown) => {
    const code = (error as NodeJS.ErrnoException | null)?.code;
    return code === "ECONNRESET" || code === "EPIPE" || code === "ECANCELED";
  };

  return {
    name: "n-bites:dev-socket-guard",
    apply: "serve" as const,
    configureServer(server: {
      httpServer: {
        on: (event: string, cb: (...args: any[]) => void) => void;
      } | null;
    }) {
      const httpServer = server.httpServer;
      httpServer?.on("connection", (socket: any) => {
        socket.on("error", (error: unknown) => {
          if (!ignorable(error)) console.error("[dev] socket error:", error);
        });
      });
      httpServer?.on("clientError", (error: unknown, socket: any) => {
        if (ignorable(error)) socket?.destroy?.();
      });

      // Installed once per process: Vite re-runs configureServer on restarts.
      const state = globalThis as Record<string, unknown>;
      if (!state["__nBitesDevSocketGuard"]) {
        state["__nBitesDevSocketGuard"] = true;
        process.on("uncaughtException", (error) => {
          if (ignorable(error)) return;
          throw error;
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    tanstackStart({ server: { entry: "server" } }),
    nitro(),
    react(),
    tailwindcss(),
    tsconfigPaths(),
    devSocketGuard(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "supabase",
              test: /node_modules[\\/]@supabase[\\/]|src[\\/]lib[\\/]supabase-client\.ts/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
});
