import { Router } from 'express';
import {
  askWorkforceCopilot,
  generateMyCareerRecommendations,
  getMyCareerDashboard,
  getWorkforceAnalytics,
} from '../controllers/analytics.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

// Employee career intelligence
router.get('/career-me', getMyCareerDashboard);
router.post('/career-me/recommendations', generateMyCareerRecommendations);

// HR Workforce Intelligence & Copilot
router.get('/workforce', requireRole('hr_admin'), getWorkforceAnalytics);
router.post('/copilot', requireRole('hr_admin'), askWorkforceCopilot);

export default router;
