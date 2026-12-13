import { Router } from 'express';
import {
  deleteMyAccount,
  exportMyData,
  getAccessLogs,
  updateMyConsent,
} from '../controllers/privacy.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.patch('/consent', updateMyConsent);
router.get('/access-log', getAccessLogs);
router.get('/export-me', exportMyData);
router.delete('/delete-account', deleteMyAccount);

export default router;
