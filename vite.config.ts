import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Strenge Sicherheitsregeln (CSP): Die fertige Seite darf nur ihre eigenen Dateien laden.
// Nur im Build – der Entwicklungsserver braucht Inline-Skripte.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
const csp = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
});

// base './' – die App läuft so auch aus einem Unterordner oder vom Schulserver.
export default defineConfig({
  base: './',
  plugins: [react(), csp()],
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
});
