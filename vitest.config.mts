import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The same "@/..." shortcut as tsconfig.json, so tests can import app
    // files that use it ("@/lib/..." means "<project root>/lib/...").
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    // Only look for tests in our own code. Without this, Vitest would also
    // pick up the copy of the repo under .claude/worktrees/.
    include: ["lib/**/*.test.ts", "app/**/*.test.ts"],
    // Our helpers are plain TypeScript with no DOM, so the fast Node
    // environment is all we need (no jsdom).
    environment: "node",
  },
});
