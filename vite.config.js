import { units } from './assets/units.js';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    base: './',
    envPrefix: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLIC_KEY'],

    server: {
        port: 8000,
        host: true
    },

    build: {
        outDir: 'dist',
        emptyOutDir: true,

        rollupOptions: {
            input: {
                student: fileURLToPath(
                    new URL('./index.html', import.meta.url)
                ),
                alphabet: fileURLToPath(new URL('./alphabet.html', import.meta.url)),
                numbers: fileURLToPath(new URL('./numbers.html', import.meta.url)),
                teacher: fileURLToPath(
                    new URL('./teacher.html', import.meta.url)
                ),
                colors: fileURLToPath(new URL('./colors.html', import.meta.url)),
                colors2: fileURLToPath(new URL('./colors2.html', import.meta.url)),
                colors5: fileURLToPath(new URL('./colors5.html', import.meta.url)),
                shapes: fileURLToPath(new URL('./shapes.html', import.meta.url)),
                shapes7: fileURLToPath(new URL('./shapes7.html', import.meta.url)),
                lesson8: fileURLToPath(new URL('./lesson8.html', import.meta.url)),
                ...Object.fromEntries(units.map(u => [u.id, fileURLToPath(new URL(`./${u.page}`, import.meta.url))]))
            }
        }
    }
});