import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    define: {
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    },
    build: {
      rollupOptions: {
        input: {
          main: './index.html',
          mesadesalomao: './mesadesalomao.html',
          encontrodeusas: './encontrodeusas.html',
          clubelivromulhermaravilha: './clubelivromulhermaravilha.html',
          dedomagnetico: './dedomagnetico.html',
          kundalininatal: './kundalininatal.html',
          tercadoreiki: './tercadoreiki.html',
        },
      },
    },
  };
});