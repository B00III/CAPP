import { Router } from 'express';
import { asyncHandler, forbidden } from '../utils/httpError.js';
import { authenticate, requireHR } from '../middleware/auth.js';
import { parseId } from '../utils/validation.js';
import {
  listEmployees,
  getEmployeeById,
  updateEmployee,
  setEmployeeRoles,
  getRolesCatalog,
  getDepartments,
} from '../services/employeeService.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireHR,
  asyncHandler(async (req, res) => {
    const result = await listEmployees(req.query);
    res.json({ success: true, ...result });
  })
);

router.get(
  '/departments',
  requireHR,
  asyncHandler(async (_req, res) => {
    const departments = await getDepartments();
    res.json({ success: true, departments });
  })
);

router.get(
  '/roles',
  requireHR,
  asyncHandler(async (_req, res) => {
    const roles = await getRolesCatalog();
    res.json({ success: true, roles });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res, next) => {
    const id = parseId(req.params.id, 'id');
    if (!req.user.isHR && req.user.id !== id) return next(forbidden('You can only access your own data.'));
    const employee = await getEmployeeById(id);
    return res.json({ success: true, employee });
  })
);

router.patch(
  '/:id',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const employee = await updateEmployee(id, req.body);
    res.json({ success: true, employee });
  })
);

router.put(
  '/:id/roles',
  requireHR,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'id');
    const employee = await setEmployeeRoles(id, req.body);
    res.json({ success: true, employee });
  })
);

export default router;
