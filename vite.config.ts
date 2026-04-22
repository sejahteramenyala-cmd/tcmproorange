import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [
        react(), 
        tailwindcss(),
        VitePWA({
          registerType: 'autoUpdate',
          manifest: {
            name: "TCM PRO FOR PROFESSIONAL THERAPIST",
            short_name: "TCM PRO",
            description: "Clinical Decision Support System for TCM Professionals",
            theme_color: "#000000",
            background_color: "#000000",
            display: "standalone",
            orientation: "portrait",
            scope: "/",
            start_url: "/",
            icons: [
              {
                src: "https://cdn-icons-png.flaticon.com/512/3063/3063821.png",
                sizes: "192x192",
                type: "image/png"
              },
              {
                src: "https://cdn-icons-png.flaticon.com/512/3063/3063821.png",
                sizes: "512x512",
                type: "image/png"
              },
              {
                src: "https://cdn-icons-png.flaticon.com/512/3063/3063821.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable"
              }
            ]
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}']
          }
        })
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
