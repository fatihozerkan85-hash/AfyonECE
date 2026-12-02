import type { Connect, PreviewServer, ViteDevServer } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Serve public folder indexes for paths that must not fall through to the SPA. */
function staticDirIndex(paths: string[]) {
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    const url = req.url?.split('?')[0] ?? '';
    for (const p of paths) {
      if (url === p || url === `${p}/`) {
        req.url = `${p}/index.html`;
        break;
      }
    }
    next();
  };
  const attach = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use(rewrite);
  };
  return {
    name: 'static-dir-index',
    configureServer: attach,
    configurePreviewServer: attach,
  };
}

export default defineConfig({
  plugins: [react(), staticDirIndex(['/daire-secici'])],
  server: {
    port: 5180,
    strictPort: true,
    host: 'localhost',
  },
  preview: {
    port: 5180,
    strictPort: true,
  },
});
