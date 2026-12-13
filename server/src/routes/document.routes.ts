import { Router } from 'express';
import {
  listDocuments,
  reviewDocument,
  uploadDocuments,
} from '../controllers/document.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { uploadDocumentsMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', listDocuments);
router.post('/upload', uploadDocumentsMiddleware.array('files', 10), uploadDocuments);
router.post('/:id/review', requireRole('hr_admin'), reviewDocument);

export default router;
