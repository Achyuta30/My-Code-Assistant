import { body, query, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';

// request validation middleware
// Validation error processor
export const checkErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Request has validation errors:', errors.array());
    
    // Build error response format
    const errorMessages = errors.array().map(error => error.msg).join(', ');
    
    const response: ApiResponse = {
      success: false,
      error: 'Invalid input data',
      message: errorMessages,
    };
    res.status(400).json(response);
    return;
  }
  // Proceed if validation successful
  next();
};

// Search endpoint validation schema
export const checkSearchInput = [
  query('query')
    .isString()
    .isLength({ min: 1, max: 500 })
    .withMessage('Search query must be between 1 and 500 characters'),
  query('language')
    .optional() 
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Programming language name cannot be longer than 50 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Result limit must be a number between 1 and 100'),
  checkErrors,
];

// Code generation validation schema
export const checkGenInput = [
  body('prompt')
    .isString()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Please describe what code you want in 1-2000 characters'),
  body('language')
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Programming language name cannot be longer than 50 characters'),
  body('context')
    .optional()
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Additional context cannot be longer than 1000 characters'),
  checkErrors,
];

// Code explanation validation schema
export const checkExplainInput = [
  body('code')
    .isString()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Please provide code to explain (1-10000 characters)'),
  body('language')
    .optional()
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Programming language name cannot be longer than 50 characters'),
  checkErrors,
];

// Code refactoring validation schema
export const validateCodeRefactoring = [
  body('code')
    .isString()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Please provide code to refactor (1-10000 characters)'),
  body('language')
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Programming language name cannot be longer than 50 characters'),
  body('instructions')
    .optional()
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Refactoring instructions cannot be longer than 1000 characters'),
  checkErrors,
];

// Debug request validation schema
export const validateDebugging = [
  body('code')
    .isString()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Please provide code that needs debugging (1-10000 characters)'),
  body('language')
    .isString()
    .isLength({ min: 1, max: 50 })
    .withMessage('Programming language name cannot be longer than 50 characters'),
  body('error')
    .optional() 
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Error message cannot be longer than 1000 characters'),
  body('context')
    .optional()
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Additional context cannot be longer than 1000 characters'),
  checkErrors,
];




