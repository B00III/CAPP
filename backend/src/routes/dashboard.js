import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate, requireHR } from '../middleware/auth.js';
import { getHrDashboard, getEmployeeDashboard } from '../services/dashboardService.js';

const router = Router();

router.use(authenticate);

router.get(
  '/hr',
  requireHR,
  asyncHandler(async (req, res) => {
    const dashboard = await getHrDashboard(req.user);
    res.json({ success: true, dashboard });
  })
);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const dashboard = await getEmployeeDashboard(req.user);
    res.json({ success: true, dashboard });
  })
);

export default router;
