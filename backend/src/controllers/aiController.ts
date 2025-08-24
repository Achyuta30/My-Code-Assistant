import { Request, Response } from 'express';
import { aiService } from '../services/aiService';
import { ApiResponse, CodeGenerationRequest, CodeExplanationRequest, CodeRefactoringRequest, DebuggingRequest, CodeOptimizationRequest } from '../types';

// Manage requests to AI-powered coding features
class AIController {
  
  // Create new code based on user's description
  async generateCode(req: Request, res: Response) {
    try {
      console.log('Processing code generation request');
      
      // Extract prompt and settings from request body
      const { prompt, language, context }: CodeGenerationRequest = req.body;

      // Send request to AI service for code generation
      const result = await aiService.generateCode(prompt, language, context);
      
      // Return generated code to client
      const response: ApiResponse = {
        success: true,
        data: result,
        message: 'Code generated successfully'
      };
      
      res.status(200).json(response);
      
    } catch (error) {
      console.error('Something went wrong generating code:', error);
      
      // Manage and return any errors that occurred
      const response: ApiResponse = {
        success: false,
        error: 'Could not generate code',
        message: 'Sorry, something went wrong. Please try again.'
      };
      
      res.status(500).json(response);
    }
  }

  // Analyze and explain what user's code does  
  async explainCode(req: Request, res: Response) {
    try {
      console.log('Processing code explanation request');
      
      const { code, language }: CodeExplanationRequest = req.body;

      // Send request to AI service for code generation
      const result = await aiService.explainCode(code, language);

      const response: ApiResponse = {
        success: true,
        data: result,
        message: 'Code explained successfully'
      };

      res.status(200).json(response);
      
    } catch (error) {
      console.error('Failed to explain code:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Could not explain code',
        message: 'Sorry, I could not explain your code right now. Please try again.'
      };
      
      res.status(500).json(response);
    }
  }

  // Improve and clean up existing code
  async refactorCode(req: Request, res: Response) {
    try {
      console.log('Processing code refactoring request');
      
      const { code, language, instructions }: CodeRefactoringRequest = req.body;

      // Send request to AI service for code generation
      const result = await aiService.refactorCode(code, language, instructions);
      
      const response: ApiResponse = {
        success: true,
        data: result,
        message: 'Code refactored successfully'
      };
      
      res.status(200).json(response);
      
    } catch (error) {
      console.error('Refactoring failed:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Could not refactor code',
        message: 'Sorry, I could not improve your code right now. Please try again.'
      };
      
      res.status(500).json(response);
    }
  }

  // Find and fix issues in user's code
  async debugCode(req: Request, res: Response) {
    try {
      console.log('Processing debug request');
      
      const { code, language, error: errorMessage, context }: DebuggingRequest = req.body;

      // Send request to AI service for code generation
      const result = await aiService.debugCode(code, language, errorMessage, context);

      const response: ApiResponse = {
        success: true,
        data: result,
        message: 'Debug analysis completed'
      };

      res.status(200).json(response);
      
    } catch (error) {
      console.error('Debugging help failed:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Could not debug code',
        message: 'Sorry, I could not help debug your code right now. Please try again.'
      };
      
      res.status(500).json(response);
    }
  }

  // Provide answers to programming questions
  async answerQuestion(req: Request, res: Response) {
    const startTime = Date.now();
    console.log('Processing programming question');
    
    try {
      const { question } = req.body;
      console.log(`Question: "${question?.substring(0, 50)}..."`);

      // Send request to AI service for code generation
      const result = await aiService.answerQuestion(question);
      
      const response: ApiResponse = {
        success: true,
        data: { answer: result },
        message: 'Question answered successfully'
      };

      const totalTime = Date.now() - startTime;
      console.log(`Answered question in ${totalTime}ms`);
      
      res.status(200).json(response);
      
    } catch (error) {
      const totalTime = Date.now() - startTime;
      console.error(`Question answering failed after ${totalTime}ms:`, error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Could not answer question',
        message: 'Sorry, I could not answer your question right now. Please try again.'
      };
      
      res.status(500).json(response);
    }
  }

  // Optimize code to run faster and more efficiently
  async optimizeCode(req: Request, res: Response) {
    try {
      console.log('Processing optimization request');
      
      const { code, language }: CodeOptimizationRequest = req.body;

      // Send request to AI service for code generation
      const result = await aiService.optimizeCode(code, language);
      
      const response: ApiResponse = {
        success: true,
        data: result,
        message: 'Code optimized successfully'
      };
      
      res.status(200).json(response);
      
    } catch (error) {
      console.error('Code optimization failed:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Could not optimize code',
        message: 'Sorry, I could not optimize your code right now. Please try again.'
      };
      
      res.status(500).json(response);
    }
  }
}

// provide controller to routes
export const aiController = new AIController();