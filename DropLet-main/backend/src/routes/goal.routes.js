import { Router } from 'express';
import {
  createGoal,
  deleteGoal,
  getGoalById,
  getGoals,
  updateGoal,
  replaceGoal,
} from '../controllers/goal.controller.js';

const router = Router();

router.get('/', getGoals);
router.post('/', createGoal);
router.get('/:id', getGoalById);
router.put('/:id', replaceGoal);
router.patch('/:id', updateGoal);
router.delete('/:id', deleteGoal);

export default router;
