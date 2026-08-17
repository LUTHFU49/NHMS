// TanStack Start/Vite configuration for NHHMS.
// The Lovable MCP plugin is intentionally not enabled here because its
// route-directory containment check is incompatible with Windows paths.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const config = {
  // Vite 8 supports native tsconfig path resolution. The current Lovable
  // config typings do not expose the resolve option, so the config object
  // is passed through as a compatible runtime config.
  resolve: { tsconfigPaths: true },
  tanstackStart: {
    server: { entry: "server" },
  },
};

export default defineConfig(config as any);
