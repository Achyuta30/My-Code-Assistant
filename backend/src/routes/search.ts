import { Router } from 'express';
import { searchController } from '../controllers/searchController';
import {
  checkSearchInput,
} from '../middleware/validation';

// Routes for code search functionality
const router = Router();

console.log('Setting up search routes');

// ai based search
router.get('/', checkSearchInput, searchController.searchCode);
console.log(' Main search route set up: GET /api/search');

// complex search with filters and sorting
router.get('/advanced', checkSearchInput, searchController.advancedSearch);
console.log(' Advanced search route set up: GET /api/search/advanced');

// Handle any type of search query
router.get('/universal', checkSearchInput, searchController.universalSearch);
console.log(' Universal search route set up: GET /api/search/universal');

// Quick answers to simple questions
router.post('/quick-answer', searchController.quickAnswer);
console.log(' Quick answer route set up: POST /api/search/quick-answer');

console.log('All search routes configured successfully');

// Export for server.ts
export default router;
