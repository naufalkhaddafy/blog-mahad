import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import path from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            ssr: 'resources/js/ssr.jsx',
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            'ziggy-js': path.resolve('vendor/tightenco/ziggy/dist/index.esm.js'),
        },
    },
    ssr: {
        noExternal: true,
    },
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
