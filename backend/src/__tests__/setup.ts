// Jest test setup
import dotenv from 'dotenv';

// Load test env
dotenv.config({ path: '.env.test' });

// Force test mode
process.env.NODE_ENV = 'test';
process.env.OPENAI_API_KEY = 'test-key';

// Quiet console in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Longer timeout for AI calls
jest.setTimeout(30000);