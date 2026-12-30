import 'dotenv/config';

export const env = {
  mongo_database: 'bachedaw',
  port: Number(process.env.PORT || 5000),
};

export function getGeminiKey() {
  return {
    gemini_api_key: process.env.GEMINI_API_KEY,
    gemini_model: process.env.GEMINI_AI_MODEL || process.env.GEMINI_MODEL,
  };
}
