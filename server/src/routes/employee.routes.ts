import { Router } from 'express';
import {
  bulkImportEmployees,
  createEmployeeDirect,
  createMyEmployeeProfile,
  getEmployeeById,
  getMyEmployeeProfile,
  inviteEmployee,
  listOrganizationEmployees,
  updateEmployeeByHr,
  updateMyEmployeeProfile,
} from '../controllers/employee.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { uploadSpreadsheetMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.use(requireAuth);

// Employee self-service routes
router.get('/me', getMyEmployeeProfile);
router.post('/me', createMyEmployeeProfile);
router.patch('/me', updateMyEmployeeProfile);

// HR/Admin only organization-scoped routes
router.get('/', requireRole('hr_admin'), listOrganizationEmployees);
router.post('/', requireRole('hr_admin'), createEmployeeDirect);
router.post('/invite', requireRole('hr_admin'), inviteEmployee);
router.post(
  '/bulk-import',
  requireRole('hr_admin'),
  uploadSpreadsheetMiddleware.single('file'),
  bulkImportEmployees
);
router.get('/:id', requireRole('hr_admin'), getEmployeeById);
router.patch('/:id', requireRole('hr_admin'), updateEmployeeByHr);

export default router;
