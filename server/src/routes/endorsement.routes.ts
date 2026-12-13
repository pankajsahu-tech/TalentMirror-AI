import { Router } from 'express';
import {
  createEndorsement,
  getEndorsementAnalytics,
  getModerationQueue,
  getMyGivenFeedback,
  getMyReceivedFeedback,
  listColleagues,
  moderateEndorsement,
  summarizeMyFeedback,
} from '../controllers/endorsement.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

// Employee peer growth endpoints
router.get('/colleagues', listColleagues);
router.post('/', createEndorsement);
router.get('/received', getMyReceivedFeedback);
router.get('/given', getMyGivenFeedback);
router.post('/me/summarize', summarizeMyFeedback);

// HR moderation & pattern analytics endpoints
router.get('/moderation', requireRole('hr_admin'), getModerationQueue);
router.patch('/:id/moderate', requireRole('hr_admin'), moderateEndorsement);
router.get('/analytics', requireRole('hr_admin'), getEndorsementAnalytics);

export default router;
