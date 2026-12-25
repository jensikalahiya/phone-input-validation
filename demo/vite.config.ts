import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: [
      "phone-input-validation",
      "phone-input-validation/react",
      "phone-input-validation/web-component",
    ],
  },
  resolve: {
    alias: [
      {
        find: "phone-input-validation/style.css",
        replacement: fileURLToPath(new URL("../style.css", import.meta.url)),
      },
      {
        find: "phone-input-validation/react",
        replacement: fileURLToPath(new URL("../src/react.tsx", import.meta.url)),
      },
      {
        find: "phone-input-validation/web-component",
        replacement: fileURLToPath(
          new URL("../src/web-component.ts", import.meta.url)
        ),
      },
      {
        find: "phone-input-validation",
        replacement: fileURLToPath(new URL("../src/index.ts", import.meta.url)),
      },
    ],
  },
});
