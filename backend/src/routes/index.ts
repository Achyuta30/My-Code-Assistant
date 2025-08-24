import { Router } from 'express';
import aiRoutes from './ai';
import searchRoutes from './search';

// Central router configuration connecting all API endpoints
const router = Router();

console.log('Setting up main API routes');

// connect AI routes at /api/ai path
router.use('/ai', aiRoutes);
console.log('AI routes connected at /api/ai');

// connect search routes at /api/search path
router.use('/search', searchRoutes);
console.log('Search routes connected at /api/search');

// Health check endpoint for monitoring and deployment verification
router.get('/health', (_req, res) => {
  console.log('Health check requested');
  
  res.status(200).json({
    success: true,
    message: 'My Code Assistant API is running perfectly!',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    status: 'All systems operational'
  });
});

console.log('Health check route set up at /api/health');
console.log('Main router configuration complete');

// Export main router for server initialization
export default router;