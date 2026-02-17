import { Router } from 'express';
import {
  createCalculation,
  getUserCalculations,
  getCalculationById,
  deleteCalculation,
  updateCalculation
} from '../controllers/calculationController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

// All routes are protected
router.post('/', authenticateToken, createCalculation);
router.get('/', authenticateToken, getUserCalculations);
router.get('/:id', authenticateToken, getCalculationById);
router.put('/:id', authenticateToken, updateCalculation);
router.delete('/:id', authenticateToken, deleteCalculation);

export default router;
