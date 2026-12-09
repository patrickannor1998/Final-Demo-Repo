import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { BUILD_DOCUMENTS, documentResponse, renderPage } from './server/pages.js';

// Mount the SchoolTrack API inside the Vite dev server so `npm run dev` runs everything.
const schooltrackApi = () => ({
  name: 'schooltrack-api',
  async configureServer(server) {
    const { createApi } = await import('./server/api.js');
    server.middlewares.use('/api', createApi());
  },
});

// Each page is its own HTML document (not one page for the whole site).
// Dev: answer every page address with index.html filled in for that page (404 for unknown addresses).
// Build: write dist/<page>/index.html for every page, plus dist/404.html.
const schooltrackPages = () => {
  let outDir = 'dist';
  return {
    name: 'schooltrack-pages',
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const p = url.pathname;
        const isPage = (req.method === 'GET' || req.method === 'HEAD')
          && (req.headers.accept || '').includes('text/html')
          && !path.extname(p)
          && !/^\/(api|src|node_modules|@)/.test(p);
        if (!isPage) return next();
        try {
          const template = fs.readFileSync(path.resolve(server.config.root, 'index.html'), 'utf8');
          const { html, status } = documentResponse(template, p);
          res.statusCode = status;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(await server.transformIndexHtml(req.url, html));
        } catch (err) {
          next(err);
        }
      });
    },
    closeBundle() {
      const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
      for (const [file, doc] of BUILD_DOCUMENTS) {
        const target = path.join(outDir, file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, renderPage(template, doc));
      }
    },
  };
};

export default defineConfig({
  appType: 'mpa',
  plugins: [react(), schooltrackApi(), schooltrackPages()],
  server: { port: 5173, watch: { ignored: ['**/server/data/**'] } },
});
