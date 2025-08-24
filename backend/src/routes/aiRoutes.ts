import express from 'express';
import { aiService } from '../services/aiService';

// router handling AI service endpoints
const router = express.Router();

// Code generation endpoint with streaming support
router.post('/generate', async (req, res) => {
  try {
    console.log('Got code generation request');
    
    // Extract request parameters
    const { prompt, language, context, stream } = req.body;
    
    // Validate required parameters
    if (!prompt || !language) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Please provide both prompt and language'
      });
    }
    
    // Manage streaming responses for real-time feedback
    if (stream) {
      console.log('Setting up streaming response for code generation');
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      
      try {
        const streamGenerator = await aiService.generateCodeStream(prompt, language);
        
        for await (const chunk of streamGenerator) {
          res.write(chunk);
        }
        
        res.end();
      } catch (streamError) {
        console.error('Streaming failed:', streamError);
        res.write('Error generating code');
        res.end();
      }
      return;
    }
    
    // Standard JSON response for non-streaming requests
    const result = await aiService.generateCode(prompt, language, context);
    
    res.json({
      success: true,
      data: result,
      message: 'Code generated successfully'
    });
    
  } catch (error) {
    console.error('Code generation failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate code',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Code analysis and explanation endpoint
router.post('/explain', async (req, res) => {
  try {
    console.log('Got code explanation request');
    
    const { code, language } = req.body;
    
    // Validate code input
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Missing code',
        message: 'Please provide code to explain'
      });
    }
    
    const result = await aiService.explainCode(code, language);
    
    res.json({
      success: true,
      data: result,
      message: 'Code explained successfully'
    });
    
  } catch (error) {
    console.error('Code explanation failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to explain code',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Code refactoring with improvement suggestions
router.post('/refactor', async (req, res) => {
  try {
    console.log('Got code refactoring request');
    
    const { code, language, instructions, stream } = req.body;
    
    // Validate refactoring parameters
    if (!code || !language) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Please provide both code and language'
      });
    }
    
    // Enable streaming for refactoring progress
    if (stream) {
      console.log('Setting up streaming response for refactoring');
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      
      try {
        const streamGenerator = await aiService.refactorCodeStream(code, language, instructions);
        
        for await (const chunk of streamGenerator) {
          res.write(chunk);
        }
        
        res.end();
      } catch (streamError) {
        console.error('Refactor streaming failed:', streamError);
        res.write('Error refactoring code');
        res.end();
      }
      return;
    }
    
    // Non-streaming refactoring response
    const result = await aiService.refactorCode(code, language, instructions);
    
    res.json({
      success: true,
      data: result,
      message: 'Code refactored successfully'
    });
    
  } catch (error) {
    console.error('Code refactoring failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refactor code',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Debugging assistance for code issues
router.post('/debug', async (req, res) => {
  try {
    console.log('Got debugging request');
    
    const { code, language, error: errorMessage, context } = req.body;
    
    // Validate debugging input
    if (!code || !language) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Please provide both code and language'
      });
    }
    
    const result = await aiService.debugCode(code, language, errorMessage, context);
    
    res.json({
      success: true,
      data: result,
      message: 'Debug analysis completed'
    });
    
  } catch (error) {
    console.error('Code debugging failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to debug code',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Performance optimization recommendations
router.post('/optimize', async (req, res) => {
  try {
    console.log('Got code optimization request');
    
    const { code, language } = req.body;
    
    // Validate optimization parameters
    if (!code || !language) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Please provide both code and language'
      });
    }
    
    const result = await aiService.optimizeCode(code, language);
    
    res.json({
      success: true,
      data: result,
      message: 'Code optimized successfully'
    });
    
  } catch (error) {
    console.error('Code optimization failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to optimize code',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// programming Question and answer with markdown cleanup
router.post('/search', async (req, res) => {
  try {
    console.log('Got search/question request');
    
    const { question, stream } = req.body;
    
    // Validate question input
    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Missing question',
        message: 'Please provide a question to search for'
      });
    }
    
    // Process streaming response with markdown cleanup
    if (stream) {
      console.log('Setting up streaming response for search');
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      
      try {
        const streamGenerator = await aiService.answerQuestionStream(question);
        let accumulatedResponse = '';
        
        // Accumulate streaming response for cleanup
        for await (const chunk of streamGenerator) {
          accumulatedResponse += chunk;
        }
        
        // Strip markdown formatting for cleaner output
        const cleanedResponse = accumulatedResponse
          // Remove code block markers
          .replace(/```[\w]*\n?/g, '')
          .replace(/```\s*/g, '')
          .replace(/```+/g, '')
          // Strip header formatting
          .replace(/#{1,6}\s*/g, '')
          // Clean bold, italic, and emphasis markers
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .replace(/__(.*?)__/g, '$1')
          .replace(/_(.*?)_/g, '$1')
          // Convert inline code to plain text
          .replace(/`([^`]+)`/g, '$1')
          // Normalize list formatting
          .replace(/^\s*[\-\*\+•]\s*/gm, '- ')
          .replace(/^\s*(\d+)\.\s*/gm, '$1. ')
          // Extract link text only
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          // Clean up spacing
          .replace(/\n{3,}/g, '\n\n')
          .replace(/\s{2,}/g, ' ')
          .trim();
        
        // Return processed response
        res.write(cleanedResponse);
        res.end();
      } catch (streamError) {
        console.error('Search streaming failed:', streamError);
        res.write('Error searching for answer');
        res.end();
      }
      return;
    }
    
    // Standard Question and answer response
    const answer = await aiService.answerQuestion(question);
    
    res.json({
      success: true,
      data: { answer },
      message: 'Answer found successfully'
    });
    
  } catch (error) {
    console.error('Search failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

export { router as aiRoutes };