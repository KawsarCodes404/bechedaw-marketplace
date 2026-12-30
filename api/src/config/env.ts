import 'dotenv/config';

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const clientHostUrl = stripTrailingSlash(
  process.env.CLIENT_HOST_URL || process.env.WEB_ORIGIN || 'http://localhost:3000'
);
const port = Number(process.env.PORT || 5000);
const serverHostUrl = stripTrailingSlash(
  process.env.SERVER_HOST_URL || `http://localhost:${port}`
);
const betterAuthUrl = stripTrailingSlash(
  process.env.BETTER_AUTH_URL || clientHostUrl || 'http://localhost:3000'
);

const extraOrigins = (process.env.TRUSTED_ORIGINS || '')
  .split(',')
  .map((value) => stripTrailingSlash(value.trim()))
  .filter(Boolean);

const devLocalOrigins =
  process.env.NODE_ENV === 'production'
    ? []
    : [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        'http://127.0.0.1:3002',
      ];

export const env = {
  mongo_database: 'bachedaw',
  port,
  clientHostUrl,
  serverHostUrl,
  betterAuthUrl,
  betterAuthSecret: process.env.BETTER_AUTH_SECRET || '',
  trustedOrigins: Array.from(
    new Set([clientHostUrl, betterAuthUrl, serverHostUrl, ...extraOrigins, ...devLocalOrigins])
  ),
};

export function getGeminiKey() {
  return {
    gemini_api_key: process.env.GEMINI_API_KEY,
    gemini_model: process.env.GEMINI_AI_MODEL || process.env.GEMINI_MODEL,
  };
}

export function getSslCommerzConfig() {
  return {
    storeId: process.env.SSLCOMMERZ_STORE_ID || '',
    storePass: process.env.SSLCOMMERZ_STORE_PASS || '',
    isLive: process.env.SSLCOMMERZ_STORE_IS_LIVE === 'true',
  };
}
