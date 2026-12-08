import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages 프로젝트 사이트 베이스 경로
  base: '/zion-gallery/',
  plugins: [react(), tailwindcss()],
});