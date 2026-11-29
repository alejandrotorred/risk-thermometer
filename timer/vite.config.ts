// Build step used by `cf deploy` (the Worker itself is configured in cloudflare.config.ts).
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [cloudflare()] });
