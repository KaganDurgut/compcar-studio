import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    base: './', // <-- ELECTRON'UN DOSYALARI BULMASI İÇİN KRİTİK SATIR
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        // Sarı uyarıyı kaldırmak için __dirname yerine import.meta.dirname kullanıyoruz:
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});