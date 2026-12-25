import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: "phone-input-validated/style.css",
        replacement: fileURLToPath(new URL("../style.css", import.meta.url)),
      },
      {
        find: "phone-input-validated/react",
        replacement: fileURLToPath(new URL("../src/react.tsx", import.meta.url)),
      },
      {
        find: "phone-input-validated/web-component",
        replacement: fileURLToPath(
          new URL("../src/web-component.ts", import.meta.url)
        ),
      },
      {
        find: "phone-input-validated",
        replacement: fileURLToPath(new URL("../src/index.ts", import.meta.url)),
      },
    ],
  },
});
