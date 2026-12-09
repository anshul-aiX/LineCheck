import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:preview` makes one HTML file that opens without a server.
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'preview' && viteSingleFile()],
  build: { outDir: mode === 'preview' ? 'dist-preview' : 'dist' },
}));
