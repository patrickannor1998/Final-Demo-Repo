// Production server: serves the built website (dist/) and the API from one process.
//   npm run build && npm start
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.js';
import { builtFileFor } from './pages.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT) || 4000;

const app = express();
app.use('/api', createApi());
app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '30d', immutable: true }));
app.use(express.static(dist, { maxAge: '1h', index: false, redirect: false }));
// every page is its own HTML file (dist/about/index.html, …); unknown addresses get 404.html
app.get('*', (req, res) => {
  const file = builtFileFor(req.path);
  if (!file) return res.status(404).sendFile(path.join(dist, '404.html'));
  res.sendFile(path.join(dist, file));
});
app.listen(port, () => console.log(`McCarthy Hill School running on http://localhost:${port}`));
