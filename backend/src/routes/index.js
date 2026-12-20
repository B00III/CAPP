import { Router } from 'express';
import healthRoutes from './health.js';
import authRoutes from './auth.js';
import employeeRoutes from './employees.js';
import shiftRoutes from './shifts.js';
import attendanceRoutes from './attendance.js';
import fingerprintLogRoutes from './fingerprintLogs.js';
import transactionRoutes from './transactions.js';
import transactionTypeRoutes from './transactionTypes.js';
import dashboardRoutes from './dashboard.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/employees', employeeRoutes);
router.use('/shifts', shiftRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/fingerprint-logs', fingerprintLogRoutes);
router.use('/transactions', transactionRoutes);
router.use('/transaction-types', transactionTypeRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
