import { Router } from 'express';
import { aiController } from '../controllers/aiController';
import {
  checkGenInput,
  checkExplainInput,
  validateCodeRefactoring,
  validateDebugging,
} from '../middleware/validation';
import { aiRateLimiter } from '../middleware/security';

// routes for AI-powered coding features
const router = Router();

console.log('Setting up AI routes');

// Apply rate limiting for production environments
if (process.env.NODE_ENV !== 'development') {
  console.log('Applying AI rate limiting for production');
  router.use(aiRateLimiter);
} else {
  console.log('Skipping rate limiting in development mode');
}

// Code generation with validation middleware
router.post('/generate', checkGenInput, aiController.generateCode);
console.log('Code generation route set up: POST /api/ai/generate');

// Code analysis and explanation
router.post('/explain', checkExplainInput, aiController.explainCode);
console.log('Code explanation route set up: POST /api/ai/explain');

// Code improvement and refactoring
router.post('/refactor', validateCodeRefactoring, aiController.refactorCode);
console.log('Code refactoring route set up: POST /api/ai/refactor');

// Debugging assistance and error analysis
router.post('/debug', validateDebugging, aiController.debugCode);
console.log('Code debugging route set up: POST /api/ai/debug');

// Programming Q&A endpoint
router.post('/search', aiController.answerQuestion);
console.log('Question answering route set up: POST /api/ai/search');

// Performance optimization with validation
router.post('/optimize', validateCodeRefactoring, aiController.optimizeCode);
console.log('Code optimization route set up: POST /api/ai/optimize');

// Health check endpoint for OpenAI API connectivity
router.post('/test', async (_req, res) => {
  console.log('Running OpenAI API test to make sure everything works');
  const startTime = Date.now();
  
  try {
    // Initialize OpenAI client
    console.log('Setting up OpenAI client');
    const { OpenAI } = await import('openai');
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Verify API key configuration
    if (process.env.OPENAI_API_KEY) {
      console.log('API key found, first few chars:', process.env.OPENAI_API_KEY.substring(0, 8));
    } else {
      console.log('No API key found!');
    }
    
    // Execute test request to validate API functionality
    console.log('Sending test request to OpenAI...');
    const apiStart = Date.now();
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'Say "Hello World" in one word.' }],
      max_tokens: 50,
      temperature: 0.1, // Deterministic responses for testing
    });
    const apiEnd = Date.now();
    
    const totalTime = Date.now() - startTime;
    console.log(`Test successful! API call: ${apiEnd - apiStart}ms, total: ${totalTime}ms`);
    
    // Return test results with timing metrics
    res.json({
      success: true,
      message: 'OpenAI API test completed successfully',
      data: {
        response: response.choices[0]?.message?.content,
        timing: {
          apiCallMs: apiEnd - apiStart,
          totalMs: totalTime,
        },
        model: 'gpt-4o-mini',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    const totalTime = Date.now() - startTime;
    console.error(`Test failed after ${totalTime}ms:`, error);
    
    // Return error details for troubleshooting
    res.status(500).json({
      success: false,
      message: 'OpenAI API test failed',
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      timing: { totalMs: totalTime },
      timestamp: new Date().toISOString(),
    });
  }
});
console.log('API test route set up: POST /api/ai/test');

console.log('All AI routes configured successfully');

// Export configured router for application integration
export default router;