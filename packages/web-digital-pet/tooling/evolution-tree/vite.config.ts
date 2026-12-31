import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import { resourceFiles, resourcesPlugin, textImportsPlugin } from "../resources.ts"

const files = resourceFiles(fileURLToPath(new URL("../..", import.meta.url)))

export default defineConfig({
  publicDir: false,
  resolve: { alias: Object.entries(files).map(([find, replacement]) => ({ find, replacement })) },
  plugins: [textImportsPlugin(), resourcesPlugin(files)],
})
