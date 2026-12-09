// Vercel serverless function: runs the McCarthy Hill School API at /api.
// The website itself is the static build in dist/ (see vercel.json).
import express from 'express';
import { createApi } from '../server/api.js';

const app = express();
app.use('/api', createApi());

export default app;
