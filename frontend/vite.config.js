import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// strictPort makes Vite fail instead of silently moving to 5174,
// because the backend only allows http://localhost:5173 (CLIENT_URL).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
