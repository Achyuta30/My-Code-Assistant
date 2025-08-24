import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { aiRoutes } from './routes/aiRoutes';
import searchRoutes from './routes/search';

// Express server configuration
const app = express();

app.use(helmet());

// Cross-origin resource sharing
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request body parsing
app.use(express.json({ 
  limit: config.maxRequestSize 
}));

// Form data parser
app.use(express.urlencoded({ 
  extended: true, 
  limit: config.maxRequestSize 
}));

// Request rate limiting
const rateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  message: {
    error: 'Too many requests, please try again later',
    retryAfter: Math.ceil(config.rateLimitWindowMs / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(rateLimiter);

// Request logging
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Server health check
app.get('/api/health', (_req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Route configuration
app.use('/api/ai', aiRoutes);
app.use('/api/search', searchRoutes);

// Handle unknown routes
app.get('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    message: `Could not find ${req.method} ${req.path}`
  });
});

// Centralized error handling
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  res.status(500).json({
    error: 'Something went wrong on our end',
    message: config.nodeEnv === 'development' ? err.message : 'Internal server error'
  });
});

// Start server
const startServer = () => {
  const port = config.port;
  
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`CORS origin: ${config.corsOrigin}`);
    console.log(`Rate limit: ${config.rateLimitMax} requests per ${config.rateLimitWindowMs / 1000}s`);
    
    if (config.nodeEnv === 'development') {
      console.log(`Health check: http://localhost:${port}/api/health`);
    }
  });
};

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down gracefully');
  process.exit(0);
});

// Error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled promise rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Initialize
startServer();