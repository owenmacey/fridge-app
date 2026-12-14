import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Only look for tests in our own code. Without this, Vitest would also
    // pick up the copy of the repo under .claude/worktrees/.
    include: ["lib/**/*.test.ts"],
    // Our helpers are plain TypeScript with no DOM, so the fast Node
    // environment is all we need (no jsdom).
    environment: "node",
  },
});
