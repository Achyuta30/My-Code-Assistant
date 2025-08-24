import dotenv from 'dotenv';

// load env vars
console.log('Loading environment variables from .env file');
dotenv.config();

// app configuration
export const config = {
  // server
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // CORS settings
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  
  // rate limiting
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  
  // OpenAI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  
  // file limits
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10),
  maxRequestSize: parseInt(process.env.MAX_REQUEST_SIZE || '10485760', 10),
  
  // logging
  logLevel: process.env.LOG_LEVEL || 'info',
} as const;

// validate config
export const validateConfig = (): void => {
  const requiredEnvVars: string[] = [];
  
  // skip key check in tests
  if (config.nodeEnv !== 'test' && !config.openaiApiKey) {
    console.warn('Warning: OPENAI_API_KEY is not set. AI features will not work.');
  }
  
  const missingVars = requiredEnvVars.filter((varName: string) => !process.env[varName]);
  
  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }
};

// validate on import
validateConfig();