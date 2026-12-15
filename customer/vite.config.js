import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from "path"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5175,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react-vendor", test: /node_modules[\\/](react|react-dom|react-router-dom)[\\/]/ },
            { name: "charts-vendor", test: /node_modules[\\/](recharts|d3-.*)[\\/]/ },
            { name: "motion-vendor", test: /node_modules[\\/]motion[\\/]/ },
            { name: "icons-vendor", test: /node_modules[\\/](lucide-react|@tabler[\\/]icons-react|@hugeicons)[\\/]/ },
            { name: "ui-vendor", test: /node_modules[\\/](radix-ui|@radix-ui|@base-ui|cmdk|vaul|sonner)[\\/]/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      // eslint-disable-next-line 
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
