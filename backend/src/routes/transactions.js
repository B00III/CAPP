import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate, requireHR } from '../middleware/auth.js';
import { parseId } from '../utils/validation.js';
import {
  listTransactions,
  getTransactionById,
  createTransaction,
  approveTransaction,
  rejectTransaction,
  cancelTransaction,
} from '../services/transactionService.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await listTransactions(req.user, req.query);
    res.json({ success: true, ...result });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const transaction = await getTransactionById(id, req.user);
    res.json({ success: true, transaction });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const transaction = await createTransaction(req.user, req.body);
    res.status(201).json({ success: true, transaction });
  })
);

router.patch(
  '/:id/approve',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const transaction = await approveTransaction(id);
    res.json({ success: true, transaction });
  })
);

router.patch(
  '/:id/reject',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const transaction = await rejectTransaction(id);
    res.json({ success: true, transaction });
  })
);

router.patch(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const transaction = await cancelTransaction(id, req.user);
    res.json({ success: true, transaction });
  })
);

export default router;
