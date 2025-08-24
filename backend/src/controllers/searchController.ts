import { Request, Response } from 'express';
import { aiService } from '../services/aiService';
import { ApiResponse } from '../types';

// Manage search requests using AI
export class SearchController {
  
  // Answer programming questions using AI
  async searchCode(req: Request, res: Response): Promise<void> {
    try {
      console.log('User wants to search using AI');
      
      // Extract query and filters from request
      const { query } = req.query as any;

      // verify search query
      if (!query) {
        console.log('No search query provided');
        const response: ApiResponse = {
          success: false,
          error: 'Missing query parameter',
          message: 'Please provide something to search for',
        };
        res.status(400).json(response);
        return;
      }

      // Get answer from AI service
      const answer = await aiService.answerQuestion(query);

      console.log('AI search completed successfully');

      // Return search results to client
      const response: ApiResponse = {
        success: true,
        data: { answer },
        message: 'AI search completed successfully',
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Something went wrong with AI search:', error);
      
      // Return error message to client
      const response: ApiResponse = {
        success: false,
        error: 'AI search failed',
        message: 'Sorry, could not search right now. Please try again.',
      };
      res.status(500).json(response);
    }
  }

  // Manage search queries with filters
  async advancedSearch(req: Request, res: Response): Promise<void> {
    try {
      console.log('User wants to perform advanced search - redirecting to AI search');
      
      const { query } = req.query as any;

      if (!query) {
        const response: ApiResponse = {
          success: false,
          error: 'Missing query parameter',
          message: 'Please provide something to search for',
        };
        res.status(400).json(response);
        return;
      }

      // Forward complex queries to AI search
      const answer = await aiService.answerQuestion(query);

      const response: ApiResponse = {
        success: true,
        data: { answer },
        message: 'AI search completed successfully',
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Advanced search failed:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Advanced search failed',
        message: 'Sorry, could not perform search right now. Please try again.',
      };
      res.status(500).json(response);
    }
  }

  // Handle general search requests
  async universalSearch(req: Request, res: Response): Promise<void> {
    try {
      console.log('Universal search request received - using AI search');
      
      const { query } = req.query as any;

      if (!query) {
        const response: ApiResponse = {
          success: false,
          error: 'Missing query parameter',
          message: 'Please provide something to search for',
        };
        res.status(400).json(response);
        return;
      }

      console.log(`Universal search for: "${query}"`);

      // Delegate to AI service for broad searches
      const answer = await aiService.answerQuestion(query);

      const response: ApiResponse = {
        success: true,
        data: { 
          query,
          answer,
          searchTime: 0,
          totalResults: 1
        },
        message: 'AI search completed successfully',
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Universal search failed:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Universal search failed',
        message: 'Sorry, I encountered an error while searching. Please try again.',
      };
      res.status(500).json(response);
    }
  }

  // Provide instant answers to simple questions
  async quickAnswer(req: Request, res: Response): Promise<void> {
    try {
      console.log('Quick answer request received - using AI search');
      
      const { question } = req.body;

      if (!question) {
        const response: ApiResponse = {
          success: false,
          error: 'Missing question parameter',
          message: 'Please provide a question to answer',
        };
        res.status(400).json(response);
        return;
      }

      // Get quick responses from AI service
      const answer = await aiService.answerQuestion(question);

      const response: ApiResponse = {
        success: true,
        data: {
          question,
          answer,
          searchTime: 0
        },
        message: 'Quick answer generated',
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Quick answer failed:', error);
      
      const response: ApiResponse = {
        success: false,
        error: 'Quick answer failed',
        message: 'Sorry, I couldn\'t generate a quick answer. Please try again.',
      };
      res.status(500).json(response);
    }
  }
}

// Export search controller for use in routes
export const searchController = new SearchController();
