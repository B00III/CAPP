import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate, requireHR, requireDeviceOrHR } from '../middleware/auth.js';
import { parseId } from '../utils/validation.js';
import {
  listFingerprintLogs,
  ingestFingerprintLogs,
  getFingerprintLogById,
} from '../services/fingerprintService.js';

const router = Router();

router.post(
  '/ingest',
  requireDeviceOrHR,
  asyncHandler(async (req, res) => {
    const logs = await ingestFingerprintLogs(req.body);
    res.status(201).json({ success: true, inserted: logs.length, logs });
  })
);

router.get(
  '/',
  authenticate,
  requireHR,
  asyncHandler(async (req, res) => {
    const result = await listFingerprintLogs(req.query);
    res.json({ success: true, ...result });
  })
);

router.post(
  '/',
  authenticate,
  requireHR,
  asyncHandler(async (req, res) => {
    const logs = await ingestFingerprintLogs(req.body);
    res.status(201).json({ success: true, inserted: logs.length, logs });
  })
);

router.get(
  '/:id',
  authenticate,
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const log = await getFingerprintLogById(id);
    res.json({ success: true, log });
  })
);

export default router;
