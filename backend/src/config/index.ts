import dotenv from 'dotenv';

dotenv.config();

interface Config {
  port: number;
  nodeEnv: string;
  openaiApiKey: string;
  corsOrigin: string;
  maxFileSize: number;
  maxRequestSize: number;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  openaiModel: string;
  maxTokens: number;
  temperature: number;
}

function getRequiredEnvVar(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Required environment variable ${key} is not set`);
  }
  return value;
}

function getEnvVar(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

function getNumericEnvVar(key: string, defaultValue: number): number {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
}

function getFloatEnvVar(key: string, defaultValue: number): number {
  const value = process.env[key];
  return value ? parseFloat(value) : defaultValue;
}

export const config: Config = {
  port: getNumericEnvVar('PORT', 3001),
  nodeEnv: getEnvVar('NODE_ENV', 'development'),
  openaiApiKey: getRequiredEnvVar('OPENAI_API_KEY'),
  corsOrigin: getEnvVar('CORS_ORIGIN', 'http://localhost:5173'),
  maxFileSize: getNumericEnvVar('MAX_FILE_SIZE', 5 * 1024 * 1024), // 5MB
  maxRequestSize: getNumericEnvVar('MAX_REQUEST_SIZE', 10 * 1024 * 1024), // 10MB
  rateLimitWindowMs: getNumericEnvVar('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000), // 15 minutes
  rateLimitMax: getNumericEnvVar('RATE_LIMIT_MAX', 100),
  openaiModel: getEnvVar('OPENAI_MODEL', 'gpt-4o-mini'),
  maxTokens: getNumericEnvVar('MAX_TOKENS', 0), // zero token limit for complete code
  temperature: getFloatEnvVar('TEMPERATURE', 0.1), // low temperature for speed
};

export const isDevelopment = config.nodeEnv === 'development';
export const isProduction = config.nodeEnv === 'production';