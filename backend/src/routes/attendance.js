import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate, requireHR } from '../middleware/auth.js';
import { getMyAttendance, getToday, getAllAttendanceRecords } from '../services/attendanceService.js';

const router = Router();

router.use(authenticate);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const result = await getMyAttendance(req.user.id, req.query);
    res.json({ success: true, ...result });
  })
);

router.get(
  '/me/today',
  asyncHandler(async (req, res) => {
    const result = await getToday(req.user.id);
    res.json({ success: true, ...result });
  })
);

router.get(
  '/records',
  requireHR,
  asyncHandler(async (req, res) => {
    const result = await getAllAttendanceRecords(req.query);
    res.json({ success: true, ...result });
  })
);

export default router;
