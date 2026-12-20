import { Router } from 'express';
import { asyncHandler } from '../utils/httpError.js';
import { checkDbConnection } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const db = await checkDbConnection();
    res.json({
      success: true,
      status: 'ok',
      database: db.databaseName,
      serverTime: db.serverTime,
      environment: env.nodeEnv,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'database_unavailable',
      message: 'Cannot connect to SQL Server.',
    });
  }
});

export default router;
