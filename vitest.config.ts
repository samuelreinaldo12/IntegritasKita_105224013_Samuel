import { config as loadEnv } from "dotenv";
import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

const testEnv = loadEnv({ path: ".env.test", override: true });
if (testEnv.error) {
  throw testEnv.error;
}
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL harus diatur di .env.test untuk menjalankan tes.");
}

export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: {
      alias: {
        "@": fileURLToPath(new URL(".", import.meta.url)),
      },
    },
    test: {
      fileParallelism: false,
    },
  }),
);
