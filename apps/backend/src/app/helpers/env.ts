import dotenv from 'dotenv';

dotenv.config();

export const ENV = {
  TYPESAFE_API_KEY: process.env.TYPESAFE_API_KEY || '',
  AI_DETECTIVE_POLICY: process.env.AI_DETECTIVE_POLICY === 'jev' ? 'jev' : 'heuristic',
  AI_DEBUG_BROADCAST: process.env.AI_DEBUG_BROADCAST === 'true',
  JEV_MODEL: process.env.JEV_MODEL || 'jev-latest',
  JEV_TIMEOUT_MS: parseInt(process.env.JEV_TIMEOUT_MS || '4000', 10),
  JEV_MIN_CONFIDENCE: parseFloat(process.env.JEV_MIN_CONFIDENCE || '0'),
  DATABASE_URL: process.env.DATABASE_URL || '',
  IPINFO_TOKEN: process.env.IPINFO_TOKEN || '',
  FRONTEND_URL: process.env.FRONTEND_URL || '',
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  IS_PULL_REQUEST: process.env.IS_PULL_REQUEST === 'true',
  HOST: process.env.HOST || '0.0.0.0',
  PORT: parseInt(process.env.PORT || '3000', 10),
};
