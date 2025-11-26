import { Goal } from '../models/goal.model.js';
import Reading from '../models/Reading.js';

// Helper function to calculate progress percentage
async function calculateProgressPercentage(goal) {
  try {
    const latestReading = await Reading.findOne().sort({ date: -1 });
    if (!latestReading) {
      return 0;
    }
    
    const lastReadingValue = Number(latestReading.value);
    const initialReadingValue = Number(goal.initialReading);
    const targetLitersValue = Number(goal.targetLiters);

    if (
      Number.isNaN(lastReadingValue) ||
      Number.isNaN(initialReadingValue) ||
      Number.isNaN(targetLitersValue) ||
      targetLitersValue <= 0
    ) {
      return 0;
    }

    const consumptionDifference = lastReadingValue - initialReadingValue;

    // Calculate progress relative to the configured target
    // Positive percentage -> using more than the target (needs attention)
    // Negative percentage -> using less water than the target (good)
    const progress = (consumptionDifference / targetLitersValue) * 100;

    return progress;
  } catch (error) {
    console.error('Error calculating progress:', error);
    return 0;
  }
}

// Helper function to get latest reading value
async function getLatestReadingValue() {
  try {
    const latestReading = await Reading.findOne().sort({ date: -1 });
    if (!latestReading) {
      return null;
    }
    
    const numericValue = parseInt(latestReading.value);
    if (isNaN(numericValue)) {
      console.warn('Invalid reading value format:', latestReading.value);
      return null;
    }
    
    return numericValue;
  } catch (error) {
    console.error('Error fetching latest reading:', error);
    return null;
  }
}

export async function getGoals(req, res) {
  try {
    const goals = await Goal.find().sort({ createdAt: -1 });
    
    // Calculate progress for each goal
    const goalsWithProgress = await Promise.all(
      goals.map(async (goal) => {
        const progress = await calculateProgressPercentage(goal);
        return {
          ...goal.toJSON(),
          progressPercentage: Math.round(progress)
        };
      })
    );
    
    res.json({ data: goalsWithProgress });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch goals', error: error.message });
  }
}

export async function createGoal(req, res) {
  try {
    const { description, targetLiters, deadline, initialReading } = req.body;
    
    let actualInitialReading = initialReading;
    
    // If no initial reading provided, use the latest reading value
    if (!actualInitialReading) {
      const latestReadingValue = await getLatestReadingValue();
      if (!latestReadingValue) {
        return res.status(400).json({ 
          message: 'No initial reading provided and no readings found in system'
        });
      }
      actualInitialReading = latestReadingValue;
    }
    
    const goal = await Goal.create({ 
      description, 
      targetLiters, 
      deadline, 
      initialReading: actualInitialReading,
      progressPercentage: 0
    });
    
    // Calculate initial progress
    const progress = await calculateProgressPercentage(goal);
    goal.progressPercentage = Math.round(progress);
    await goal.save();
    
    res.status(201).json({ data: goal });
  } catch (error) {
    res.status(400).json({ message: 'Failed to create goal', error: error.message });
  }
}

export async function getGoalById(req, res) {
  try {
    const goal = await Goal.findById(req.params.id);
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }
    
    // Calculate current progress
    const progress = await calculateProgressPercentage(goal);
    const goalWithProgress = {
      ...goal.toJSON(),
      progressPercentage: Math.round(progress)
    };
    
    return res.json({ data: goalWithProgress });
  } catch (error) {
    return res.status(400).json({ message: 'Invalid goal id', error: error.message });
  }
}

export async function replaceGoal(req, res) {
  try {
    const { id } = req.params;
    const replacement = req.body;
    const goal = await Goal.findByIdAndUpdate(id, replacement, {
      new: true,
      runValidators: true,
      overwrite: true,
    });
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }
    return res.json({ data: goal });
  } catch (error) {
    return res.status(400).json({ message: 'Failed to replace goal', error: error.message });
  }
}

export async function deleteGoal(req, res) {
  try {
    const goal = await Goal.findByIdAndDelete(req.params.id);
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }
    return res.status(204).send();
  } catch (error) {
    return res.status(400).json({ message: 'Failed to delete goal', error: error.message });
  }
}

export async function updateGoal(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;
    const goal = await Goal.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }
    
    // Recalculate progress after update
    const progress = await calculateProgressPercentage(goal);
    goal.progressPercentage = Math.round(progress);
    await goal.save();
    
    return res.json({ data: goal });
  } catch (error) {
    return res.status(400).json({ message: 'Failed to update goal', error: error.message });
  }
}


