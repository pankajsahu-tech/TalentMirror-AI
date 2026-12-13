import { Router } from 'express';
import {
  getDiscoveredSkills,
  runDiscoveryForEmployee,
  updateDiscoveredSkillStatus,
} from '../controllers/ai.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post('/discover/:employeeId', runDiscoveryForEmployee);
router.get('/skills/:employeeId', getDiscoveredSkills);
router.patch('/skills/:skillId/status', updateDiscoveredSkillStatus);

export default router;
