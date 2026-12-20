import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate, requireHR } from '../middleware/auth.js';
import { parseId } from '../utils/validation.js';
import {
  listTransactionTypes,
  getTransactionTypeById,
  createTransactionType,
  updateTransactionType,
  deleteTransactionType,
} from '../services/transactionTypeService.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const types = await listTransactionTypes();
    res.json({ success: true, transactionTypes: types });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const type = await getTransactionTypeById(id);
    res.json({ success: true, transactionType: type });
  })
);

router.post(
  '/',
  requireHR,
  asyncHandler(async (req, res) => {
    const type = await createTransactionType(req.body);
    res.status(201).json({ success: true, transactionType: type });
  })
);

router.put(
  '/:id',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const type = await updateTransactionType(id, req.body);
    res.json({ success: true, transactionType: type });
  })
);

router.delete(
  '/:id',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const result = await deleteTransactionType(id);
    res.json({ success: true, ...result });
  })
);

export default router;
