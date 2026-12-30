import 'dotenv/config';

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '');

export const env = {
  mongo_database: 'bachedaw',
  port: Number(process.env.PORT || 5000),
  clientHostUrl: stripTrailingSlash(
    process.env.CLIENT_HOST_URL || process.env.WEB_ORIGIN || 'http://localhost:3000'
  ),
  serverHostUrl: stripTrailingSlash(
    process.env.SERVER_HOST_URL || `http://localhost:${Number(process.env.PORT || 5000)}`
  ),
  betterAuthUrl: stripTrailingSlash(
    process.env.BETTER_AUTH_URL || process.env.CLIENT_HOST_URL || 'http://localhost:3000'
  ),
  betterAuthSecret: process.env.BETTER_AUTH_SECRET || '',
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
