import { Router } from 'express';
import {
  acceptInvite,
  getCurrentUser,
  login,
  logout,
  registerOrganization,
} from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.post('/register', registerOrganization);
router.post('/login', login);
router.post('/logout', logout);
router.post('/accept-invite', acceptInvite);
router.get('/me', requireAuth, getCurrentUser);

export default router;
