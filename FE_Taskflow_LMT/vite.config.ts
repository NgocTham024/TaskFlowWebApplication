import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

export default defineConfig({
    plugins: [react()],

    server: {
        port: 5173,
        strictPort: true,
        headers: {
            "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
        },

        https: {
            cert: readFileSync(
                new URL("./.certs/localhost.pem", import.meta.url)
            ),

            key: readFileSync(
                new URL("./.certs/localhost.key", import.meta.url)
            ),
        },
    },
});