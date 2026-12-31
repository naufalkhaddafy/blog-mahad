import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import {
    defineConfig
} from 'vite';
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    esbuild: {
        jsx: 'automatic',
    },
    server: {
        host: '0.0.0.0',
        origin: 'https://kis.codepai.my.id',
        hmr: {
            host: 'kis.codepai.my.id',
            protocol: 'wss',
            clientPort: 443,
            path: '/vite-ws',
        },
        watch: {
            usePolling: true,
        },
    },
});