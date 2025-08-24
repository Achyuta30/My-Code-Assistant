import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { ApiResponse } from '../types';

// Request rate limiting configuration
export const rateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  message: {
    success: false,
    error: 'Too many requests',
    message: 'You are making too many requests. Please wait a bit and try again.',
  } as ApiResponse,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  skipFailedRequests: true,
});

// Specialized rate limiting for AI endpoints
export const aiRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: Math.floor(config.rateLimitMax / 2),
  message: {
    success: false,
    error: 'AI rate limit exceeded',
    message: 'Too many AI requests. Please wait before making more requests.',
  } as ApiResponse,
  standardHeaders: true,
  legacyHeaders: false,
});

// Request size validation middleware
export const validateContentLength = (maxSize: number = config.maxFileSize) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentLength = req.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > maxSize) {
      const response: ApiResponse = {
        success: false,
        error: 'Content too large',
        message: `Request content exceeds maximum size of ${maxSize} bytes`,
      };
      res.status(413).json(response);
      return;
    }
    next();
  };
};

// HTTP security headers configuration
export const securityHeaders = (_req: Request, res: Response, next: NextFunction): void => {
  // Anti-clickjacking protection
  res.setHeader('X-Frame-Options', 'DENY');
  
  // MIME type security
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // XSS protection header
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Referrer policy configuration
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // CSP header configuration
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'"
  );

  next();
};

// Request security scanner for attack prevention
export const validateRequest = (req: Request, res: Response, next: NextFunction): void => {
  // Security pattern detection rules
  const suspiciousPatterns = [
    /\.\./, 
    /\/\//,
    /<script/i,
    /javascript:/i,
    /vbscript:/i,
    /data:/i,
  ];

  // Scan request URL for security threats
  const url = req.originalUrl;
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url)) {
      console.log(`Blocked suspicious request: ${url}`);
      
      const response: ApiResponse = {
        success: false,
        error: 'Invalid request',
        message: 'Your request contains suspicious content and blocked',
      };
      res.status(400).json(response);
      return;
    }
  }

  // HTTP method whitelist validation
  const allowedMethods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'];
  if (!allowedMethods.includes(req.method)) {
    console.log(`Blocked unsupported HTTP method: ${req.method}`);
    
    const response: ApiResponse = {
      success: false,
      error: 'Method not allowed',
      message: `HTTP method ${req.method} is not supported by our API`,
    };
    res.status(405).json(response);
    return;
  }

  // Continue processing if request is safe
  next();
};

// Global exception handler for API error management
export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('Something went wrong:', error);

  // Environment specific error message handling
  const isDevelopment = config.nodeEnv === 'development';
  
  const response: ApiResponse = {
    success: false,
    error: 'Internal server error',
    message: isDevelopment ? error.message : 'Sorry, something went wrong on our end',
  };

  // Map error types to appropriate HTTP status codes
  let statusCode = 500;
  if (error.name === 'ValidationError') {
    statusCode = 400;
  } else if (error.name === 'UnauthorizedError') {
    statusCode = 401;
  } else if (error.name === 'ForbiddenError') {
    statusCode = 403;
  } else if (error.name === 'NotFoundError') {
    statusCode = 404;
  }

  res.status(statusCode).json(response);
};

// 404 handler for undefined routes
export const notFoundHandler = (req: Request, res: Response): void => {
  console.log(`User tried to access non-existent route: ${req.method} ${req.originalUrl}`);
  
  const response: ApiResponse = {
    success: false,
    error: 'Route not found',
    message: `Sorry, the route ${req.method} ${req.originalUrl} doesn't exist on our API`,
  };
  res.status(404).json(response);
};

// Server health check endpoint for monitoring
export const healthCheck = (req: Request, res: Response, next: NextFunction): void => {
  // Handle health check requests
  if (req.path === '/health' || req.path === '/api/health') {
    res.status(200).json({
      success: true,
      message: 'Server is running and healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
    return;
  }
  
  // Pass through non-health check requests
  next();
};