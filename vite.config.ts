import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function copyCaveatLicensePlugin(): Plugin {
  return {
    name: 'copy-caveat-license',
    generateBundle() {
      const licensePath = path.resolve(__dirname, 'studio/ui/type/chalk/OFL.txt');
      if (fs.existsSync(licensePath)) {
        this.emitFile({
          type: 'asset',
          fileName: 'assets/Caveat-OFL.txt',
          source: fs.readFileSync(licensePath, 'utf8'),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyCaveatLicensePlugin()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
