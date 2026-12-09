// Server configuration, read from the environment and the project's .env file.
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

function jwtSecret() {
  const s = process.env.JWT_SECRET || '';
  if (s.length >= 32) return s;
  if (isProduction) {
    throw new Error('JWT_SECRET must be set to at least 32 random characters in production. See .env.example.');
  }
  // Development without a secret: use a random one. Sign-ins then last until the server restarts.
  console.warn('[auth] JWT_SECRET is missing or too short; using a temporary random secret. Copy .env.example to .env.');
  return crypto.randomBytes(48).toString('base64url');
}

const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;

export const config = {
  isProduction,
  jwt: {
    secret: jwtSecret(),
    issuer: 'schooltrack',
    audience: 'schooltrack-portal',
    expiresIn: process.env.JWT_EXPIRES_IN || '12h',
    rememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  },
  bcryptRounds: Math.min(Math.max(rounds, 10), 14),
};
