import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api/steck': {
          target: 'https://loja.steck.com.br',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/steck/, ''),
          secure: false,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Origin': 'https://loja.steck.com.br',
            'Referer': 'https://loja.steck.com.br/'
          }
        },
        '/api/andra': {
          target: 'https://www.andra.com.br',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/andra/, ''),
          secure: false,
        },
        '/api/santil': {
          target: 'https://www.santil.com.br',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/santil/, ''),
          secure: false,
        },
        '/api/upload-url': {
          target: 'http://localhost:4000',
          changeOrigin: true,
        },
        '/api/files': {
          target: 'http://localhost:4000',
          changeOrigin: true,
        },
        '/api/signed-url': {
          target: 'http://localhost:4000',
          changeOrigin: true,
        },
        '/api/delete-file': {
          target: 'http://localhost:4000',
          changeOrigin: true,
        },
        '/api/health': {
          target: 'http://localhost:4000',
          changeOrigin: true,
        }
      }
    },
    plugins: [react()],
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
