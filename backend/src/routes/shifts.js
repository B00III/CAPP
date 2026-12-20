import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate, requireHR } from '../middleware/auth.js';
import { parseId } from '../utils/validation.js';
import { listShifts, getShiftById, createShift, updateShift, deleteShift } from '../services/shiftService.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const includeInactive = req.user.isHR && String(req.query.includeInactive || '').toLowerCase() === 'true';
    const shifts = await listShifts({ includeInactive });
    res.json({ success: true, shifts });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const shift = await getShiftById(id);
    res.json({ success: true, shift });
  })
);

router.post(
  '/',
  requireHR,
  asyncHandler(async (req, res) => {
    const shift = await createShift(req.body);
    res.status(201).json({ success: true, shift });
  })
);

router.put(
  '/:id',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const shift = await updateShift(id, req.body);
    res.json({ success: true, shift });
  })
);

router.delete(
  '/:id',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const result = await deleteShift(id);
    res.json({ success: true, ...result });
  })
);

export default router;
